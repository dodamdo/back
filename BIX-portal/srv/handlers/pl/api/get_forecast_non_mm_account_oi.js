const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_non_mm = require('../../function/get_non_mm');

module.exports = (srv) => {
    srv.on('get_forecast_non_mm_account_oi', async (req) => {
        try {
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            let oResult = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            // entities('<cds namespace 명>').<cds entity 명>
            // srv .cds 에 using from 구문에 엔티티가 속한 db .cds 파일이 최소 한 번이라도 걸려있어야 db.entities 로 엔티티 인식가능
            // (서비스에 등록할 필요는 없음)
            /**
             * common.org_full_level_view [조직정보]
             * 조직구조 view
             */
            const org_full_level = db.entities('common').org_full_level_view;
            /**
             * common.account_view [Account정보]
             * Account 조회 view
             */
            const account_view = db.entities('common').account_view
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;
            
            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'lv3_ccorg_cd', 'org_ccorg_cd', 'org_tp'])
                .where({ 'org_id': org_id, 'org_tag': req.data?.tag });

            if (!orgInfo) return '조직 조회 실패';

            // DB 쿼리 실행 (병렬)
            const [pl_data, account_data] = await Promise.all([
                get_non_mm(req, orgInfo, 'forecast_account_detail'),
                SELECT.from(account_view).columns(['biz_tp_account_cd', 'biz_tp_account_nm', 'sort_order']).where({'tag' : req.data?.tag})
            ]);

            // pl 데이터가 없을 경우 빈배열 return 
            if (!pl_data.length) {
                return []
            }

            let o_result = {}

            // 총합 데이터
            let o_total = {
                'sale': { display_order: 1, item_order: 1, account_nm: '합계', account_cd: 'total', type: "매출" },
                'margin': { display_order: 1, item_order: 2, account_nm: '합계', account_cd: 'total', type: "마진" },
                'margin_rate': { display_order: 1, item_order: 3, account_nm: '합계', account_cd: 'total', type: "마진율" }
            }
            
            // 매출
            o_total[`sale`]['secured_value'] = pl_data[0].total?.CURR_SECURED_SALE_TOTAL_AMT ?? 0
            o_total[`sale`]['not_secured_value'] = pl_data[0].total?.CURR_NOT_SECURED_SALE_AMT ?? 0
            o_total[`sale`]['forecast_value'] = pl_data[0].total?.CURR_FORECAST_SALE_AMT ?? 0
            o_total[`sale`]['yoy'] = pl_data[0].total?.FORECAST_SALE_YOY ?? 0

            // 마진
            o_total[`margin`]['secured_value'] = pl_data[0].total?.CURR_SECURED_MARGIN_TOTAL_AMT ?? 0
            o_total[`margin`]['not_secured_value'] = pl_data[0].total?.CURR_NOT_SECURED_MARGIN_AMT ?? 0
            o_total[`margin`]['forecast_value'] = pl_data[0].total?.CURR_FORECAST_MARGIN_AMT ?? 0
            o_total[`margin`]['yoy'] = pl_data[0].total?.FORECAST_MARGIN_YOY ?? 0

            // 마진율
            o_total['margin_rate']['secured_value'] = pl_data[0].total?.CURR_SECURED_MARGIN_TOTAL_RATE ?? 0
            o_total['margin_rate']['not_secured_value'] = pl_data[0].total?.CURR_NOT_SECURED_MARGIN_RATE ?? 0
            o_total['margin_rate']['forecast_value'] = pl_data[0].total?.CURR_FORECAST_MARGIN_RATE ?? 0
            o_total[`margin_rate`]['yoy'] = pl_data[0].total?.FORECAST_MARGIN_RATE_YOY ?? 0
            
            // 데이터를 Account 별로 정리
            account_data.forEach(account => {
                let o_pl = pl_data[0].non_mm.find(pl => pl.BIZ_TP_ACCOUNT_CD === account.biz_tp_account_cd);
                if (!o_result[`${account.biz_tp_account_cd}_sale`]) {
                    o_result[`${account.biz_tp_account_cd}_sale`] = { display_order: account.sort_order + 1, item_order: 1, account_nm: account.biz_tp_account_nm, account_cd: account.biz_tp_account_cd, type: "매출" }
                    o_result[`${account.biz_tp_account_cd}_margin`] = { display_order: account.sort_order + 1, item_order: 2, account_nm: account.biz_tp_account_nm, account_cd: account.biz_tp_account_cd, type: "마진" }
                    o_result[`${account.biz_tp_account_cd}_margin_rate`] = { display_order: account.sort_order + 1, item_order: 3, account_nm: account.biz_tp_account_nm, account_cd: account.biz_tp_account_cd, type: "마진율" }
                }

                // 매출
                o_result[`${account.biz_tp_account_cd}_sale`]['secured_value'] = o_pl?.CURR_SECURED_SALE_TOTAL_AMT ?? 0
                o_result[`${account.biz_tp_account_cd}_sale`]['not_secured_value'] = o_pl?.CURR_NOT_SECURED_SALE_AMT ?? 0
                o_result[`${account.biz_tp_account_cd}_sale`]['forecast_value'] = o_pl?.CURR_FORECAST_SALE_AMT ?? 0
                o_result[`${account.biz_tp_account_cd}_sale`]['yoy'] = o_pl?.FORECAST_SALE_YOY ?? 0

                // 마진
                o_result[`${account.biz_tp_account_cd}_margin`]['secured_value'] = (o_pl?.CURR_SECURED_MARGIN_TOTAL_AMT ?? 0)
                o_result[`${account.biz_tp_account_cd}_margin`]['not_secured_value'] = (o_pl?.CURR_NOT_SECURED_MARGIN_AMT ?? 0)
                o_result[`${account.biz_tp_account_cd}_margin`]['forecast_value'] = (o_pl?.CURR_FORECAST_MARGIN_AMT ?? 0)
                o_result[`${account.biz_tp_account_cd}_margin`]['yoy'] = (o_pl?.FORECAST_MARGIN_YOY ?? 0)
                
                // 마진율
                o_result[`${account.biz_tp_account_cd}_margin_rate`]['secured_value'] = o_pl?.CURR_SECURED_MARGIN_TOTAL_RATE ?? 0
                o_result[`${account.biz_tp_account_cd}_margin_rate`]['not_secured_value'] = o_pl?.CURR_NOT_SECURED_MARGIN_RATE ?? 0
                o_result[`${account.biz_tp_account_cd}_margin_rate`]['forecast_value'] = o_pl?.CURR_FORECAST_MARGIN_RATE ?? 0
                o_result[`${account.biz_tp_account_cd}_margin_rate`]['yoy'] = o_pl?.FORECAST_MARGIN_RATE_YOY ?? 0

            })

            // 객체 데이터를 배열로 변경
            const a_result = Object.values(o_result)
            const a_total = Object.values(o_total);

            oResult.push(...a_total, ...a_result);

            /**
            * display_order, item_order기준 오름차순으로 정렬
            */
            let a_sort_field = [
                { field: "display_order", order: "asc" },
                { field: "item_order", order: "asc" },
            ];

            oResult = sort_array(oResult,a_sort_field)

            return oResult;
        } catch (error) {
            console.error(error);
            return { code: error.code, message: error.message, isError: true }
        }
    });
}