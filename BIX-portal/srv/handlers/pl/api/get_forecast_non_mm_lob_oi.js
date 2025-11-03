const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_non_mm = require('../../function/get_non_mm');

module.exports = (srv) => {
    srv.on('get_forecast_non_mm_lob_oi', async (req) => {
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
            
            /**
             * common.code_header
             * 코드 헤더 테이블
             */
            const code_header = db.entities('common').code_header;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;
            
            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'lv3_ccorg_cd', 'org_ccorg_cd','org_tp'])
                .where({ 'org_id': org_id, 'org_tag': req.data?.tag });

            if (!orgInfo) return '조직 조회 실패';

            
            // DB 쿼리 실행 (병렬)
            const [pl_data, code_data] = await Promise.all([
                get_non_mm(req, orgInfo, 'forecast_lob_detail'),
                SELECT.from(code_header).where({ category: "BD2" }).columns(header => { header.items(item => { item.name, item.value, item.sort_order }) })
            ]);

            // pl데이터가 없을 경우 빈배열 return 
            if(!pl_data.length){
                return []
            }
            
            const a_code_item = code_data[0].items

            let o_result = {}
            
            // 합계 데이터
            let o_total = {
                'sale':{"display_order": 0, "item_order" : 1, "type": "매출", "org_id":"합계", "org_name" : '합계'},
                'margin':{"display_order": 0, "item_order" : 2, "type": "마진", "org_id":"합계", "org_name" : '합계'},
                'margin_rate':{"display_order": 0, "item_order" : 3, "type": "마진율", "org_id":"합계", "org_name" : '합계'}
            }
            
            // 매출
            o_total[`sale`]['curr_secured_value'] = pl_data[0].total?.CURR_SECURED_SALE_TOTAL_AMT ?? 0
            o_total[`sale`]['curr_not_secured_value'] = pl_data[0].total?.CURR_NOT_SECURED_SALE_AMT ?? 0
            o_total[`sale`]['curr_forecast_value'] = pl_data[0].total?.CURR_FORECAST_SALE_AMT ?? 0
            o_total[`sale`]['yoy'] = pl_data[0].total?.FORECAST_SALE_YOY ?? 0

            // 마진
            o_total[`margin`]['curr_secured_value'] = pl_data[0].total?.CURR_SECURED_MARGIN_TOTAL_AMT ?? 0
            o_total[`margin`]['curr_not_secured_value'] = pl_data[0].total?.CURR_NOT_SECURED_MARGIN_AMT ?? 0
            o_total[`margin`]['curr_forecast_value'] = pl_data[0].total?.CURR_FORECAST_MARGIN_AMT ?? 0
            o_total[`margin`]['yoy'] = pl_data[0].total?.FORECAST_MARGIN_YOY ?? 0

            // 마진율
            o_total['margin_rate']['curr_secured_value'] = pl_data[0].total?.CURR_SECURED_MARGIN_TOTAL_RATE ?? 0
            o_total['margin_rate']['curr_not_secured_value'] = pl_data[0].total?.CURR_NOT_SECURED_MARGIN_RATE ?? 0
            o_total['margin_rate']['curr_forecast_value'] = pl_data[0].total?.CURR_FORECAST_MARGIN_RATE ?? 0
            o_total[`margin_rate`]['yoy'] = pl_data[0].total?.FORECAST_MARGIN_RATE_YOY ?? 0
            
            // 데이터를 LOB별로 정리
            a_code_item.forEach(code => {
                let o_pl = pl_data[0].non_mm.find(pl => pl.BD_N2_CD === code.name);
                if(!o_result[`${code.value}_sale`]){
                    o_result[`${code.value}_sale`]={display_order : code.sort_order, item_order : 1, org_name : code.value, org_id : code.name, type: "매출"}
                    o_result[`${code.value}_margin`]={display_order : code.sort_order, item_order : 2, org_name : code.value, org_id : code.name, type: "마진"}
                    o_result[`${code.value}_margin_rate`]={display_order : code.sort_order, item_order : 3, org_name : code.value, org_id : code.name, type: "마진율"}
                }

                // 매출
                o_result[`${code.value}_sale`]['curr_secured_value'] = o_pl?.CURR_SECURED_SALE_TOTAL_AMT ?? 0
                o_result[`${code.value}_sale`]['curr_not_secured_value'] = o_pl?.CURR_NOT_SECURED_SALE_AMT ?? 0
                o_result[`${code.value}_sale`]['curr_forecast_value'] = o_pl?.CURR_FORECAST_SALE_AMT ?? 0
                o_result[`${code.value}_sale`]['yoy'] = o_pl?.FORECAST_SALE_YOY ?? 0

                // 마진
                o_result[`${code.value}_margin`]['curr_secured_value'] = (o_pl?.CURR_SECURED_MARGIN_TOTAL_AMT ?? 0)
                o_result[`${code.value}_margin`]['curr_not_secured_value'] = (o_pl?.CURR_NOT_SECURED_MARGIN_AMT ?? 0)
                o_result[`${code.value}_margin`]['curr_forecast_value'] = (o_pl?.CURR_FORECAST_MARGIN_AMT ?? 0)
                o_result[`${code.value}_margin`]['yoy'] = (o_pl?.FORECAST_MARGIN_YOY ?? 0)
                
                // 마진율
                o_result[`${code.value}_margin_rate`]['curr_secured_value'] = o_pl?.CURR_SECURED_MARGIN_TOTAL_RATE ?? 0
                o_result[`${code.value}_margin_rate`]['curr_not_secured_value'] = o_pl?.CURR_NOT_SECURED_MARGIN_RATE ?? 0
                o_result[`${code.value}_margin_rate`]['curr_forecast_value'] = o_pl?.CURR_FORECAST_MARGIN_RATE ?? 0
                o_result[`${code.value}_margin_rate`]['yoy'] = o_pl?.FORECAST_MARGIN_RATE_YOY ?? 0
            })

            // 객체데이터를 배열로 변경
            const a_result = Object.values(o_result)
            const a_total = Object.values(o_total)

            oResult.push(...a_total,...a_result)
            
            /**
            * display_order, item_order기준 오름차순으로 정렬
            */
            let aSortFields = [
                { field: "display_order", order: "asc" },
                { field: "item_order", order: "asc" },
            ];

            oResult = sort_array(oResult, aSortFields)
            
            return oResult
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}