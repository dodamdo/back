const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_br = require('../../function/get_br');

module.exports = (srv) => {
    srv.on('get_forecast_br_org_detail', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            let result_data = [];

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

            // function 입력 파라미터
            const { year, month, org_id } = req.data;
            const last_year = (Number(year) - 1).toString();

            /**
             * +++++ TBD +++++
             * 권한 체크하여 사용자가 조회 가능한 조직인지 판별 후 코드 진행
             */

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'lv3_ccorg_cd', 'lv3_name','org_name'])
                .where({ 'org_id': org_id, 'org_tag' : req.data?.tag });

            if (!orgInfo) return '조직 조회 실패';
            
            //조직 정보를 where 조건에 추가
            let org_level = orgInfo.org_level;
            let org_col_nm = org_level + '_ccorg_cd';
            let org_ccorg_cd = orgInfo.org_ccorg_cd;
            let lv3_ccorg_cd = orgInfo.lv3_ccorg_cd;
            let lv3_name = orgInfo.lv3_name;
            
            let org_column = ['div','hdqt'].includes(org_level) ? ['hdqt_ccorg_cd as ccorg_cd', 'hdqt_id as id', 'hdqt_name as name', 'org_order','org_ccorg_cd','lv3_ccorg_cd', 'lv3_id','lv3_name'] : ['div_ccorg_cd as ccorg_cd', 'div_id as id', 'div_name as name', 'org_order','org_ccorg_cd','lv3_ccorg_cd', 'lv3_id','lv3_name'];
            let org_where = ['div','hdqt'].includes(org_level) ? { 'hdqt_ccorg_cd': { '!=': null }, and: { [org_col_nm]: org_ccorg_cd }, 'team_ccorg_cd': null, 'org_tp':'delivery', 'org_tag' : req.data?.tag } : { 'div_ccorg_cd': { '!=': null }, and: { [org_col_nm]: org_ccorg_cd }, 'hdqt_ccorg_cd': null, 'team_ccorg_cd': null, 'org_tp':'delivery', 'org_tag' : req.data?.tag };

            // DB 쿼리 실행 (병렬)
            const [data, org_full_level_data, target_data] = await Promise.all([
                get_br(req,orgInfo,'forecast_detail'),
                SELECT.from(org_full_level).columns(org_column).where(org_where),
                get_org_target(req,year,['A05','A07'],'org'),// function에 정의되어있는 핸들러를 통하여 필요한 목표값을 불러옴 [ex) A05 = 'BR (MM)']
            ]);
            
            // 데이터가 없을 경우 빈배열 return 
            if(!data.length || !(data[0]['total']?.MM_FORECAST??0)){
                return []
            }
            
            const o_total = data[0]['total']
            const a_br = data[0]['br']
            
            let o_result = {}
            
            // 올해 BR(MM), BR(Cost) 목표값
            const curr_lv3_target = target_data.find(oData => '610000' === oData["org_ccorg_cd"]);
            const curr_lv3_target_br_mm_amt = curr_lv3_target?.A05 ?? 0;
            // const curr_lv3_target_br_cost_amt = curr_lv3_target?.A07 ?? 0;
            
            // 선택한 조직의 하위 조직들을 기반으로 반복문 실행
            org_full_level_data.forEach(org => {
                // org 조직에 해당하는 데이터
                const o_br = a_br.find(br => br.CCORG_CD === org.ccorg_cd)

                // 올해 BR(MM), BR(Cost) 목표값
                const curr_target = target_data.find(oData => org["org_ccorg_cd"] === oData["org_ccorg_cd"]);
                const curr_target_br_mm_amt = curr_target?.A05 ?? 0;
                // const curr_target_br_cost_amt = curr_target?.A07 ?? 0;

                // org_id파라미터의 조직정보가 1,2레벨이고, org의 3레벨이 Ackerton Partners인 경우
                if(['lv1','lv2'].includes(org_level) && org.lv3_ccorg_cd === '610000'){
                    const o_lv3_br = a_br.find(br => br.LV3_CCORG_CD === org.lv3_ccorg_cd)
                    if(!o_result[`${org.lv3_ccorg_cd}_mm`]){
                        o_result[`${org.lv3_ccorg_cd}_mm`] = {
                            type: "BR(MM)",
                            org_id: org.lv3_id,
                            org_name: org.lv3_name,
                            display_order: org.org_order,
                            item_order: 1,
                            secured_value: o_lv3_br.MM_SECURED,
                            not_secured_value: o_lv3_br.MM_NOT_SECURED,
                            plan_value: o_lv3_br.MM_FORECAST,
                            plan_ratio: o_lv3_br.MM_FORECAST - (curr_lv3_target_br_mm_amt / 100),
                            yoy: o_lv3_br.MM_FORECAST - o_lv3_br.MM_LAST_FORECAST
                        }
                        // o_result[`${org.lv3_ccorg_cd}_cost`]={
                        //     type: "BR(Cost)",
                        //     org_id: org.lv3_id,
                        //     org_name: org.lv3_name,
                        //     display_order: org.org_order,
                        //     item_order: 2,
                        //     secured_value: o_lv3_br.COST_SECURED,
                        //     not_secured_value: o_lv3_br.COST_NOT_SECURED,
                        //     plan_value: o_lv3_br.COST_FORECAST,
                        //     plan_ratio: o_lv3_br.COST_FORECAST - (curr_lv3_target_br_cost_amt / 100),
                        //     yoy: o_lv3_br.COST_FORECAST - o_lv3_br.COST_LAST_FORECAST
                        // }
                    }
                }else{
                    if(!o_result[`${org.ccorg_cd}_mm`]){
                        o_result[`${org.ccorg_cd}_mm`] = {
                            type: "BR(MM)",
                            org_id: org.id,
                            org_name: org.name,
                            display_order: org.org_order,
                            item_order: 1,
                            secured_value: o_br.MM_SECURED,
                            not_secured_value: o_br.MM_NOT_SECURED,
                            plan_value: o_br.MM_FORECAST,
                            plan_ratio: o_br.MM_FORECAST - (curr_target_br_mm_amt / 100),
                            yoy: o_br.MM_FORECAST - o_br.MM_LAST_FORECAST
                        }
                        // o_result[`${org.ccorg_cd}_cost`]={
                        //     type: "BR(Cost)",
                        //     org_id: org.id,
                        //     org_name: org.name,
                        //     display_order: org.org_order,
                        //     item_order: 2,
                        //     secured_value: o_br.COST_SECURED,
                        //     not_secured_value: o_br.COST_NOT_SECURED,
                        //     plan_value: o_br.COST_FORECAST,
                        //     plan_ratio: o_br.COST_FORECAST - (curr_target_br_cost_amt / 100),
                        //     yoy: o_br.COST_FORECAST - o_br.COST_LAST_FORECAST
                        // }
                    }
                }
            })

            // 객체 데이터를 배열로 변경
            let a_result = Object.values(o_result)

            result_data.push(...a_result)

            // 올해 BR(MM), BR(Cost) 목표값
            const curr_target = target_data.find(oData => orgInfo["org_ccorg_cd"] === oData["org_ccorg_cd"]);
            const curr_target_br_mm_amt = curr_target?.A05 ?? 0;
            // const curr_target_br_cost_amt = curr_target?.A07 ?? 0;

            let o_total_mm = {
                type: "BR(MM)",
                org_id: 'total',
                org_name: org_ccorg_cd === '237100' ? lv3_name : '합계',
                display_order: 1,
                item_order: 1,
                secured_value: o_total.MM_SECURED,
                not_secured_value: o_total.MM_NOT_SECURED,
                plan_value: o_total.MM_FORECAST,
                plan_ratio: o_total.MM_FORECAST - (curr_target_br_mm_amt / 100),
                yoy: o_total.MM_FORECAST - o_total.MM_LAST_FORECAST
            }
            
            // let o_total_cost = {
            //     type: "BR(Cost)",
            //     org_id: 'total',
            //     org_name:'합계',
            //     display_order: 1,
            //     item_order: 2,
            //     secured_value: o_total.COST_SECURED,
            //     not_secured_value: o_total.COST_NOT_SECURED,
            //     plan_value: o_total.COST_FORECAST,
            //     plan_ratio: o_total.COST_FORECAST - (curr_target_br_cost_amt / 100),
            //     yoy: o_total.COST_FORECAST - o_total.COST_LAST_FORECAST
            // }

            // display_order, item_order 기준으로 오름차순 정렬
            let a_sort_field = [
                { field: "display_order", order: "asc" },
                { field: "item_order", order: "asc" },
            ];
            result_data = sort_array(result_data, a_sort_field)

            let oResult = []
            
            // 조직정보가 본부레벨이 아닐 경우 합계 데이터 추가
            if(org_level !== 'hdqt'){
                oResult.push(o_total_mm);
                // oResult.push(o_total_cost);
            }

            oResult.push(...result_data)

            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}