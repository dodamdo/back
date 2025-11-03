const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_sga = require('../../function/get_sga');
const sort_array = require('../../function/sort_array');

module.exports = (srv) => {
    srv.on('get_actual_m_sga', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            // function 호출 리턴 객체
            let aRes = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            // entities('<cds namespace 명>').<cds entity 명>
            /**
             * common_org_full_level_view [조직정보]
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;
                
            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', "org_name"]).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo){return '조직 조회 실패';}

            // 조직 정보
            const org_col_nm = orgInfo.org_level+'_id';
            const org_col_nm_name = orgInfo.org_name;

            // 조회 조건 별 하위 집계대상 (전사~ 부문 상위 - 부문 / 부문 - 본부 / 본부 - 팀)
            let search_org, search_org_name, search_org_ccorg
            if (org_col_nm === 'lv1_id' || org_col_nm === 'lv2_id' || org_col_nm === 'lv3_id') {
                search_org = 'div_id';
                search_org_name = 'div_name';
                search_org_ccorg = 'div_ccorg_cd';
            } else if (org_col_nm === 'div_id' || org_col_nm === 'hdqt_id') {
                search_org = 'hdqt_id';
                search_org_name = 'hdqt_name';
                search_org_ccorg = 'hdqt_ccorg_cd';
            } else {return [];}

            // DB 쿼리 실행 (병렬)
            const [org_query, query] = await Promise.all([
                SELECT.from(org_full_level).columns([search_org, search_org_name, search_org_ccorg, 'org_order']).where({ [org_col_nm]: org_id, 'org_tag' : req.data?.tag }).orderBy('org_order'),
                get_sga(req, orgInfo, 'actual_detail')
            ]);

            //조직 리스트
            const org_list = [];
            org_query.forEach(data=>{
                if(!org_list.find(data2=>data2.id === data[search_org]) && data[search_org]){
                    const oTemp = {
                        id : data[search_org],
                        name : data[search_org_name],
                        ccorg : data[search_org_ccorg],
                        org_order : data['org_order']
                    };
                    org_list.push(oTemp);
                };
            });
            
            // 데이터 구성
            const a_result = [];
            org_list.forEach(data => {
                const o_curr_y_sga_org = query[0].sga.find(b => b.ccorg_cd === data.ccorg);
                const temp_data = {
                    div_id: data.id,
                    org_name: data.name,
                    org_order: data.org_order,
                    labor:o_curr_y_sga_org?.['CURR_SECURED_LABOR_AMT'] ?? 0,
                    invest:o_curr_y_sga_org?.['CURR_SECURED_INVEST_AMT'] ?? 0,
                    expense:o_curr_y_sga_org?.['CURR_SECURED_EXPENSE_AMT'] ?? 0
                }

                a_result.push(temp_data);
            });

            //합계 데이터 구성
            if(org_col_nm === 'div_id'){
                const temp_data = {
                    div_id: org_id,
                    org_name: org_col_nm_name,
                    org_order: 0,
                    labor: query[0].total?.CURR_SECURED_LABOR_AMT ?? 0,
                    invest: query[0].total?.CURR_SECURED_INVEST_AMT ?? 0,
                    expense: query[0].total?.CURR_SECURED_EXPENSE_AMT ?? 0
                }

                aRes.push(temp_data);
            };
            aRes.push(...a_result);

            // org_order 순으로 최종 정렬
            const aSortFields = [
                { field: "org_order", order: "asc" }
            ];
            aRes = sort_array(aRes, aSortFields);

            return aRes;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}