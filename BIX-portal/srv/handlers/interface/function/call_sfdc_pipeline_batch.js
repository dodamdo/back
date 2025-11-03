const { func } = require('@sap/cds/lib/ql/cds-ql');
const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const insert_if_log = require('./insert_if_log');

module.exports = async (req) => {

    const { auto, ver, cust_param } = req.data;
    const tx_main = cds.tx(req);
    const tx_ver = cds.tx();
    const tx_trsf = cds.tx();
    const db = await cds.connect.to('db');
    const common_version_sfdc = db.entities('common').version_sfdc;

    const now = new Date();
    // const sfdc_year = (now.getFullYear()).toString();
    // const sfdc_month = (now.getMonth() + 1).toString().padStart(2, '0');
    // const sfdc_date = String(now.getDate()).padStart(2, '0');

    // 주간 보고서 기준 날짜 계산
    const now_kr = new Date(now.toLocaleString("en-US", {
        timeZone: "Asia/Seoul",
    }));

    const sfdc_year = String(now_kr.getUTCFullYear());
    const mN = now_kr.getUTCMonth() + 1;
    const sfdc_month = String(mN).padStart(2, '0');
    const sfdc_date = String(now_kr.getDate()).padStart(2, '0');

    // 이번 달 1일
    const firstDay = new Date(Date.UTC(now_kr.getUTCFullYear(), mN - 1, 1));
    const dow = firstDay.getUTCDay();

    // 달의 첫 토요일
    const daysToSat = (6 - dow + 7) % 7;  // 6=토
    const firstSat = new Date(firstDay);
    firstSat.setUTCDate(firstDay.getUTCDate() + daysToSat);

    // 오늘이 속한 주의 토요일
    const thisSat = new Date(now_kr);
    const thisDow = thisSat.getUTCDay(); // 0=일, ..., 6=토
    thisSat.setUTCDate(thisSat.getUTCDate() - ((thisDow + 1) % 7));

    // 주차 계산 (첫 토요일부터 며칠 차이인지)
    const diffDays = Math.floor((thisSat - firstSat) / (24 * 60 * 60 * 1000));
    const sfdc_week = String((diffDays < 0) ? 1 : Math.floor(diffDays / 7) + 1).padStart(2, '0');

    // const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    // const offset = (firstOfMonth.getDay() + 6) % 7;
    // const sfdc_week = Math.ceil((Number(sfdc_date) + offset) / 7);

    var ver_no;

    try {
        if (ver) {  // 버전을 api 파라미터로 받을 경우 (temp)
            ver_no = ver;
        } else {
            // if (ver_info) { // 이번 달 최신 버전이 존재 할 경우, [최신 버전 + 1] 신규 버전코드 생성
            //     ver_no = ver_info.ver_sfdc.substr(0, 7) + (Number(ver_info.ver_sfdc.slice(7)) + 1).toString().padStart(2, '0');
            // }

            // 버전코드 기본형태
            ver_no = `D${sfdc_year}${sfdc_month}${sfdc_week}`;

            // 연, 월, 주가 같은 데이터
            const ver_info = await SELECT.one.from(common_version_sfdc).columns('ver_sfdc').where({ ver_sfdc: ver_no });
            if (ver_info) {
                // [step-2 기존 버전코드 수정]
                await tx_ver.run(UPDATE(common_version_sfdc).set({
                    tag: 'P', auto_yn: auto ? true : false
                }).where({ ver_sfdc: ver_no }));
            } else {
                // [step-2 신규 버전코드 등록]
                await tx_ver.run(INSERT([{
                    if_id: func('SYSUUID')[0], ver_sfdc: ver_no, year: sfdc_year, month: sfdc_month, week: sfdc_week, day: sfdc_date, tag: 'P', auto_yn: auto ? true : false
                }]).into(common_version_sfdc));
            }

            await tx_ver.commit();
        }

        /**
         * SFDC 인터페이스 API 파라미터 (YYMMDD001 / 001 은 SEQ)
         * 
         * SEQ는 001이 기본값이며, SFDC 측에서 같은 날짜에 두 번 이상 데이터 적재 시 구분자로 사용
         */
        const cal_dt = (cust_param) ? cust_param : `${sfdc_year.slice(2)}${sfdc_month}${sfdc_date}W01`;

        /**
         * API 호출 파라미터 (VER + cal_dt__c)
         */
        let oData = {
            VER: ver_no,
            'cal_dt__c': `${cal_dt}`
        };

        let oRequestInfo = { destinationName: 'ERP_IT_CAP' };
        if (process.env.NODE_ENV !== 'production') {
            oRequestInfo = { url: 'http://localhost:5000' }
        }

        const RCV_PARAM = {
            if_step: 'RCV',
            api: '/http/SF6001',
            source: 'SFDC',
            table_name: 'PL_IF_SFDC',
            procedure_name: 'P_IF_PL_SFDC_RCV',
        };
        const TRSF_PARAM = {
            if_step: 'TRSF',
            source: 'PL_IF_SFDC_PIPELINE',
            table_name: 'PL_SFDC_CONTRACT',
            procedure_name: 'P_IF_PL_SFDC_PIPELINE_TRSF',
        };

        /**
         * [RCV] SFDC IS I/F API 호출
         */
        await executeHttpRequest(
            oRequestInfo,
            {
                method: 'post',
                url: RCV_PARAM.api,
                data: oData
            },
            {
                fetchCsrfToken: true
            }
        ).then(res => {
            // 200 ok 로 에러메시지가 넘어오는 경우..
            if (res.data.returnCode === 'E') {
                insert_if_log(ver_no, RCV_PARAM.if_step, RCV_PARAM.source, RCV_PARAM.table_name, RCV_PARAM.procedure_name, false, err.response?.data?.message?.slice(0, 500), err.response?.data?.message.match(/\[(\d+)\]/)?.[1] ?? null);
                throw new Error(res.data?.message);
            }
        }).catch(err => {
            if (err.status === 500) {
                insert_if_log(ver_no, RCV_PARAM.if_step, RCV_PARAM.source, RCV_PARAM.table_name, RCV_PARAM.procedure_name, false, err.response?.data?.message?.slice(0, 500), err.response?.data?.message.match(/\[(\d+)\]/)?.[1] ?? null);
                throw new Error(err.response?.data?.message);
            } else {
                let err_text = err.request.path + ' -- ' + err.request.method + ' -- ' + err.message + ' -- ' + err.stack;
                insert_if_log(ver_no, RCV_PARAM.if_step, RCV_PARAM.source, RCV_PARAM.table_name, RCV_PARAM.procedure_name, false, err_text.slice(0, 500), null);
                throw new Error(err_text);
            }
        });

        await tx_trsf.run(`CALL ${TRSF_PARAM.procedure_name}( VER => '${ver_no}', O_RESULT => ? )`)
            .then(res => {
                if (res.O_RESULT.find(o => o.RESULT_CODE === 'NG')) {
                    throw new Error(res.O_RESULT.find(o => o.RESULT_CODE === 'NG').SQL_ERROR_MESSAGE);
                }
            })
            .catch(err => {
                // insert_if_log(ver_no, TRSF_PARAM.if_step, TRSF_PARAM.source, TRSF_PARAM.table_name, RCV_PARAM.procedure_name, false, err.message?.slice(0, 500), err.code);
                throw new Error(err);
            });

        let oReturn = {
            status: "ok",
            message: "Interface Batch Success!",
            ver_no: ver_no
        }

        await tx_trsf.commit();
        await tx_main.run(UPDATE(common_version_sfdc).set({ tag: 'O' }).where({ tag: 'C' }));   // C(Current) -> O(Old) 
        await tx_main.run(UPDATE(common_version_sfdc).set({ tag: 'C' }).where({ ver_sfdc: ver_no }));   // P(Pending) -> C(Current)
        return oReturn;
    } catch (e) {
        await tx_trsf.commit();
        return { status: "error", message: e.message, ver_no: ver_no };
    }
}

