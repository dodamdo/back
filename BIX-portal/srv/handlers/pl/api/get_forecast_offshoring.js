const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_offshoring = require('../../function/get_offshoring');

module.exports = (srv) => {
    srv.on('get_forecast_offshoring', async (req) => {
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
             * common.org_full_level_view [조직정보]
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id, org_tp } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_ccorg_cd', "org_name", 'org_level', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) {return '조직 조회 실패';}

            //조직 정보
            const org_level = orgInfo.org_level;
            const org_col_nm = org_level + '_id';
            const s_lv = org_level.includes('lv') ? 'div' : 'hdqt'
            
            let org_column = `${s_lv}_id as org_id, ${s_lv}_ccorg_cd as org_ccorg_cd, ${s_lv}_name as org_name, max(org_order) as org_order, lv3_id, lv3_ccorg_cd, lv3_name`
            let org_where = `${s_lv}_id is not null and ${org_col_nm} = '${org_id}' and org_tag = '${req.data?.tag}'` + (!!org_tp ? ` and org_tp = '${org_tp}'` : ``)
            let org_groupBy = `${s_lv}_id, ${s_lv}_ccorg_cd, ${s_lv}_name, lv3_id, lv3_ccorg_cd, lv3_name`
            const org_sql = `select ${org_column} from common_org_full_level_view where ${org_where} group by ${org_groupBy}`
            
            // DB 쿼리 실행 (병렬)
            const [query, org_query, target_query] = await Promise.all([
                get_offshoring(req, orgInfo, 'forecast_detail'),
                db.run(org_sql),
                get_org_target(req, year, ['B01', 'B07'], 'org')
            ]);

            // 데이터가 없을 때 빈 배열 반환
            if((query?.length ?? 0) === 0 ){
                return [];
            }
            
            let total_data = [query[0]['total']]
            let offshoring_data = query[0]['offshoring']
            let org_data = org_query

            if(total_data.length>0){
                total_data = total_data.map(obj => {
                    return Object.fromEntries(
                        Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
                    )
                })
            }
            if(offshoring_data.length>0){
                offshoring_data = offshoring_data.map(obj => {
                    return Object.fromEntries(
                        Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
                    )
                })
            }
            if(org_data.length>0){
                org_data = org_data.map(obj => {
                    return Object.fromEntries(
                        Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
                    )
                })
            }

            // 기타값이 있을 경우 org_list에 기타 조직 추가.
            if(query[0].offshoring.find(data=>!data.ccorg_cd)){
                const etc_org = {
                    org_id: null,
                    org_name: '기타',
                    org_ccorg_cd: null,
                    org_order: '999999999999999999'
                };
                org_data.push(etc_org);
            }
            
            let total_target = target_query.find(target => target.org_id === org_id)
            
            let a_total = [
                {
                    display_order: 0,
                    item_order:0,
                    id: 'total',
                    name: '합계',
                    type: 'OI효과',
                    forecast_value: (total_data[0]?.curr_secured_oi_total_amt ?? 0) + (total_data[0]?.curr_not_secured_oi_amt ?? 0),
                    secured_actual_value : total_data[0]?.curr_secured_oi_amt ?? 0,
                    secured_forecast_value : total_data[0]?.curr_secured_forecast_oi_amt ?? 0,
                    not_secured_value : total_data[0]?.curr_not_secured_oi_amt ?? 0,
                    plan_ratio: ((total_data[0]?.curr_secured_oi_total_amt ?? 0) + (total_data[0]?.curr_not_secured_oi_amt ?? 0)) - (total_target?.B01 ?? 0) * 100000000,
                    yoy: ((total_data[0]?.curr_secured_oi_total_amt ?? 0) + (total_data[0]?.curr_not_secured_oi_amt ?? 0)) - ((total_data[0]?.last_secured_oi_total_amt ?? 0) + (total_data[0]?.last_not_secured_oi_amt ?? 0))
                },
                {
                    display_order: 0,
                    item_order:1,
                    id: 'total',
                    name: '합계',
                    type: 'MM',
                    forecast_value: (total_data[0]?.curr_secured_mm_total_amt ?? 0) + (total_data[0]?.curr_not_secured_mm_amt ?? 0),
                    secured_actual_value : total_data[0]?.curr_secured_mm_amt ?? 0,
                    secured_forecast_value : total_data[0]?.curr_secured_forecast_mm_amt ?? 0,
                    not_secured_value : total_data[0]?.curr_not_secured_mm_amt ?? 0,
                    plan_ratio: ((total_data[0]?.curr_secured_mm_total_amt ?? 0) + (total_data[0]?.curr_not_secured_mm_amt ?? 0)) - (total_target?.B07 ?? 0),
                    yoy: ((total_data[0]?.curr_secured_mm_total_amt ?? 0) + (total_data[0]?.curr_not_secured_mm_amt ?? 0)) - ((total_data[0]?.last_secured_mm_total_amt ?? 0) + (total_data[0]?.last_not_secured_mm_amt ?? 0))
                }
            ]
            let o_result = {}

            org_data.forEach(org => {
                if(['lv1','lv2'].includes(org_level) && org.lv3_ccorg_cd === '610000'){
                    if(!o_result[`${org.lv3_ccorg_cd}`]){
                        let o_lv3_data = offshoring_data.find(data => data.ccorg_cd === org.lv3_ccorg_cd)
                        let o_lv3_target = target_query.find(target => target.org_id === org.lv3_id)
                        o_result[`${org.lv3_ccorg_cd}_oi`] = {
                            display_order: org.org_order,
                            item_order: 0,
                            id: org.lv3_id,
                            name: org.lv3_name,
                            type: 'OI효과',
                            forecast_value: (o_lv3_data?.curr_secured_oi_total_amt ?? 0) + (o_lv3_data?.curr_not_secured_oi_amt ?? 0),
                            secured_actual_value : o_lv3_data?.curr_secured_oi_amt ?? 0,
                            secured_forecast_value : o_lv3_data?.curr_secured_forecast_oi_amt ?? 0,
                            not_secured_value : o_lv3_data?.curr_not_secured_oi_amt ?? 0,
                            plan_ratio: ((o_lv3_data?.curr_secured_oi_total_amt ?? 0) + (o_lv3_data?.curr_not_secured_oi_amt ?? 0)) - (o_lv3_target?.B01 ?? 0) * 100000000,
                            yoy: ((o_lv3_data?.curr_secured_oi_total_amt ?? 0) + (o_lv3_data?.curr_not_secured_oi_amt ?? 0)) - ((o_lv3_data?.last_secured_oi_amt ?? 0) + (o_lv3_data?.last_secured_forecast_oi_amt ?? 0))
                        }
                        o_result[`${org.lv3_ccorg_cd}_mm`] = {
                            display_order: org.org_order,
                            item_order: 1,
                            id: org.lv3_id,
                            name: org.lv3_name,
                            type: 'MM',
                            forecast_value: (o_lv3_data?.curr_secured_mm_total_amt ?? 0) + (o_lv3_data?.curr_not_secured_mm_amt ?? 0),
                            secured_actual_value : o_lv3_data?.curr_secured_mm_amt ?? 0,
                            secured_forecast_value : o_lv3_data?.curr_secured_forecast_mm_amt ?? 0,
                            not_secured_value : o_lv3_data?.curr_not_secured_mm_amt ?? 0,
                            plan_ratio: ((o_lv3_data?.curr_secured_mm_total_amt ?? 0) + (o_lv3_data?.curr_not_secured_mm_amt ?? 0)) - (o_lv3_target?.B07 ?? 0),
                            yoy: ((o_lv3_data?.curr_secured_mm_total_amt ?? 0) + (o_lv3_data?.curr_not_secured_mm_amt ?? 0)) - ((o_lv3_data?.curr_secured_mm_total_amt ?? 0) + (o_lv3_data?.curr_not_secured_mm_amt ?? 0))
                        }
                    }
                }else{
                    if(!o_result[`${org.org_ccorg_cd}`]){
                        let o_data = offshoring_data.find(data => data.ccorg_cd === org.org_ccorg_cd)
                        let o_target = target_query.find(target => target.org_id === org.org_id)
                        o_result[`${org.org_ccorg_cd}_oi`] = {
                            display_order: org.org_order,
                            item_order: 0,
                            id: org.org_id,
                            name: org.org_name,
                            type: 'OI효과',
                            forecast_value: (o_data?.curr_secured_oi_total_amt ?? 0) + (o_data?.curr_not_secured_oi_amt ?? 0),
                            secured_actual_value : o_data?.curr_secured_oi_amt ?? 0,
                            secured_forecast_value : o_data?.curr_secured_forecast_oi_amt ?? 0,
                            not_secured_value : o_data?.curr_not_secured_oi_amt ?? 0,
                            plan_ratio: ((o_data?.curr_secured_oi_total_amt ?? 0) + (o_data?.curr_not_secured_oi_amt ?? 0)) - (o_target?.B01 ?? 0) * 100000000,
                            yoy: ((o_data?.curr_secured_oi_total_amt ?? 0) + (o_data?.curr_not_secured_oi_amt ?? 0)) - ((o_data?.last_secured_oi_total_amt ?? 0) + (o_data?.last_not_secured_oi_amt ?? 0))
                        }
                        o_result[`${org.org_ccorg_cd}_mm`] = {
                            display_order: org.org_order,
                            item_order: 1,
                            id: org.org_id,
                            name: org.org_name,
                            type: 'MM',
                            forecast_value: (o_data?.curr_secured_mm_total_amt ?? 0) + (o_data?.curr_not_secured_mm_amt ?? 0),
                            secured_actual_value : o_data?.curr_secured_mm_amt ?? 0,
                            secured_forecast_value : o_data?.curr_secured_forecast_mm_amt ?? 0,
                            not_secured_value : o_data?.curr_not_secured_mm_amt ?? 0,
                            plan_ratio: ((o_data?.curr_secured_mm_total_amt ?? 0) + (o_data?.curr_not_secured_mm_amt ?? 0)) - (o_target?.B07 ?? 0),
                            yoy: ((o_data?.curr_secured_mm_total_amt ?? 0) + (o_data?.curr_not_secured_mm_amt ?? 0)) - ((o_data?.last_secured_mm_total_amt ?? 0) + (o_data?.last_not_secured_mm_amt ?? 0))
                        }
                    }
                }
            })

            const a_result = Object.values(o_result)

            // 반환을 위한 데이터 구성
            if(org_level !== 'hdqt'){
                aRes.push(...a_total);
            }
            aRes.push(...a_result);

            //데이터 정렬
            const a_sort_field = [
                { field: "display_order", order: "asc" },
                { field: "item_order", order: "asc" }
            ];
            aRes = sort_array(aRes, a_sort_field);
            
            return aRes;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}         