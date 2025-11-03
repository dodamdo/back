const { func } = require('@sap/cds/lib/ql/cds-ql');
const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const insert_if_log = require('./function/insert_if_log');
const call_rcv_batch = require('./function/call_rcv_batch');
const call_trsf_batch = require('./function/call_trsf_batch');

module.exports = (srv) => {
    srv.on('execute_batch', async (req) => {

        const db = await cds.connect.to('db');
        const { ver, erp_ver, cust_param } = req.data;
        /**
         * 메인 트랜젝션
         */
        const tx_main = cds.tx(req);
        /**
         * 버전코드 처리 트랜젝션
         */
        const tx_ver = cds.tx();
        /**
         * RCV 인터페이스 수행 트랜젝션
         */
        const tx_rcv = cds.tx();
        /**
         * TRSF 인터페이스 수행 트랜젝션
         */
        const tx_trsf = cds.tx();

        const interface_srv = await cds.connect.to('InterfaceService');
        const common_version = db.entities('common').version;
        const common_interface_master = db.entities('common').interface_master;

        const now = new Date();
        /**
         * 마감월 기준 (호출시점의 전월, 1월 호출 시 작년 12월 호출)
         */
        let _year = (now.getMonth() === 0 ? (now.getFullYear() - 1) : now.getFullYear()).toString();
        let _month = (now.getMonth() === 0 ? 12 : now.getMonth()).toString().padStart(2, '0'); // 인터페이스 시점 직전 월
        const _sfdc_year = (now.getFullYear()).toString();
        const _sfdc_month = (now.getMonth() + 1).toString().padStart(2, '0');
        const _sfdc_date = String(now.getDate()).padStart(2, '0');

        let oInfo = {
            ver_no: ver,
            erp_ver: erp_ver,
            year: _year,
            month: _month,
            sfdc_year: _sfdc_year,
            sfdc_month: _sfdc_month,
            sfdc_date: _sfdc_date,
            cust_param: cust_param
        };

        try {
            if (ver) {
                // [step-1&2 버전 코드 처리]
                // API 실행 시 버전값이 들어올 경우 해당 버전으로 인터페이스 실행
                oInfo.ver_no = ver;
                // 버전정보에서 연월 설정
                const ver_info = await SELECT.one.from(common_version)
                    .where({ year: _year, month: _month })
                    .orderBy('ver desc');
                _year = ver_info.year;
                _month = ver_info.month;

            } else {

                // [step-1 버전코드 생성]
                // 이번 달 최신 버전정보 조회
                const ver_info = await SELECT.one.from(common_version)
                    .where({ year: _year, month: _month })
                    .orderBy('ver desc');

                oInfo.ver_no = `P${_year}${_month}01`
                // 이번 달 최신 버전이 존재 할 경우, [최신 버전 + 1] 신규 버전코드 생성
                if (ver_info) {
                    oInfo.ver_no = ver_info.ver.substr(0, 7) + (Number(ver_info.ver.slice(7)) + 1).toString().padStart(2, '0');
                }

                // [step-2 신규 버전코드 등록]
                await tx_ver.run(INSERT([{
                    if_id: func('SYSUUID')[0], ver: oInfo.ver_no, year: _year, month: _month, tag: 'I', auto_yn: true
                }]).into(common_version));

                // 버전 저장
                await tx_ver.commit();
            }

            /**
             * 인터페이스 마스터 정보 조회
             */
            const Interface_list = await SELECT.from(common_interface_master).where({ use_yn: true, dev_complete_yn: true, represent_yn: true });
            /**
             * RCV 프로시저 - 순서 상관없시 병렬실행
             */
            const RCV_Execute_list = Interface_list.filter(o => o.if_step === 'RCV');
            /**
             * TRSF 프로시저 - execute_order 별 순서대로 수행
             */
            const seen = new Set();
            const TRSF_raw_list = Interface_list
                .filter(o => o.if_step === 'TRSF')
                ?.sort((a, b) => Number(b.represent_yn) - Number(a.represent_yn))
                ?.filter(o => {
                    if (seen.has(o.procedure_name)) return false;
                    seen.add(o.procedure_name);
                    return true;
                });

            const TRSF_Execute_list = Object.values(
                TRSF_raw_list.reduce((acc, curr) => {
                    const group = curr.execute_order;
                    if (!acc[group]) {
                        acc[group] = { execute_order: group, list: [] };
                    }
                    acc[group].list.push(curr);
                    return acc;
                }, {})
            )?.sort((a, b) => b.execute_order - a.execute_order);

            // [step-4 RCV 실행]
            const RCV_results = await Promise.allSettled(
                RCV_Execute_list.map(RCV_PARAM => call_rcv_batch(RCV_PARAM, oInfo))
            );

            // 에러 발생시 중단
            if (RCV_results.filter(o => o.status === 'rejected').length > 0) {
                let err_text = '';
                for (const errList of RCV_results.filter(o => o.status === 'rejected')) {
                    err_text += errList.reason.message;
                }
                throw new Error(err_text);
            }

            // [step-5 PROJECT 인터페이스 누락건 WBS 호출 실행]
            await interface_srv.execute_wbs_prj_batch({ ver: oInfo.ver_no, trsf: false });

            // [step-6 TRSF 실행]
            for (const executeGroup of TRSF_Execute_list) {
                const TRSF_results = await Promise.allSettled(
                    executeGroup.list.map(TRSF_PARAM => call_trsf_batch(TRSF_PARAM, oInfo))
                )
                // 에러 발생시 중단
                if (TRSF_results.filter(o => o.status === 'rejected').length > 0) {
                    let err_text = '';
                    for (const errList of TRSF_results.filter(o => o.status === 'rejected')) {
                        err_text += errList.reason?.stack.toString()
                    }
                    throw new Error(err_text);
                }
            }

            let oReturn = {
                code: "ok",
                message: "Interface Batch Success!"
            }
            return oReturn

        } catch (e) {
            return { code: "error", message: e.message };
        }
    })
}