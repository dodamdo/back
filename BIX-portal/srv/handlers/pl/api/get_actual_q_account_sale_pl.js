const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_sale_margin = require('../../function/get_sale_margin');

module.exports = (srv) => {
    srv.on('get_actual_q_account_sale_pl', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            let aResult = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            // entities('<cds namespace 명>').<cds entity 명>
            // srv .cds 에 using from 구문에 엔티티가 속한 db .cds 파일이 최소 한 번이라도 걸려있어야 db.entities 로 엔티티 인식가능
            // (서비스에 등록할 필요는 없음)
            /**
             * 조직구조 테이블
             */
            const org_full_level = db.entities('common').org_full_level_view;
            const account_org_map = db.entities('common').account_org_map;
            const account_view = db.entities('common').account_view;
            // =================================================================================

            /**
             * 최상위 조직 정보 반환
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_ccorg_cd', 'org_level', 'lv3_ccorg_cd']).where({ org_id: { '!=': null }, org_parent: null, 'org_tag' : req.data?.tag });
            if (!orgInfo){return '조직 조회 실패';}

            // DB 쿼리 실행 (병렬)
            const [account_data, account_org_map_data, org_full_level_data, pl_data] = await Promise.all([
                SELECT.from(account_view).columns(['biz_tp_account_cd', 'biz_tp_account_nm', 'sort_order']).where({'tag' : req.data?.tag}),
                SELECT.from(account_org_map).columns(["biz_tp_account_cd", "org_ccorg_cd"]),
                SELECT.from(org_full_level).columns(['org_ccorg_cd', 'org_name', 'org_order']).where({ 'org_tag' : req.data?.tag }),
                get_sale_margin(req, orgInfo, 'actual_acc_sale')
            ]);

            // account별로 데이터 반환
            account_org_map_data.forEach(o_map_data => {
                // 금년, 작년 PL
                const o_curr_pl_data = pl_data[0].pl.find(o_pl_data => o_pl_data.BIZ_TP_ACCOUNT_CD === o_map_data.biz_tp_account_cd);
                
                // Account, 조직 데이터
                const o_account_data = account_data.find(o_account_data => o_account_data.biz_tp_account_cd === o_map_data.biz_tp_account_cd);
                const o_org_data = org_full_level_data.find(o_data => o_data.org_ccorg_cd === o_map_data.org_ccorg_cd);

                // 동일한 부문의 데이터
                const o_div_account_data = account_org_map_data.filter(o_data => o_data.org_ccorg_cd === o_map_data.org_ccorg_cd);
                const a_pl_div_data = pl_data[0].pl.filter(o_pl_data => {
                    if (o_div_account_data.some(o_data => o_data.biz_tp_account_cd === o_pl_data.BIZ_TP_ACCOUNT_CD)) {
                        return true;
                    }
                });
                const i_org_curr_sum =  a_pl_div_data.reduce((iSum, oData) => iSum += (oData?.CURR_SECURED_SALE_AMT || 0), 0);
                const i_org_last_sum =  a_pl_div_data.reduce((iSum, oData) => iSum += (oData?.LAST_SECURED_SALE_AMT || 0), 0);

                if(o_account_data && o_org_data){
                    const o_sale = {
                        biz_tp_account_cd : o_map_data.biz_tp_account_cd,
                        org_ccorg_cd : o_org_data.org_ccorg_cd,
                        org_sort_order : o_org_data.org_order,
                        org_name : o_org_data.org_name,
                        curr_sale : o_curr_pl_data?.CURR_SECURED_SALE_AMT ?? 0,
                        last_sale : o_curr_pl_data?.LAST_SECURED_SALE_AMT ?? 0,
                        acc_sort_order : o_account_data.sort_order,
                        acc_name : o_account_data.biz_tp_account_nm.split('. ')[1],
                        org_curr_sale_sum : i_org_curr_sum,
                        org_last_sale_sum : i_org_last_sum,
                        org_sale_sum_gap : i_org_curr_sum - i_org_last_sum
                    }

                    // aResult에 추가 (마진 제거됨)
                    aResult = aResult.concat([o_sale]);
                }
            })

            // 최종 정렬
            const a_sort_field = [
                { field: "org_sort_order", order: "asc" },
                { field: "acc_sort_order", order: "asc" }
            ];
            aResult = sort_array(aResult, a_sort_field);

            return aResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true}
        } 
    });
}