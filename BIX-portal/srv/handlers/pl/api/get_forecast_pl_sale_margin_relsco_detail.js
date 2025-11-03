const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_sale_margin = require('../../function/get_sale_margin');

module.exports = (srv) => {
    srv.on('get_forecast_pl_sale_margin_relsco_detail', async (req) => {
        try {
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
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name', 'lv3_ccorg_cd', 'org_tp'])
                .where({'org_id': org_id, 'org_tag': req.data?.tag});

            if (!orgInfo) return '조직 조회 실패';
            let org_level = orgInfo.org_level

            /**
             * 조직정보에따른 조직 정보 조회 컬럼
             * 조회 조직이 부문, 본부일 경우 본부 조직만, 그 외는 부문 조직만
             */ 
            let org_column = ['div','hdqt'].includes(org_level) ? ['hdqt_ccorg_cd as ccorg_cd', 'hdqt_name as name', 'org_order', 'org_id', 'lv3_ccorg_cd', 'lv3_id', 'lv3_name', 'org_tp'] : ['div_ccorg_cd as ccorg_cd', 'div_name as name', 'org_order', 'org_id', 'lv3_ccorg_cd', 'lv3_id', 'lv3_name', 'org_tp'];
            let org_where = ['div','hdqt'].includes(org_level) ? { 'hdqt_id': { '!=': null }, and: { [`${org_level}_id`]: org_id }, 'team_id': null, 'org_tag': req.data?.tag } : { 'div_id': { '!=': null }, and: { [`${org_level}_id`]: org_id }, 'hdqt_id': null, 'team_id': null, 'org_tag': req.data?.tag };
            
            //조직정보의 org_tp가 1,2레벨일 경우 org_tp 조건 추가
            if (['lv1', 'lv2'].includes(org_level)){
                org_where = {...org_where, org_tp:{in:['delivery','account']}}
            }

            // DB 쿼리 실행 (병렬)
            const [query, org_data] = await Promise.all([
                get_sale_margin(req,orgInfo,'forecast_relsco'),
                SELECT.from(org_full_level).columns(org_column).where(org_where)
            ]);
            
            // 데이터가 없을 때 빈 배열 반환
            if (!query.length) {
                return [];
            }

            /**
             * 데이터를 합계, 조직 타입별 분류
             */
            let o_total = {}
            let o_result = {account:{},delivery:{}}
            let a_total_data = query[0].total,
                a_biz_data = query[0].biz,
                a_service_data = query[0].service;

            /**
             * 검색한 조직이 1,2레벨이 아닐 경우 org_name을 합계
             * 1,2레벨일 경우 해당 org_tp의 Biz 소계, Service 소계
             */
            o_result['account']['t_sale'] = { "display_order": 0, "item_order": 1, "type1": "대내", "type2": "매출", "org_name": ['lv1', 'lv2'].includes(org_level)?'Biz 소계':'합계', "org_id": 'biz_total' }
            o_result['account']['f_sale'] = { "display_order": 0, "item_order": 2, "type1": "대외", "type2": "매출", "org_name": ['lv1', 'lv2'].includes(org_level)?'Biz 소계':'합계', "org_id": 'biz_total' }
            o_result['delivery']['t_sale'] = { "display_order": 0, "item_order": 1, "type1": "대내", "type2": "매출", "org_name": ['lv1', 'lv2'].includes(org_level)?'Service 소계':'합계', "org_id": 'service_total' }
            o_result['delivery']['f_sale'] = { "display_order": 0, "item_order": 2, "type1": "대외", "type2": "매출", "org_name": ['lv1', 'lv2'].includes(org_level)?'Service 소계':'합계', "org_id": 'service_total' }
            
            // 1,2레벨일 경우 
            if (['lv1', 'lv2'].includes(org_level)){
                // 총합 대내/대외 데이터
                o_total['t_sale'] = { "display_order": 0, "item_order": 1, "type1": "대내", "type2": "매출", "org_name": '합계', "org_id": 'total' }
                o_total['f_sale'] = { "display_order": 0, "item_order": 2, "type1": "대외", "type2": "매출", "org_name": '합계', "org_id": 'total' }
                const t_total = a_total_data.find(data => data.ccorg_cd === 'total' && data.relsco_yn)
                const f_total = a_total_data.find(data => data.ccorg_cd === 'total' && !data.relsco_yn)
                o_total[`t_sale`]['secured_value'] = t_total?.CURR_SECURED_SALE_AMT ?? 0
                o_total[`t_sale`]['not_secured_value'] = t_total?.CURR_NOT_SECURED_SALE_AMT ?? 0
                o_total[`t_sale`]['forecast_value'] = t_total?.CURR_FORECAST_AMT ?? 0
                o_total[`t_sale`]['yoy'] = t_total?.YOY ?? 0

                o_total[`f_sale`]['secured_value'] = f_total?.CURR_SECURED_SALE_AMT ?? 0
                o_total[`f_sale`]['not_secured_value'] = f_total?.CURR_NOT_SECURED_SALE_AMT ?? 0
                o_total[`f_sale`]['forecast_value'] = f_total?.CURR_FORECAST_AMT ?? 0
                o_total[`f_sale`]['yoy'] = f_total?.YOY ?? 0
            }
            
            const t_biz_total = a_total_data.find(data => data.ccorg_cd === 'biz_total' && data.relsco_yn)
            const f_biz_total = a_total_data.find(data => data.ccorg_cd === 'biz_total' && !data.relsco_yn)
            const t_service_total = a_total_data.find(data => data.ccorg_cd === 'service_total' && data.relsco_yn)
            const f_service_total = a_total_data.find(data => data.ccorg_cd === 'service_total' && !data.relsco_yn)

            //org_tp가 delivery, account인 대내/대외 데이터의 합계
            o_result['account'][`t_sale`]['secured_value'] = t_biz_total?.CURR_SECURED_SALE_AMT ?? 0
            o_result['account'][`t_sale`]['not_secured_value'] = t_biz_total?.CURR_NOT_SECURED_SALE_AMT ?? 0
            o_result['account'][`t_sale`]['forecast_value'] = t_biz_total?.CURR_FORECAST_AMT ?? 0
            o_result['account'][`t_sale`]['yoy'] = t_biz_total?.YOY ?? 0
            
            o_result['account'][`f_sale`]['secured_value'] = f_biz_total?.CURR_SECURED_SALE_AMT ?? 0
            o_result['account'][`f_sale`]['not_secured_value'] = f_biz_total?.CURR_NOT_SECURED_SALE_AMT ?? 0
            o_result['account'][`f_sale`]['forecast_value'] = f_biz_total?.CURR_FORECAST_AMT ?? 0
            o_result['account'][`f_sale`]['yoy'] = f_biz_total?.YOY ?? 0

            o_result['delivery'][`t_sale`]['secured_value'] = t_service_total?.CURR_SECURED_SALE_AMT ?? 0
            o_result['delivery'][`t_sale`]['not_secured_value'] = t_service_total?.CURR_NOT_SECURED_SALE_AMT ?? 0
            o_result['delivery'][`t_sale`]['forecast_value'] = t_service_total?.CURR_FORECAST_AMT ?? 0
            o_result['delivery'][`t_sale`]['yoy'] = t_service_total?.YOY ?? 0

            o_result['delivery'][`f_sale`]['secured_value'] = f_service_total?.CURR_SECURED_SALE_AMT ?? 0
            o_result['delivery'][`f_sale`]['not_secured_value'] = f_service_total?.CURR_NOT_SECURED_SALE_AMT ?? 0
            o_result['delivery'][`f_sale`]['forecast_value'] = f_service_total?.CURR_FORECAST_AMT ?? 0
            o_result['delivery'][`f_sale`]['yoy'] = f_service_total?.YOY ?? 0

            /**
             * 년도별로 분류한 데이터를 조직별로 정리
             */
            org_data.forEach(org => {
                //조직의 org_tp가 account이거나, 검색한 조직이 CCO일 경우 account에 대한 데이터로 변경
                let s_org_tp = org.org_tp === 'account' || org.lv3_ccorg_cd === '237100'? 'account' : 'delivery'
                let a_base_data = s_org_tp==='delivery' ? a_service_data : a_biz_data

                // 3레벨이 Ackerton Partners인 데이터
                if (['lv1', 'lv2'].includes(org_level) && org.lv3_ccorg_cd === '610000') {  
                    let o_curr_lv3_t_pl = a_base_data.find(pl => (pl.ccorg_cd === '610000') && pl.relsco_yn);
                    let o_curr_lv3_f_pl = a_base_data.find(pl => (pl.ccorg_cd === '610000') && !pl.relsco_yn);
                    if (!o_result[`${s_org_tp}`][`${org.lv3_ccorg_cd}_t_sale`]) {
                        o_result[`${s_org_tp}`][`${org.lv3_ccorg_cd}_t_sale`] = {
                            "display_order": org.org_order,
                            "item_order": 1,
                            "type1": "대내",
                            "type2": "매출",
                            "org_name": org.lv3_name,
                            "org_id": org.lv3_id,
                            "secured_value": o_curr_lv3_t_pl?.CURR_SECURED_SALE_AMT ?? 0,
                            "not_secured_value": o_curr_lv3_t_pl?.CURR_NOT_SECURED_SALE_AMT ?? 0,
                            "forecast_value": o_curr_lv3_t_pl?.CURR_FORECAST_AMT ?? 0,
                            "yoy": o_curr_lv3_t_pl?.YOY ?? 0
                        }
                        o_result[`${s_org_tp}`][`${org.lv3_ccorg_cd}_f_sale`] = {
                            "display_order": org.org_order,
                            "item_order": 3,
                            "type1": "대외",
                            "type2": "매출",
                            "org_name": org.lv3_name,
                            "org_id": org.lv3_id,
                            "secured_value": o_curr_lv3_f_pl?.CURR_SECURED_SALE_AMT ?? 0,
                            "not_secured_value": o_curr_lv3_f_pl?.CURR_NOT_SECURED_SALE_AMT ?? 0,
                            "forecast_value": o_curr_lv3_f_pl?.CURR_FORECAST_AMT ?? 0,
                            "yoy": o_curr_lv3_f_pl?.YOY ?? 0
                        }
                    }
                } else {    
                    // Ackerton Partners가 아닌 데이터

                    // ERP Cost Center에 따른 대내/대외 데이터
                    let o_curr_t_pl = a_base_data.find(pl => (pl.ccorg_cd === org.ccorg_cd) && pl.relsco_yn);
                    let o_curr_f_pl = a_base_data.find(pl => (pl.ccorg_cd === org.ccorg_cd) && !pl.relsco_yn);

                    // s_org_tp에 따라서 o_result의 account, delivery에 데이터 추가
                    if (!o_result[`${s_org_tp}`][`${org.ccorg_cd}_t_sale`]) {
                        o_result[`${s_org_tp}`][`${org.ccorg_cd}_t_sale`] = {
                            "display_order": org.org_order,
                            "item_order": 1,
                            "type1": "대내",
                            "type2": "매출",
                            "org_name": org.name,
                            "org_id": org.org_id,
                            "secured_value": o_curr_t_pl?.CURR_SECURED_SALE_AMT ?? 0,
                            "not_secured_value": o_curr_t_pl?.CURR_NOT_SECURED_SALE_AMT ?? 0,
                            "forecast_value": o_curr_t_pl?.CURR_FORECAST_AMT ?? 0,
                            "yoy": o_curr_t_pl?.YOY ?? 0
                        }
                        o_result[`${s_org_tp}`][`${org.ccorg_cd}_f_sale`] = {
                            "display_order": org.org_order,
                            "item_order": 3,
                            "type1": "대외",
                            "type2": "매출",
                            "org_name": org.name,
                            "org_id": org.org_id,
                            "secured_value": o_curr_f_pl?.CURR_SECURED_SALE_AMT ?? 0,
                            "not_secured_value": o_curr_f_pl?.CURR_NOT_SECURED_SALE_AMT ?? 0,
                            "forecast_value": o_curr_f_pl?.CURR_FORECAST_AMT ?? 0,
                            "yoy": o_curr_f_pl?.YOY ?? 0
                        }
                    }
                }
            }) 
            
            //account, Service 조직 데이터 객체에서 배열로 
            let a_account_result = Object.values(o_result['account']);
            let a_delivery_result = Object.values(o_result['delivery']);
            let a_total = Object.values(o_total);

            /**
            * display_order, item_order기준 오름차순으로 정렬
            */
            let aSortFields = [
                { field: "display_order", order: "asc" },
                { field: "item_order", order: "asc" },
            ];
            
            //졍렬
            a_account_result = sort_array(a_account_result,aSortFields)
            a_delivery_result = sort_array(a_delivery_result,aSortFields)

            /**
             * 1,2레벨일 경우만 합계 데이터 추가
             */
            if (['lv1', 'lv2'].includes(org_level)) {
                if (a_account_result.length > 0 || a_delivery_result.length > 0) {
                    oResult.push(...a_total);
                }
            }
            
            /**
             * 1,2레벨에서는 delivery, Biz 조직 데이터
             * 3레벨 이하에서는 검색한 조직의 org_tp에 대한 데이터
             */
            if(['lv1', 'lv2'].includes(org_level) || ((orgInfo.org_tp === 'account' || orgInfo.lv3_ccorg_cd === '237100') && a_account_result.length > 0)){
                if(org_level.includes("hdqt")){
                    a_account_result=a_account_result.filter(data => data.org_id !== 'biz_total')
                }
                oResult.push(...a_account_result);
            }
            if(['lv1', 'lv2'].includes(org_level) || (orgInfo.org_tp === 'delivery' && a_delivery_result.length > 0)){
                if(org_level.includes("hdqt")){
                    a_delivery_result=a_delivery_result.filter(data => data.org_id !== 'service_total')
                }
                oResult.push(...a_delivery_result);
            }

            return oResult;
        } catch (error) {
            console.error(error);
            return { code: error.code, message: error.message, isError: true }
        }
    });
};