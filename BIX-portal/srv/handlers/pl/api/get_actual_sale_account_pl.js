const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const get_sale_margin = require('../../function/get_sale_margin');
const sort_array = require('../../function/sort_array');

module.exports = (srv) => {
    srv.on('get_actual_sale_account_pl', async (req) => {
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

            //account 데이터 테이블
            const account_view = db.entities('common').account_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id, display_type } = req.data;
            
            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_tp', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) {return '조직 조회 실패';}
            
            // DB 쿼리 실행 (병렬)
            const [target_data, account_data, pl_data] = await Promise.all([
                get_org_target(req, year, ['A01'], 'account_sale'),
                SELECT.from(account_view).columns(['biz_tp_account_cd', 'biz_tp_account_nm', 'sort_order']).where({'tag' : req.data?.tag}).orderBy('sort_order'),
                get_sale_margin(req, orgInfo, 'actual_acc_sale')
            ]);

            //데이터가 없을 경우 빈배열 반환
            if(display_type !== 'chart' && (pl_data?.length ?? 0) === 0 ){
                return [];
            }
            
            //목표값
            const o_target = target_data.find(o_target_data => o_target_data.org_id === org_id);

            //합계 베이스 데이터
            const o_total = {
                "display_order": 0,
                "account_cd": org_id,
                "account_nm": "합계",
                "type": "매출",
                "target_curr_y_value": 0,
                "actual_curr_ym_value": pl_data[0].total?.CURR_SECURED_SALE_AMT ?? 0,
                "actual_last_ym_value": pl_data[0].total?.LAST_SECURED_SALE_AMT ?? 0,
                "actual_curr_ym_rate": 0,
                "actual_last_ym_rate": 0
            }

            //account 데이터를 기반으로 데이터 순환 정리.
            account_data.forEach(data =>{
                const o_pl_data = pl_data[0].pl.find(data2 => data2.BIZ_TP_ACCOUNT_CD === data.biz_tp_account_cd);
                const target_sale = o_target?.[`${data.biz_tp_account_cd}`] ?? 0;

                const sale_data =
                {
                    "display_order": data.sort_order,
                    "account_cd": data.biz_tp_account_cd,
                    "account_nm": data.biz_tp_account_nm,
                    "type": "매출",
                    "target_curr_y_value": target_sale,
                    "actual_curr_ym_value": o_pl_data?.CURR_SECURED_SALE_AMT ?? 0,
                    "actual_last_ym_value": o_pl_data?.LAST_SECURED_SALE_AMT ?? 0,
                    "actual_curr_ym_rate": target_sale === 0 ? 0 : (o_pl_data?.CURR_SECURED_SALE_AMT ?? 0) / (target_sale*100000000),
                    "actual_last_ym_rate": (o_pl_data?.LAST_SECURED_SALE_TOTAL_AMT ?? 0) === 0 ? 0 : (o_pl_data?.LAST_SECURED_SALE_AMT ?? 0) / (o_pl_data?.LAST_SECURED_SALE_TOTAL_AMT ?? 0)
                };

                //목표값 합산
                o_total['target_curr_y_value'] += target_sale;

                oResult.push(sale_data);
            })

            // 합계 값 진척도
            o_total.actual_curr_ym_rate = (o_total?.target_curr_y_value ?? 0) === 0 ? 0 : (o_total?.actual_curr_ym_value ?? 0) / (o_total.target_curr_y_value*100000000);
            o_total.actual_last_ym_rate = (pl_data[0].total?.LAST_SECURED_SALE_TOTAL_AMT ?? 0) === 0 ? 0 : (o_total?.actual_last_ym_value ?? 0) / pl_data[0].total.LAST_SECURED_SALE_TOTAL_AMT;

            oResult.unshift(o_total);

            //정렬
            const a_sort_field = [
                { field: "display_order", order: "asc" }
            ];
            oResult = sort_array(oResult, a_sort_field);

            return oResult
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}