const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_sale_margin = require('../../function/get_sale_margin');
const sort_array = require('../../function/sort_array');

module.exports = (srv) => {
    srv.on('get_cstco_by_biz_account', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            let a_result = [];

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

            // function 입력 파라미터
            const { org_id } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회 및 버전 확인
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name','lv3_ccorg_cd','org_tp']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) return '조직 조회 실패';

            // DB 쿼리 실행 (병렬)
            const cstco_data = await get_sale_margin(req, orgInfo, 'actual_cstco');

            //데이터 없을 경우 빈배열 리턴
            if( (cstco_data?.length ?? 0) === 0 ){
                return [];
            }
            
            //데이터 구성
            cstco_data.forEach(data=>{
                const o_temp = {
                    cstco_nm: data.CSTCO_NM,
                    type: "매출",
                    sort_order: data.SORT_ORDER,
                    curr_value: data.SECURED_SALE_AMT
                }
                a_result.push(o_temp)
            })

            //정렬
            const a_sort_field = [
                { field: "sort_order", order: "asc" }
            ];
            a_result = sort_array(a_result, a_sort_field);

            return a_result
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}