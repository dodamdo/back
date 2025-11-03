const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_sale_margin = require('../../function/get_sale_margin');

module.exports = (srv) => {
    srv.on('get_forecast_pl_sale_margin_org_detail', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            const oResult = [];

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

            // function 입력 파라미터
            const { year, month, org_id, org_tp, display_type } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'lv3_ccorg_cd', 'org_name'])
                .where({'org_id': org_id, 'org_tag': req.data?.tag});

            if (!orgInfo) return '조직 조회 실패';

            let org_level = orgInfo.org_level;
            let org_col_nm = org_level + '_id';
            let org_ccorg_cd = orgInfo.org_ccorg_cd;

            /**
             * 부문, 본부 레벨 조회일 경우, 본부별로 조회, 그 외 부문별로 조회
             */
            let org_column = ['div','hdqt'].includes(org_level) ? ['hdqt_ccorg_cd as ccorg_cd', 'hdqt_name as name', 'org_order', 'org_id','lv3_ccorg_cd','lv3_id','lv3_name'] : ['div_ccorg_cd as ccorg_cd', 'div_name as name', 'org_order', 'org_id','lv3_ccorg_cd','lv3_id','lv3_name'];
            let org_where = ['div','hdqt'].includes(org_level) ? { 'hdqt_id': { '!=': null }, and: { [org_col_nm]: org_id }, 'team_id': null, 'org_tag': req.data?.tag } : { 'div_id': { '!=': null }, and: { [org_col_nm]: org_id }, 'hdqt_id': null, 'team_id': null, 'org_tag': req.data?.tag };
            
            // 1,2,3레벨이고 입력파라미터의 org_tp의 값이 있을 경우 조직 조회 조건에 org_tp추가
            if(!!org_tp && org_level.includes('lv')){
                org_where = {...org_where, 'org_tp': org_tp}
            }

            // org_tp에 따른 조회 view 변경
            let s_type = 'forecast_org_delivery_detail'
            if(org_tp === 'account'){
                s_type = 'forecast_org_account_detail'
            }

            // DB 쿼리 실행 (병렬)
            const [query, org_data, target_query] = await Promise.all([
                get_sale_margin(req,orgInfo,s_type),
                SELECT.from(org_full_level).columns(org_column).where(org_where),
                get_org_target(req,year,['A01','A03'],'org') // function에 있는 핸들러를 통해서 필요한 목표값 불러옴 [ex) A01 = '매출']
            ]);
            
            // display_typr이 chart가 아니고 pl 데이터가 없을경우 빈배열 return 
            if(display_type !== 'chart' && !query.length){
                return []
            }

            let o_total = {sale:{},margin:{},margin_rate:{}}
            let o_etc = {};
            let o_sc = {};
            let o_result = {};

            // 조직정보의 목표값, 전년도 매출, 마진 추정값 계산
            let o_total_target = target_query.find(target => target.org_ccorg_cd === org_ccorg_cd)

            // 조직정보의 레벨과 org_tp파라미터에 따른 합계 설정
            let s_total = ['lv1','lv2'].includes(org_level) ? org_tp === 'account' ? 'Biz 합계' : 'Service 합계' : '합계';

            /**
             * 총합데이터
             */
            o_total['sale'] = { "display_order": 0, "item_order": 1, "type": "매출", "org_name": s_total, "org_id": 'total' }
            o_total['margin'] = { "display_order": 0, "item_order": 2, "type": "마진", "org_name": s_total, "org_id": 'total' }
            o_total['margin_rate'] = { "display_order": 0, "item_order": 3, "type": "마진율", "org_name": s_total, "org_id": 'total' }
            
            // month 파라미터가 있는 경우 실적 및 확보 추정 계산
            if (month) {
                o_total[`sale`]['secured_actual_value'] = query[0].total?.CURR_SECURED_SALE_AMT ?? 0
                o_total[`margin`]['secured_actual_value'] = query[0].total?.CURR_SECURED_MARGIN_AMT ?? 0
                o_total[`margin_rate`]['secured_actual_value'] = query[0].total?.CURR_SECURED_MARGIN_RATE ?? 0
                o_total[`sale`]['secured_forecast_value'] = query[0].total?.CURR_SECURED_FORECAST_SALE_AMT ?? 0
                o_total[`margin`]['secured_forecast_value'] = query[0].total?.CURR_SECURED_FORECAST_MARGIN_AMT ?? 0
                o_total[`margin_rate`]['secured_forecast_value'] = query[0].total?.CURR_SECURED_FORECAST_MARGIN_RATE ?? 0
            }
            
            // 매출
            o_total[`sale`]['secured_value'] = query[0].total?.CURR_SECURED_SALE_TOTAL_AMT ?? 0
            o_total[`sale`]['not_secured_value'] = query[0].total?.CURR_NOT_SECURED_SALE_AMT ?? 0
            o_total[`sale`]['forecast_value'] = query[0].total?.CURR_FORECAST_SALE_AMT ?? 0
            o_total[`sale`]['plan_ratio'] = o_total[`sale`]['forecast_value'] - ((o_total_target?.A01??0) * 100000000)
            o_total[`sale`]['yoy'] = (query[0].total?.SALE_YOY ?? 0)
            
            // 마진
            o_total[`margin`]['secured_value'] = query[0].total?.CURR_SECURED_MARGIN_TOTAL_AMT ?? 0
            o_total[`margin`]['not_secured_value'] = query[0].total?.CURR_NOT_SECURED_MARGIN_AMT ?? 0
            o_total[`margin`]['forecast_value'] = query[0].total?.CURR_FORECAST_MARGIN_AMT ?? 0
            o_total[`margin`]['plan_ratio'] = o_total[`margin`]['forecast_value'] - ((o_total_target?.A03??0) * 100000000)
            o_total[`margin`]['yoy'] = (query[0].total?.MARGIN_YOY ?? 0)
            
            // 마진율
            o_total[`margin_rate`]['secured_value'] = query[0].total?.CURR_SECURED_TOTAL_MARGIN_RATE ?? 0
            o_total[`margin_rate`]['not_secured_value'] = query[0].total?.CURR_NOT_SECURED_MARGIN_RATE ?? 0
            o_total[`margin_rate`]['forecast_value'] = query[0].total?.CURR_FORECAST_MARGIN_RATE ?? 0
            o_total[`margin_rate`]['plan_ratio'] = o_total[`margin_rate`]['forecast_value'] - ((o_total_target?.A01??0) === 0 ? 0 : (o_total_target?.A03??0)/(o_total_target.A01))
            o_total[`margin_rate`]['yoy'] = (query[0].total?.MARGIN_RATE_YOY ?? 0)
            
            /**
             * 자회사 데이터
             */
            o_sc['sale'] = { "display_order": query[0].pl.length, "item_order": 1, "type": "매출", "org_name": '자회사', "org_id": 'sc' }
            o_sc['margin'] = { "display_order": query[0].pl.length, "item_order": 2, "type": "마진", "org_name": '자회사', "org_id": 'sc' }

            const sc_data = query[0].pl.find( data => data.ccorg_cd === 'sc')

            // month 파라미터가 있는 경우 실적 및 확보 추정 계산
            if (month) {
                o_sc[`sale`]['secured_actual_value'] = sc_data?.CURR_SECURED_SALE_AMT ?? 0
                o_sc[`margin`]['secured_actual_value'] = sc_data?.CURR_SECURED_MARGIN_AMT ?? 0
                o_sc[`sale`]['secured_forecast_value'] = sc_data?.CURR_SECURED_FORECAST_SALE_AMT ?? 0
                o_sc[`margin`]['secured_forecast_value'] = sc_data?.CURR_SECURED_FORECAST_MARGIN_AMT ?? 0
            }

            // 매출
            o_sc[`sale`]['secured_value'] = sc_data?.CURR_SECURED_SALE_TOTAL_AMT ?? 0
            o_sc[`sale`]['not_secured_value'] = sc_data?.CURR_NOT_SECURED_SALE_AMT ?? 0
            o_sc[`sale`]['forecast_value'] = sc_data?.CURR_FORECAST_SALE_AMT ?? 0
            o_sc[`sale`]['plan_ratio'] = 0
            o_sc[`sale`]['yoy'] = (sc_data?.SALE_YOY ?? 0)
            
            // 마진
            o_sc[`margin`]['secured_value'] = sc_data?.CURR_SECURED_MARGIN_TOTAL_AMT ?? 0
            o_sc[`margin`]['not_secured_value'] = sc_data?.CURR_NOT_SECURED_MARGIN_AMT ?? 0
            o_sc[`margin`]['forecast_value'] = sc_data?.CURR_FORECAST_MARGIN_AMT ?? 0
            o_sc[`margin`]['plan_ratio'] = 0
            o_sc[`margin`]['yoy'] = (sc_data?.MARGIN_YOY ?? 0)

            /**
             * 기타데이터
             */
            o_etc['sale'] = { "display_order": query[0].pl.length+1, "item_order": 1, "type": "매출", "org_name": '기타', "org_id": 'etc' }
            o_etc['margin'] = { "display_order": query[0].pl.length+1, "item_order": 2, "type": "마진", "org_name": '기타', "org_id": 'etc' }
            
            const etc_data = query[0].pl.find( data => !data.ccorg_cd)

            // month 파라미터가 있는 경우 실적 및 확보 추정 계산
            if (month) {
                o_etc[`sale`]['secured_actual_value'] = etc_data?.CURR_SECURED_SALE_AMT ?? 0
                o_etc[`margin`]['secured_actual_value'] = etc_data?.CURR_SECURED_MARGIN_AMT ?? 0
                o_etc[`sale`]['secured_forecast_value'] = etc_data?.CURR_SECURED_FORECAST_SALE_AMT ?? 0
                o_etc[`margin`]['secured_forecast_value'] = etc_data?.CURR_SECURED_FORECAST_MARGIN_AMT ?? 0
            }

            // 매출
            o_etc[`sale`]['secured_value'] = etc_data?.CURR_SECURED_SALE_TOTAL_AMT ?? 0
            o_etc[`sale`]['not_secured_value'] = etc_data?.CURR_NOT_SECURED_SALE_AMT ?? 0
            o_etc[`sale`]['forecast_value'] = etc_data?.CURR_FORECAST_SALE_AMT ?? 0
            o_etc[`sale`]['plan_ratio'] = 0
            o_etc[`sale`]['yoy'] = (etc_data?.SALE_YOY ?? 0)
            
            // 마진
            o_etc[`margin`]['secured_value'] = etc_data?.CURR_SECURED_MARGIN_TOTAL_AMT ?? 0
            o_etc[`margin`]['not_secured_value'] = etc_data?.CURR_NOT_SECURED_MARGIN_AMT ?? 0
            o_etc[`margin`]['forecast_value'] = etc_data?.CURR_FORECAST_MARGIN_AMT ?? 0
            o_etc[`margin`]['plan_ratio'] = 0
            o_etc[`margin`]['yoy'] = (etc_data?.MARGIN_YOY ?? 0)

            /**
            * 년도별로 분류한 데이터를 조직별로 정리
            */
            org_data.forEach(org => {
                if(['lv1','lv2'].includes(org_level) && org.lv3_ccorg_cd === '610000'){
                    let o_pl = query[0].pl.find(pl => pl.ccorg_cd === org.lv3_ccorg_cd);
                    let o_target = target_query.find(target => target.org_ccorg_cd === org.lv3_ccorg_cd)
                    if(o_pl){
                        if (!o_result[`${org.lv3_ccorg_cd}_sale`]) {
                            o_result[`${org.lv3_ccorg_cd}_sale`] = {
                                "display_order": org.org_order,
                                "item_order": 1,
                                "type": "매출",
                                "org_name": org.lv3_name,
                                "org_id": org.lv3_id
                            }
                            o_result[`${org.lv3_ccorg_cd}_margin`] = {
                                "display_order": org.org_order,
                                "item_order": 2,
                                "type": "마진",
                                "org_name": org.lv3_name,
                                "org_id": org.lv3_id
                            }
                            o_result[`${org.lv3_ccorg_cd}_margin_rate`] = {
                                "display_order": org.org_order,
                                "item_order": 3,
                                "type": "마진율",
                                "org_name": org.lv3_name,
                                "org_id": org.lv3_id
                            }
                        }
                        
                        // month 파라미터가 있는 경우 실적 및 확보 추정 계산
                        if (month) {
                            o_result[`${org.lv3_ccorg_cd}_sale`]['secured_actual_value'] = o_pl?.CURR_SECURED_SALE_AMT ?? 0
                            o_result[`${org.lv3_ccorg_cd}_margin`]['secured_actual_value'] = o_pl?.CURR_SECURED_MARGIN_AMT ?? 0
                            o_result[`${org.lv3_ccorg_cd}_margin_rate`]['secured_actual_value'] = o_pl?.CURR_SECURED_MARGIN_RATE ?? 0
                            o_result[`${org.lv3_ccorg_cd}_sale`]['secured_forecast_value'] = o_pl?.CURR_SECURED_FORECAST_SALE_AMT ?? 0
                            o_result[`${org.lv3_ccorg_cd}_margin`]['secured_forecast_value'] = o_pl?.CURR_SECURED_FORECAST_MARGIN_AMT ?? 0
                            o_result[`${org.lv3_ccorg_cd}_margin_rate`]['secured_forecast_value'] = o_pl?.CURR_SECURED_FORECAST_MARGIN_RATE ?? 0
                        }
                        
                        // 매출
                        o_result[`${org.lv3_ccorg_cd}_sale`]['secured_value'] = o_pl?.CURR_SECURED_SALE_TOTAL_AMT ?? 0
                        o_result[`${org.lv3_ccorg_cd}_sale`]['not_secured_value'] = o_pl?.CURR_NOT_SECURED_SALE_AMT ?? 0
                        o_result[`${org.lv3_ccorg_cd}_sale`]['forecast_value'] = o_pl?.CURR_FORECAST_SALE_AMT ?? 0
                        o_result[`${org.lv3_ccorg_cd}_sale`]['plan_ratio'] = o_result[`${org.lv3_ccorg_cd}_sale`]['forecast_value'] - ((o_target?.A01??0) * 100000000)
                        o_result[`${org.lv3_ccorg_cd}_sale`]['yoy'] = (o_pl?.SALE_YOY ?? 0)
                        
                        // 마진
                        o_result[`${org.lv3_ccorg_cd}_margin`]['secured_value'] = o_pl?.CURR_SECURED_MARGIN_TOTAL_AMT ?? 0
                        o_result[`${org.lv3_ccorg_cd}_margin`]['not_secured_value'] = o_pl?.CURR_NOT_SECURED_MARGIN_AMT ?? 0
                        o_result[`${org.lv3_ccorg_cd}_margin`]['forecast_value'] = o_pl?.CURR_FORECAST_MARGIN_AMT ?? 0
                        o_result[`${org.lv3_ccorg_cd}_margin`]['plan_ratio'] = o_result[`${org.lv3_ccorg_cd}_margin`]['forecast_value'] - ((o_target?.A03??0) * 100000000)
                        o_result[`${org.lv3_ccorg_cd}_margin`]['yoy'] = (o_pl?.MARGIN_YOY ?? 0)
                        
                        // 마진율
                        o_result[`${org.lv3_ccorg_cd}_margin_rate`]['secured_value'] = o_pl?.CURR_SECURED_TOTAL_MARGIN_RATE ?? 0
                        o_result[`${org.lv3_ccorg_cd}_margin_rate`]['not_secured_value'] = o_pl?.CURR_NOT_SECURED_MARGIN_RATE ?? 0
                        o_result[`${org.lv3_ccorg_cd}_margin_rate`]['forecast_value'] = o_pl?.CURR_FORECAST_MARGIN_RATE ?? 0
                        o_result[`${org.lv3_ccorg_cd}_margin_rate`]['plan_ratio'] = o_result[`${org.lv3_ccorg_cd}_margin_rate`]['forecast_value'] - ((o_target?.A01??0) === 0 ? 0 : (o_target?.A03??0)/(o_target.A01))
                        o_result[`${org.lv3_ccorg_cd}_margin_rate`]['yoy'] = (o_pl?.MARGIN_RATE_YOY ?? 0)
                    }
                }else{
                    let o_pl = query[0].pl.find(pl => pl.ccorg_cd === org.ccorg_cd);
                    let o_target = target_query.find(target => target.org_ccorg_cd === org.ccorg_cd)
                    if(o_pl){
                        if (!o_result[`${org.ccorg_cd}_sale`]) {
                            o_result[`${org.ccorg_cd}_sale`] = {
                                "display_order": org.org_order,
                                "item_order": 1,
                                "type": "매출",
                                "org_name": org.name,
                                "org_id": org.org_id
                            }
                            o_result[`${org.ccorg_cd}_margin`] = {
                                "display_order": org.org_order,
                                "item_order": 2,
                                "type": "마진",
                                "org_name": org.name,
                                "org_id": org.org_id
                            }
                            o_result[`${org.ccorg_cd}_margin_rate`] = {
                                "display_order": org.org_order,
                                "item_order": 3,
                                "type": "마진율",
                                "org_name": org.name,
                                "org_id": org.org_id
                            }
                        }
                        
                        // month 파라미터가 있는 경우 실적 및 확보 추정 계산
                        if (month) {
                            o_result[`${org.ccorg_cd}_sale`]['secured_actual_value'] = o_pl?.CURR_SECURED_SALE_AMT ?? 0
                            o_result[`${org.ccorg_cd}_margin`]['secured_actual_value'] = o_pl?.CURR_SECURED_MARGIN_AMT ?? 0
                            o_result[`${org.ccorg_cd}_margin_rate`]['secured_actual_value'] = o_pl?.CURR_SECURED_MARGIN_RATE ?? 0
                            o_result[`${org.ccorg_cd}_sale`]['secured_forecast_value'] = o_pl?.CURR_SECURED_FORECAST_SALE_AMT ?? 0
                            o_result[`${org.ccorg_cd}_margin`]['secured_forecast_value'] = o_pl?.CURR_SECURED_FORECAST_MARGIN_AMT ?? 0
                            o_result[`${org.ccorg_cd}_margin_rate`]['secured_forecast_value'] = o_pl?.CURR_SECURED_FORECAST_MARGIN_RATE ?? 0
                        }
                        
                        // 매출
                        o_result[`${org.ccorg_cd}_sale`]['secured_value'] = o_pl?.CURR_SECURED_SALE_TOTAL_AMT ?? 0
                        o_result[`${org.ccorg_cd}_sale`]['not_secured_value'] = o_pl?.CURR_NOT_SECURED_SALE_AMT ?? 0
                        o_result[`${org.ccorg_cd}_sale`]['forecast_value'] = o_pl?.CURR_FORECAST_SALE_AMT ?? 0
                        o_result[`${org.ccorg_cd}_sale`]['plan_ratio'] = o_result[`${org.ccorg_cd}_sale`]['forecast_value'] - ((o_target?.A01??0) * 100000000)
                        o_result[`${org.ccorg_cd}_sale`]['yoy'] = (o_pl?.SALE_YOY ?? 0)
                        
                        // 마진
                        o_result[`${org.ccorg_cd}_margin`]['secured_value'] = o_pl?.CURR_SECURED_MARGIN_TOTAL_AMT ?? 0
                        o_result[`${org.ccorg_cd}_margin`]['not_secured_value'] = o_pl?.CURR_NOT_SECURED_MARGIN_AMT ?? 0
                        o_result[`${org.ccorg_cd}_margin`]['forecast_value'] = o_pl?.CURR_FORECAST_MARGIN_AMT ?? 0
                        o_result[`${org.ccorg_cd}_margin`]['plan_ratio'] = o_result[`${org.ccorg_cd}_margin`]['forecast_value'] - ((o_target?.A03??0) * 100000000)
                        o_result[`${org.ccorg_cd}_margin`]['yoy'] = (o_pl?.MARGIN_YOY ?? 0)
                        
                        // 마진율
                        o_result[`${org.ccorg_cd}_margin_rate`]['secured_value'] = o_pl?.CURR_SECURED_TOTAL_MARGIN_RATE ?? 0
                        o_result[`${org.ccorg_cd}_margin_rate`]['not_secured_value'] = o_pl?.CURR_NOT_SECURED_MARGIN_RATE ?? 0
                        o_result[`${org.ccorg_cd}_margin_rate`]['forecast_value'] = o_pl?.CURR_FORECAST_MARGIN_RATE ?? 0
                        o_result[`${org.ccorg_cd}_margin_rate`]['plan_ratio'] = o_result[`${org.ccorg_cd}_margin_rate`]['forecast_value'] - ((o_target?.A01??0) === 0 ? 0 : (o_target?.A03??0)/(o_target.A01))
                        o_result[`${org.ccorg_cd}_margin_rate`]['yoy'] = (o_pl?.MARGIN_RATE_YOY ?? 0)
                    }
                }
            })
            
            // 객체를 배열로 변경
            let a_result = Object.values(o_result);
            let a_total = Object.values(o_total);
            let a_etc = Object.values(o_etc);
            let a_sc = Object.values(o_sc);

            /**
            * display_order, item_order기준 오름차순으로 정렬
            */
            let aSortFields = [
                { field: "display_order", order: "asc" },
                { field: "item_order", order: "asc" },
            ];
            a_result = sort_array(a_result, aSortFields)

            /**
            * 본부 레벨이 아닐 경우만 합계 데이터 push
            */
            if (org_col_nm !== 'hdqt_id') {
                oResult.push(...a_total)
            }
            
            oResult.push(...a_result)

            if(['lv1','lv2'].includes(org_level)){
                oResult.push(...a_sc)
            }

            if (!!etc_data) {
                oResult.push(...a_etc)
            }

            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
};