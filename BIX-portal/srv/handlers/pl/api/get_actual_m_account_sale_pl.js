const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_org_target = require('../../function/get_org_target');
const get_sale_margin = require('../../function/get_sale_margin');

module.exports = (srv) => {
    srv.on('get_actual_m_account_sale_pl', async (req) => {
        try {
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
             * common.org_full_level_view [조직정보]
             */
            const org_full_level = db.entities('common').org_full_level_view;

            //account org mapping 용
            const account_org_map = db.entities('common').account_org_map;

            //account 데이터
            const account_view = db.entities('common').account_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_tp', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) {return '조직 조회 실패';}

            //조직 정보
            const org_col_nm = orgInfo.org_level + '_id';

            //account org mapping 용 where 조건
            const account_map_where = org_col_nm === 'div_id' ? { 'org_ccorg_cd': orgInfo.org_ccorg_cd } : {};

            // DB 쿼리 실행 (병렬)
            const [target_data, account_data, account_org_map_data, org_full_level_data, pl_data] = await Promise.all([
                get_org_target(req,year, ['A01'],'account_sale'),
                SELECT.from(account_view).columns(['biz_tp_account_cd', 'biz_tp_account_nm', 'sort_order']).where({'tag' : req.data?.tag}),
                SELECT.from(account_org_map).columns(["biz_tp_account_cd", "org_ccorg_cd"]).where(account_map_where),
                SELECT.from(org_full_level).columns(['org_ccorg_cd', 'org_name', 'org_order']).where({ 'org_tag' : req.data?.tag }),
                get_sale_margin(req, orgInfo, 'actual_acc_sale')
            ]);

            // 매출 목표값
            const target_sale = target_data.find(o_target_data => o_target_data.org_id === org_id);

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
                
                if(o_account_data && o_org_data){
                    const o_sale = {
                        org_order: o_org_data.org_order,
                        account_order: o_account_data.sort_order,
                        item_order: 1,
                        div_name: o_org_data.org_name,
                        div_value: a_pl_div_data.reduce((iSum, oData) => iSum += (oData?.CURR_SECURED_SALE_AMT || 0), 0),
                        account_cd: o_map_data.biz_tp_account_cd,
                        account_nm: o_account_data.biz_tp_account_nm,
                        type: "매출",
                        target_curr_y_value: (target_sale?.[`${o_map_data.biz_tp_account_cd}`] ?? 0),
                        actual_curr_ym_value: o_curr_pl_data?.CURR_SECURED_SALE_AMT || 0
                    }

                    // aResult에 추가 (마진 제거됨)
                    aResult = aResult.concat([o_sale]);    
                }
            })

            // 최종 정렬
            const a_sort_field = [
                { field: "org_order", order: "asc" },
                { field: "account_order", order: "asc" },
                { field: "item_order", order: "asc" }
            ];
            aResult = sort_array(aResult, a_sort_field);

            return aResult;
        } catch (error) {
            console.error(error);
            return { code: error.code, message: error.message, isError: true }
        }
    });
}
