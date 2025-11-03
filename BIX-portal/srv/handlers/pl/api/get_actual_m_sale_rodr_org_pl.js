const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_sale_margin = require('../../function/get_sale_margin');
const get_pipeline = require('../../function/get_pipeline');

module.exports = (srv) => {
    srv.on('get_actual_m_sale_rodr_org_pl', async (req) => {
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
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo){return '조직 조회 실패';}

            //조직 정보를 where 조건에 추가
            const org_col_nm = orgInfo.org_level+'_id';

            //검색 컬럼 설정
            let search_org, search_org_name, search_org_ccorg;
            if(org_col_nm === 'lv1_id' || org_col_nm === 'lv2_id' || org_col_nm === 'lv3_id'){
                search_org = 'div_id';
                search_org_name = 'div_name';
                search_org_ccorg = 'div_ccorg_cd';
            }else if(org_col_nm === 'div_id' || org_col_nm === 'hdqt_id'){
                search_org = 'hdqt_id';
                search_org_name = 'hdqt_name';
                search_org_ccorg = 'hdqt_ccorg_cd';
            }else {return [];}

            // DB 쿼리 실행 (병렬)
            const [pl_data, pipeline_data, org_query] = await Promise.all([
                get_sale_margin(req, orgInfo, 'actual_org_account_detail'),
                get_pipeline(req, orgInfo, 'actual'),
                SELECT.from(org_full_level).columns([search_org, search_org_name, search_org_ccorg, 'org_order']).where({ [org_col_nm]: org_id, 'org_tp' : 'account', 'org_tag' : req.data?.tag })
            ]);

            //조직 리스트
            const org_list = [];
            org_query.forEach(data=>{
                if(!org_list.find(data2=>data2.id === data[search_org]) && data[search_org]){
                    let oTemp = {
                        id : data[search_org],
                        name : data[search_org_name],
                        ccorg : data[search_org_ccorg],
                        org_order : data['org_order']
                    };
                    org_list.push(oTemp);
                };
            });

            //조직 데이터 구성
            const org_data = [];
            org_list.forEach(data=>{
                const o_pl_data = pl_data[0].pl.find(o_data => o_data.ccorg_cd === data.ccorg);
                const o_pipeline_data = pipeline_data.find(o_data => o_data.id === data.id);

                const temp_data = {
                    "display_order": data.org_order,
                    "org_id": data.id,
                    "org_name": data.name,
                    "sale" : o_pl_data?.CURR_SECURED_SALE_AMT ?? 0,
                    "rodr" : o_pipeline_data?.rodr ?? 0,
                }

                org_data.push(temp_data);
            });
            oResult.push(...org_data)

            //합계 데이터 구성
            if(org_col_nm === 'div_id'){
                const total = {
                    "display_order": 0,
                    "org_id": org_id,
                    "org_name": orgInfo.org_name,
                    "sale" : pl_data[0].total?.CURR_SECURED_SALE_AMT ?? 0,
                    "rodr" : pipeline_data.reduce((sum, data) => sum += data?.rodr ?? 0, 0)
                };
                oResult.unshift(total);
            };

            // display_order 순으로 최종 정렬
            const aSortFields = [
                { field: "display_order", order: "asc" }
            ];
            oResult = sort_array(oResult, aSortFields);

            return oResult
        } catch(error) { 
            console.error(error);
            return {code:error.code, message:error.message, isError: true} 
        }
    });
}