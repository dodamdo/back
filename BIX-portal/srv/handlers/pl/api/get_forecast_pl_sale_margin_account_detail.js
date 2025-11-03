const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_sale_margin = require('../../function/get_sale_margin');

module.exports = (srv) => {
    srv.on('get_forecast_pl_sale_margin_account_detail', async (req) => {
        try {
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            const oResult = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            // entities('<cds namespace 명>').<cds entity 명>
            // srv .cds 에 using from 구문에 엔티티가 속한 db .cds 파일이 최소 한 번이라도 걸려있어야 db.entities 로 엔티티 인식가능
            // (서비스에 등록할 필요는 없음)

            /**
             * common.org_full_level_view [조직정보]
             */
            const org_full_level = db.entities('common').org_full_level_view;

            /**
             * common.account 정보
             */
            const common_account = db.entities('common').account_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id, display_type } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'lv3_ccorg_cd', 'org_tp'])
                .where({ 'org_id': org_id, 'org_tag': req.data?.tag });

            if (!orgInfo) return '조직 조회 실패';

            // DB 쿼리 실행 (병렬)
            const [query, account_query, target_query] = await Promise.all([
                get_sale_margin(req,orgInfo,'forecast_acc_sale'),
                SELECT.from(common_account).columns(['biz_tp_account_cd', 'biz_tp_account_nm', 'sort_order']).where({'tag' : req.data?.tag}), // account 정보
                get_org_target(req,year,['A01'],'account_sale'), // function에 있는 핸들러를 통해 목표값 불러옴 [ex) A01 = '매출']
            ]);
            
            // display_type 파라미터가 chart가 아니고 account 매출의 데이터가 없을 경우 빈배열 return 
            if (display_type !== 'chart' && !query.length) {
                return []
            }
            
            let o_result = {}
            let o_total = { "display_order": 0, "item_order": 1, "type":'매출', "account_nm": '합계', "account_cd": 'total', target: 0 }

            let o_target = target_query.find(target => target.org_id === org_id)
                    
            // 총합데이터
            o_total['secured_value'] = query[0].total?.CURR_SECURED_SALE_TOTAL_AMT ?? 0
            o_total['not_secured_value'] = query[0].total?.CURR_NOT_SECURED_SALE_AMT ?? 0
            o_total['forecast_value'] = query[0].total?.CURR_FORECAST_AMT ?? 0
            o_total['yoy'] = query[0].total?.YOY ?? 0

            const pl_data = query[0].pl;

            // 년도별로 분류한 데이터를 Account별로 정리
            account_query.forEach(account => {
                let o_pl = pl_data.find(pl => pl.BIZ_TP_ACCOUNT_CD === account.biz_tp_account_cd);
                if (!o_result[`${account.biz_tp_account_cd}_sale`]) {
                    o_result[`${account.biz_tp_account_cd}_sale`] = {
                        display_order: account.sort_order,
                        item_order: 1,
                        type:"매출",
                        account_nm: account.biz_tp_account_nm,
                        account_cd: account.biz_tp_account_cd,
                    }
                }
                o_result[`${account.biz_tp_account_cd}_sale`]['secured_value'] = (o_pl?.CURR_SECURED_SALE_TOTAL_AMT ?? 0)
                o_result[`${account.biz_tp_account_cd}_sale`]['not_secured_value'] = (o_pl?.CURR_NOT_SECURED_SALE_AMT ?? 0)
                o_result[`${account.biz_tp_account_cd}_sale`]['forecast_value'] = (o_pl?.CURR_FORECAST_AMT ?? 0)
                o_result[`${account.biz_tp_account_cd}_sale`]['plan_ratio'] = (o_pl?.CURR_FORECAST_AMT ?? 0) - ((o_target?.[`${account.biz_tp_account_cd}`] ?? 0)*100000000)
                o_result[`${account.biz_tp_account_cd}_sale`]['yoy'] = (o_pl?.YOY ?? 0)

                o_total['target'] += (o_target?.[`${account.biz_tp_account_cd}`] ?? 0)
            })

            // 합계 계획비, 전년비 계산
            o_total.plan_ratio = o_total.forecast_value - o_total.target * 100000000

            // 객체를 배열로 변경
            let a_result = Object.values(o_result)

            /**
            * display_order 오름차순으로 정렬
            */
            let a_sort_field = [
                { field: "display_order", order: "asc" },
            ];
            a_result = sort_array(a_result,a_sort_field)

            oResult.push(o_total,...a_result)
            
            return oResult;
        } catch (error) {
            console.error(error);
            return { code: error.code, message: error.message, isError: true }
        }
    });
};