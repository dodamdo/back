const { func } = require('@sap/cds/lib/ql/cds-ql');
const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const insert_if_log = require('./function/insert_if_log');
const call_rcv_batch = require('./function/call_rcv_batch');

module.exports = (srv) => {
    srv.on('execute_batch_set', async (req) => {

        const db = await cds.connect.to('db');
        const { ver, source, erp_ver, table_name, auto_yn, batch } = req.data;
        const interface_srv = await cds.connect.to('InterfaceService');

        const common_version = db.entities('common').version;
        const common_interface_log = db.entities('common').interface_log;
        const common_interface_item_view = db.entities('common').interface_item_view;
        const common_if_project = db.entities('common').if_project;
        const pl_if_wideview = db.entities('pl').if_wideview;

        try {
            const ver_info = await SELECT.one.from(common_version)
                .where({ ver: ver })
                .orderBy('createdAt desc');

            if (!ver_info) throw new Error('호출 파라미터의 version 정보가 존재하지 않습니다');

            const year = ver_info.year;
            const month = ver_info.month;

            let oInfo = {
                ver_no: ver,
                ver_tag: '',
                erp_ver: erp_ver,
                year: year,
                month: month,
                cust_param: batch?.cust_param
            };

            /**
             * 인터페이스 마스터 정보 조회
             */
            let batch_conditon = { use_yn: true, table_name: table_name };
            if (source) batch_conditon = { use_yn: true, table_name: table_name, source: source };

            const if_info = await SELECT.distinct.from(common_interface_item_view)
                .columns('batch_title', 'job_name',
                    'source', 'is_yn', 'api', 'api_parameter',
                    'if_step', 'table_name', 'procedure_name',
                    'trsf_table_name', 'trsf_procedure_name'
                )
                .where(batch_conditon);

            /**
             * RCV
            */
            const rcv_info = if_info.find(o => o.if_step === 'RCV');
            const code_info = if_info.find(o => o.if_step === 'CODE');

            if (!rcv_info && !code_info) throw new Error('batch 정보가 올바르지 않습니다');

            if (rcv_info) {

                const tx_rcv = cds.tx();
                // 기존 데이터 삭제 후 배치 실행
                // await tx_rcv.run(DELETE.from(rcv_info.table_name).where({ ver: oInfo.ver_no }));
                await tx_rcv.run(
                    UPDATE(common_interface_log).set({ current_yn: false })
                        .where({ ver: oInfo.ver_no, if_step: rcv_info.if_step, source: rcv_info.source, table_name: rcv_info.table_name })
                );

                await tx_rcv.commit();

                // [step-4 RCV 실행]
                await call_rcv_batch(rcv_info, oInfo);

                /**
                 * TRSF
                 */
                const tx_trsf = cds.tx();

                await tx_trsf.run(
                    UPDATE(common_interface_log).set({ current_yn: false })
                        .where({ ver: oInfo.ver_no, if_step: 'TRSF', source: rcv_info.table_name, table_name: rcv_info.trsf_table_name })
                );
                // [step-5 TRSF 실행]
                await tx_trsf.run(`CALL ${rcv_info.trsf_procedure_name}( VER => '${oInfo.ver_no}', O_RESULT => ? )`)
                    .then(async res => {
                        if (res.O_RESULT.find(o => o.RESULT_CODE === 'NG')) {
                            throw new Error(res.O_RESULT.find(o => o.RESULT_CODE === 'NG')?.SQL_ERROR_MESSAGE);
                        }
                        if (rcv_info.trsf_table_name === 'COMMON_PROJECT' || rcv_info.trsf_table_name === 'PL_IF_WIDEVIEW') {
                            // COMMON_PROJECT from PROMIS 인터페이스 후
                            // 프로미스에 없는 프로젝트 + OS 프로젝트 ERP 에서 재호출
                            // ERP 에 HTTP 요청으로 조회해야 해서 CAP 핸들러 API를 통해 기능 호출
                            const a = await SELECT.from(common_if_project).columns(`count(*) as prj_count`).where({ver: oInfo.ver_no});
                            const b = await SELECT.from(pl_if_wideview).columns(`count(*) as pl_count`).where({ver: oInfo.ver_no});
                            if (a.prj_count > 0 && b.pl_count > 0) {
                                await interface_srv.execute_wbs_prj_batch({ ver: oInfo.ver_no, trsf: true });
                            }
                        }
                    })
                    .catch(oError => {
                        throw new Error(oError.message);
                    });

                await tx_trsf.commit();
            }

            /**
             * CODE
             */
            if (code_info) {
                const tx_code = cds.tx();

                await tx_code.run(
                    UPDATE(common_interface_log).set({ current_yn: false })
                        .where({ ver: oInfo.ver_no, if_step: 'CODE', source: code_info.source, table_name: code_info.table_name })
                );

                try {
                    if (code_info.api_parameter) {
                        await interface_srv[code_info.api](code_info.api_parameter);
                    } else {
                        await interface_srv[code_info.api];
                    };
                } catch (error) {
                    insert_if_log(ver_info.ver, code_info.if_step, code_info.table_name, code_info.procedure_name, false, error?.message, null);

                    throw new Error(error?.message);
                }

                insert_if_log(ver_info.ver, code_info.if_step, code_info.table_name, code_info.procedure_name, true, null, null);

                await tx_code.commit();
            }


            let oReturn = {
                code: "ok",
                message: `Interface Batch ${table_name} Success!`
            }

            return oReturn;

        } catch (oError) {
            throw new Error(oError.message);
        }
    })
}