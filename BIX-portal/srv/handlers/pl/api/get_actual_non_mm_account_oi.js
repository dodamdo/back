const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_non_mm = require('../../function/get_non_mm');

module.exports = (srv) => {
    srv.on('get_actual_non_mm_account_oi', async (req) => {
        try{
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
             * 조직구조 테이블
             */
            const org_full_level = db.entities('common').org_full_level_view;

            // account 정보
            const account_view = db.entities('common').account_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_tp', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo){return '조직 조회 실패';}

            // DB 쿼리 실행 (병렬)
            const [account_data, pl_data] = await Promise.all([
                SELECT.from(account_view).columns(['biz_tp_account_cd', 'biz_tp_account_nm', 'sort_order']).where({'tag' : req.data?.tag}).orderBy('sort_order'),
                get_non_mm(req, orgInfo, 'actual_account_detail')
            ]);

            //빈배열 반환
            if( (pl_data?.length ?? 0) === 0 ){
                return [];
            }

            // 합계 데이터 구성
            const o_sale_total = {
                "display_order": 0,
                "item_order": 1,
                "account_cd": "total",
                "account_nm": "합계",
                "type": '매출',
                "actual_curr_ym_value": pl_data[0].total?.CURR_SECURED_SALE_AMT ?? 0
            }
            const o_margin_total = {
                "display_order": 0,
                "item_order": 2,
                "account_cd": "total",
                "account_nm": "합계",
                "type": '마진',
                "actual_curr_ym_value": pl_data[0].total?.CURR_SECURED_MARGIN_AMT ?? 0
            }
            const o_margin_rate_total = {
                "display_order": 0,
                "item_order": 3,
                "account_cd": "total",
                "account_nm": "합계",
                "type": '마진율',
                "actual_curr_ym_value": pl_data[0].total?.CURR_SECURED_MARGIN_RATE ?? 0
            }
            oResult.push(o_sale_total, o_margin_total, o_margin_rate_total);

            //account별 데이터 구성
            account_data.forEach(data => {
                const account = pl_data[0].non_mm.find(data2=>data2.BIZ_TP_ACCOUNT_CD === data.biz_tp_account_cd);
                const o_sale_temp = {
                    "display_order": data.sort_order,
                    "item_order": 1,
                    "account_cd": data.biz_tp_account_cd,
                    "account_nm": data.biz_tp_account_nm,
                    "type": '매출',
                    "actual_curr_ym_value": account?.CURR_SECURED_SALE_AMT ?? 0
                }
                const o_margin_temp = {
                    "display_order": data.sort_order,
                    "item_order": 2,
                    "account_cd": data.biz_tp_account_cd,
                    "account_nm": data.biz_tp_account_nm,
                    "type": '마진',
                    "actual_curr_ym_value": account?.CURR_SECURED_MARGIN_AMT ?? 0
                }
                const o_margin_rate_temp = {
                    "display_order": data.sort_order,
                    "item_order": 3,
                    "account_cd": data.biz_tp_account_cd,
                    "account_nm": data.biz_tp_account_nm,
                    "type": '마진율',
                    "actual_curr_ym_value": account?.CURR_SECURED_MARGIN_RATE ?? 0
                }

                oResult.push(o_sale_temp, o_margin_temp, o_margin_rate_temp);
            });

            //정렬
            const a_sort_field = [
                { field: "display_order", order: "asc" },
                { field: "item_order", order: "asc" }
            ];
            oResult = sort_array(oResult, a_sort_field);
            
            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}