const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_non_mm = require('../../function/get_non_mm');
const sort_array = require('../../function/sort_array');

module.exports = (srv) => {
    srv.on('get_actual_non_mm_lob_oi', async (req) => {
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
             */
            const org_full_level = db.entities('common').org_full_level_view;
            
            //lob 코드 얻기 위한 header id
            const code_header = db.entities('common').code_header;
            const code_item = db.entities('common').code_item;
            const a_codeHeader = await SELECT.one.from(code_header).columns(['ID']).where({'category':'BD2'});
            const s_header_id = a_codeHeader['ID'];
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_tp', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo){return '조직 조회 실패';}

            // DB 쿼리 실행 (병렬)
            const [code_item_data, pl_data] = await Promise.all([
                SELECT.from(code_item).columns(['name','value','sort_order']).where({'delete_yn':false,'use_yn':true,'header_ID':s_header_id}),
                get_non_mm(req, orgInfo, 'actual_lob_detail')
            ]);

            //빈배열 반환
            if( (pl_data?.length ?? 0) === 0 ){
                return [];
            }

            //합계값
            const total_sale= {
                sort_order:0,
                display_order:0, 
                lob_name: "합계", 
                type: "매출", 
                actual_curr_ym_value: pl_data[0]?.total?.CURR_SECURED_SALE_AMT ?? 0};
            const total_margin= {
                sort_order:0,
                display_order:1, 
                lob_name: "합계", 
                type: "마진", 
                actual_curr_ym_value: pl_data[0]?.total?.CURR_SECURED_MARGIN_AMT ?? 0};
            const total_margin_rate= {
                sort_order:0,
                display_order:2, 
                lob_name: "합계", 
                type: "마진율", 
                actual_curr_ym_value: pl_data[0]?.total?.CURR_SECURED_MARGIN_RATE ?? 0};
            oResult.push(total_sale, total_margin, total_margin_rate);

            //최종 데이터 구성
            code_item_data.forEach(data=>{
                const lob_data = pl_data[0]?.non_mm.find(data2=>data.name === data2.BD_N2_CD);
                const o_sale_temp = {
                    sort_order:1,
                    display_order: data.sort_order,
                    lob_name: data.name,
                    type:'매출',
                    actual_curr_ym_value: lob_data?.CURR_SECURED_SALE_AMT ?? 0,
                }
                const o_margin_temp = {
                    sort_order:1,
                    display_order: data.sort_order,
                    lob_name: data.name,
                    type:'마진',
                    actual_curr_ym_value: lob_data?.CURR_SECURED_MARGIN_AMT ?? 0,
                }
                const o_margin_rate_temp = {
                    sort_order:1,
                    display_order: data.sort_order,
                    lob_name: data.name,
                    type:'마진율',
                    actual_curr_ym_value: lob_data?.CURR_SECURED_MARGIN_RATE ?? 0,
                }
                oResult.push(o_sale_temp,o_margin_temp,o_margin_rate_temp);
            });

            //정렬
            const a_sort_field = [
                { field: "sort_order", order: "asc" },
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