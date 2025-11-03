const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const get_sale_margin = require('../../function/get_sale_margin');
const get_sga = require('../../function/get_sga');

module.exports = (srv) => {
    srv.on('get_forecast_pl', async (req) => {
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
             * common_org_full_level_view [조직정보]
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;

            /**
             * +++++ TBD +++++
             * 권한 체크하여 사용자가 조회 가능한 조직인지 판별 후 코드 진행
             */

            /**
             * org_id 파라미터값으로 조직정보 조회
             * 
             */
            let orgInfo = await SELECT.one.from(org_full_level).where({'org_id': org_id, 'org_tag': req.data?.tag});

            if (!orgInfo) return '조직 조회 실패';
            
            // DB 쿼리 실행 (병렬)
            const [query, sga_query, query_target] = await Promise.all([
                get_sale_margin(req,orgInfo,'forecast_org'),
                get_sga(req,orgInfo,'forecast'),
                get_org_target(req,year,['A01','A02','A03','A04','C01','C02','C08'],'org') // function에 만들어놓은 핸들러를 통해서 원하는 목표값 불러옴 [ex) A01 = '매출']
            ]);
            
            // 전사 SGA와 사업 SGA분리
            const t_sga = sga_query.find(sga => sga.is_total_cc === true),
                  f_sga = sga_query.find(sga => sga.is_total_cc === false)
            
            
            //입력받은 조직정보에 해당하는 목표값 find
            let curr_target = query_target.find(target => target.org_ccorg_cd === orgInfo.org_ccorg_cd);

            // 매출
            const sale_data =
            {
                "kpi": orgInfo?.kpi_sale_yn,
                "display_order": 1,
                "type": "매출",
                "forecast_value": query[0]?.CURR_FORECAST_SALE_AMT ?? 0,
                "secured_value": query[0]?.CURR_SECURED_SALE_TOTAL_AMT ?? 0,
                "not_secured_value": query[0]?.CURR_NOT_SECURED_SALE_AMT ?? 0,
                "plan_ratio": (query[0]?.CURR_FORECAST_SALE_AMT ?? 0) - ((curr_target?.['A01'] ?? 0) * 100000000),
                "yoy": query[0]?.SALE_YOY ?? 0
            };

            oResult.push(sale_data);

            // 마진
            const margin_data =
            {
                "kpi": orgInfo?.kpi_margin_yn,
                "display_order": 2,
                "type": "마진",
                "forecast_value": query[0]?.CURR_FORECAST_MARGIN_AMT ?? 0,
                "secured_value": query[0]?.CURR_SECURED_MARGIN_TOTAL_AMT ?? 0,
                "not_secured_value": query[0]?.CURR_NOT_SECURED_MARGIN_AMT ?? 0,
                "plan_ratio": (query[0]?.CURR_FORECAST_MARGIN_AMT ?? 0) - ((curr_target?.['A03'] ?? 0) * 100000000),
                "yoy": query[0]?.MARGIN_YOY ?? 0
            };
            oResult.push(margin_data);

            // 마진율 [마진/매출]
            const margin_rate_data =
            {
                "kpi": orgInfo?.kpi_margin_rate_yn,
                "display_order": 3,
                "type": "마진율",
                "forecast_value": query[0]?.CURR_FORECAST_MARGIN_RATE ?? 0,
                "secured_value": query[0]?.CURR_SECURED_TOTAL_MARGIN_RATE ?? 0,
                "not_secured_value": query[0]?.CURR_NOT_SECURED_MARGIN_RATE ?? 0,
                "plan_ratio": (query[0]?.CURR_FORECAST_MARGIN_RATE ?? 0) - ((curr_target?.['A02'] ?? 0) / 100),
                "yoy": query[0]?.MARGIN_RATE_YOY ?? 0
            };
            oResult.push(margin_rate_data);

            // 사업 SG&A
            const sga_data =
            {
                "kpi": orgInfo?.kpi_sga_yn,
                "display_order": 4,
                "type": "사업 SG&A",
                "forecast_value": f_sga?.CURR_SECURED_SGA_TOTAL_AMT ?? 0,
                "secured_value": f_sga?.CURR_SECURED_SGA_TOTAL_AMT ?? 0,
                "not_secured_value": 0,
                "plan_ratio": (f_sga?.CURR_SECURED_SGA_TOTAL_AMT ?? 0) - ((curr_target?.["C01"] ?? 0) * 100000000),
                "yoy": (f_sga?.SECURED_SGA_TOTAL_YOY ?? 0)
            };
            oResult.push(sga_data);

            // 공헌이익 [마진 - 사업SG&A] target_cont_profit
            const contribution_data =
            {
                "kpi": orgInfo?.kpi_contribute_yn,
                "display_order": 5,
                "type": "공헌이익",
                "forecast_value": margin_data['forecast_value'] - sga_data['forecast_value'],
                "secured_value": margin_data['secured_value'] - sga_data['secured_value'],
                "not_secured_value": 0,
                "plan_ratio": margin_data['forecast_value'] - sga_data['forecast_value'] - ((curr_target?.["A04"] ?? 0) * 100000000),
                "yoy": (margin_data['forecast_value'] - sga_data['forecast_value']) - ((query[0]?.LAST_FORECAST_MARGIN_AMT ?? 0) - (f_sga?.LAST_SECURED_SGA_TOTAL_AMT ?? 0))
            };
            oResult.push(contribution_data);

            // 전사 SG&A
            const sga_total_data =
            {
                "kpi": orgInfo?.kpi_ent_sga_yn,
                "display_order": 6,
                "type": "전사 SG&A",
                "forecast_value": (t_sga?.CURR_SECURED_SGA_TOTAL_AMT ?? 0),
                "secured_value": t_sga?.CURR_SECURED_SGA_TOTAL_AMT ?? 0,
                "not_secured_value": 0,
                "plan_ratio": (t_sga?.CURR_SECURED_SGA_TOTAL_AMT ?? 0) - ((curr_target?.["C08"] ?? 0) * 100000000),
                "yoy": (t_sga?.SECURED_SGA_TOTAL_YOY ?? 0)
            };
            oResult.push(sga_total_data);

            // 영업이익 [공헌이익 - 전사 SG&A]
            const profit_data =
            {
                "kpi": orgInfo?.kpi_profit_yn,
                "display_order": 7,
                "type": "영업이익",
                "forecast_value": contribution_data['forecast_value'] - sga_total_data['forecast_value'],
                "secured_value": contribution_data['secured_value'] - sga_total_data['secured_value'],
                "not_secured_value": 0,
                "plan_ratio": contribution_data['forecast_value'] - sga_total_data['forecast_value'] - ((curr_target?.["C02"] ?? 0) * 100000000),
                "yoy": contribution_data['yoy'] - (sga_total_data['forecast_value'] - (t_sga?.LAST_SECURED_SGA_TOTAL_AMT ?? 0))
            };
            oResult.push(profit_data);

            // 영업이익률 데이터 [영업이익/매출]
            const profit_rate_data =
            {
                "kpi": orgInfo?.kpi_profit_rate_yn,
                "display_order": 8,
                "type": "영업이익률",
                "forecast_value": sale_data['forecast_value'] === 0 ? 0 : profit_data['forecast_value'] / sale_data['forecast_value'],
                "secured_value": sale_data['secured_value'] === 0 ? 0 : profit_data['secured_value'] / sale_data['secured_value'],
                "not_secured_value": 0,
                "yoy": (sale_data['forecast_value'] === 0 ? 0 : ((profit_data['forecast_value'] / sale_data['forecast_value'])) - ((query[0]?.LAST_FORECAST_SALE_AMT ?? 0) === 0 ? 0 : ((query[0]?.LAST_FORECAST_MARGIN_AMT ?? 0) - (f_sga?.LAST_SECURED_SGA_TOTAL_AMT ?? 0) - (t_sga?.LAST_SECURED_SGA_TOTAL_AMT ?? 0)) / (query[0]?.LAST_FORECAST_SALE_AMT ?? 0))),
            };
            // 영업이익 계획비
            let target_profit_rate = (curr_target?.["A01"] ?? 0) === 0 ? ((curr_target?.["C02"] ?? 0) / curr_target["A01"]) : 0;
            profit_rate_data["plan_ratio"] = profit_rate_data["forecast_value"] - target_profit_rate;
            oResult.push(profit_rate_data);

            // 데이터 반환
            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
};