const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_sub_company = require('../../function/get_sub_company');

module.exports = (srv) => {
    srv.on('get_forecast_sale_sub_company_pl', async (req) => {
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

            // function 입력 파라미터
            const { year, month, org_id, type, version_month } = req.data;

            // type 파라미터에 따라 function에 전달할 type 설정
            const s_type = type === 'preAdj' ? 'detail_preadj' : 'detail_adj'

            // DB 쿼리 실행 (병렬)
            const [target_data,sc_data] = await Promise.all([
                get_org_target(req,year,['A01','A02','A03'],'sub'),
                get_sub_company(req, s_type)
            ]);
            let o_total_data = {}
            let total_sale_target = 0
            let total_margin_target = 0
            
            // 자회사별 데이터 추가
            sc_data[0].forEach(sc => {
                if(sc.CCORG_CD === 'total'){
                    o_total_data = sc
                }
                if(sc.CCORG_CD !== 'total' && !!sc.CCORG_CD && !!sc.ORG_NAME){
                    // 자회사에 해당하는 목표값
                    let o_target = target_data.find(target => target.ccorg_cd === sc.CCORG_CD || (sc.ORG_NAME === 'ATS' && target.ccorg_cd === 'ATS'));

                    let target_sale = ((o_target?.A01 ?? 0)*100000000)
                    let target_margin = ((o_target?.A03 ?? 0)*100000000)

                    total_sale_target += target_sale
                    total_margin_target += target_margin

                    let o_sale = {
                        org_order: sc.ORG_ORDER,
                        item_order: 1,
                        org_ccorg_cd: sc.CCORG_CD,
                        org_name: sc.ORG_NAME,
                        type: '매출',
                        target: target_sale,
                        secured_value: sc?.CURR_SECURED_TOTAL_SALE ?? 0,
                        not_secured_value: 0,
                        forecast_value: sc?.CURR_SECURED_TOTAL_SALE ?? 0,
                        plan_ratio: (sc?.CURR_SECURED_TOTAL_SALE ?? 0) - target_sale,
                        yoy: (sc?.CURR_SECURED_TOTAL_SALE ?? 0) - (sc?.LAST_SALE_TARGET ?? 0)
                    }
                    let o_margin = {
                        org_order: sc.ORG_ORDER,
                        item_order: 1,
                        org_ccorg_cd: sc.CCORG_CD,
                        org_name: sc.ORG_NAME,
                        type: '마진',
                        target: target_margin,
                        secured_value: sc?.CURR_SECURED_TOTAL_MARGIN ?? 0,
                        not_secured_value: 0,
                        forecast_value: sc?.CURR_SECURED_TOTAL_MARGIN ?? 0,
                        plan_ratio: (sc?.CURR_SECURED_TOTAL_MARGIN ?? 0) - target_margin,
                        yoy: (sc?.CURR_SECURED_TOTAL_MARGIN ?? 0) - (sc?.LAST_MARGIN_TARGET ?? 0)
                    }
                    let o_margin_rate = {
                        org_order: sc.ORG_ORDER,
                        item_order: 1,
                        org_ccorg_cd: sc.CCORG_CD,
                        org_name: sc.ORG_NAME,
                        type: '마진율',
                        target: (!target_sale ? 0 : (target_margin) / (target_sale)),
                        secured_value: sc?.CURR_SECURED_TOTAL_MARGIN_RATE ?? 0,
                        not_secured_value: 0,
                        forecast_value: sc?.CURR_SECURED_TOTAL_MARGIN_RATE ?? 0,
                        plan_ratio: (sc?.CURR_SECURED_TOTAL_MARGIN_RATE ?? 0) - (!target_sale ? 0 : (target_margin) / (target_sale)),
                        yoy: (sc?.CURR_SECURED_TOTAL_MARGIN_RATE ?? 0) - (sc?.LAST_MARGIN_RATE_TARGET ?? 0)
                    }
                    oResult.push(o_sale,o_margin,o_margin_rate)
                }
            })
            if(!!o_total_data){
                let o_total_sale = {
                    org_order: o_total_data.ORG_ORDER,
                    item_order: 1,
                    org_ccorg_cd: o_total_data.CCORG_CD,
                    org_name: o_total_data.ORG_NAME,
                    type: '매출',
                    target: total_sale_target,
                    secured_value: o_total_data?.CURR_SECURED_TOTAL_SALE ?? 0,
                    not_secured_value: 0,
                    forecast_value: o_total_data?.CURR_SECURED_TOTAL_SALE ?? 0,
                    plan_ratio: (o_total_data?.CURR_SECURED_TOTAL_SALE ?? 0) - total_sale_target,
                    yoy: (o_total_data?.CURR_SECURED_TOTAL_SALE ?? 0) - (o_total_data?.LAST_SALE_TARGET ?? 0)
                }
                let o_total_margin = {
                    org_order: o_total_data.ORG_ORDER,
                    item_order: 1,
                    org_ccorg_cd: o_total_data.CCORG_CD,
                    org_name: o_total_data.ORG_NAME,
                    type: '마진',
                    target: total_margin_target,
                    secured_value: o_total_data?.CURR_SECURED_TOTAL_MARGIN ?? 0,
                    not_secured_value: 0,
                    forecast_value: o_total_data?.CURR_SECURED_TOTAL_MARGIN ?? 0,
                    plan_ratio: (o_total_data?.CURR_SECURED_TOTAL_MARGIN ?? 0) - total_margin_target,
                    yoy: (o_total_data?.CURR_SECURED_TOTAL_MARGIN ?? 0) - (o_total_data?.LAST_MARGIN_TARGET ?? 0)
                }
                let o_total_margin_rate = {
                    org_order: o_total_data.ORG_ORDER,
                    item_order: 1,
                    org_ccorg_cd: o_total_data.CCORG_CD,
                    org_name: o_total_data.ORG_NAME,
                    type: '마진율',
                    target: (!total_sale_target ? 0 : (total_margin_target) / (total_sale_target)),
                    secured_value: o_total_data?.CURR_SECURED_TOTAL_MARGIN_RATE ?? 0,
                    not_secured_value: 0,
                    forecast_value: o_total_data?.CURR_SECURED_TOTAL_MARGIN_RATE ?? 0,
                    plan_ratio: (o_total_data?.CURR_SECURED_TOTAL_MARGIN_RATE ?? 0) - (!total_sale_target ? 0 : (total_margin_target) / (total_sale_target)),
                    yoy: (o_total_data?.CURR_SECURED_TOTAL_MARGIN_RATE ?? 0) - (o_total_data?.LAST_MARGIN_RATE_TARGET ?? 0)
                }
                oResult.push(o_total_sale,o_total_margin,o_total_margin_rate)
            }
            
            const a_sort_field = [
                { field: "org_order", order: "asc" },
                { field: "item_order", order: "asc" }
            ];
            oResult = sort_array(oResult, a_sort_field);
            
            return oResult
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}