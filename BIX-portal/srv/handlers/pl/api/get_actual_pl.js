const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const get_sale_margin = require('../../function/get_sale_margin');
const get_sga = require('../../function/get_sga');

module.exports = (srv) => {
    srv.on('get_actual_pl', async (req) => {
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
             * common_org_full_level_view [조직정보]
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).where({ 'org_id': org_id, 'org_tag': req.data?.tag });
            if (!orgInfo) { return '조직 조회 실패'; };

            // 데이터 호출
            const [query_target, query, sga_query] = await Promise.all([
                get_org_target(req, year, ['A01', 'A02', 'A03', 'A04', 'C01', 'C02', 'C08'], 'org'),
                get_sale_margin(req, orgInfo, 'actual_org'),
                get_sga(req, orgInfo, 'actual')
            ]);

            //목표값
            const curr_target = query_target.find(target => target.org_id === org_id);

            //매출
            const sale_data =
            {
                "kpi": orgInfo?.kpi_sale_yn,
                "display_order": 1,
                "type": "매출",
                "target_curr_y_value": curr_target?.['A01'] ?? 0,
                "actual_curr_ym_value": query[0]?.["CURR_SECURED_SALE_AMT"] ?? 0,
                "actual_last_ym_value": query[0]?.["LAST_SECURED_SALE_AMT"] ?? 0,
                "actual_curr_ym_rate": (curr_target?.['A01'] ?? 0) !== 0 ? (query[0]?.["CURR_SECURED_SALE_AMT"] ?? 0) / ((curr_target['A01']) * 100000000) : 0,
                "actual_last_ym_rate": (query[0]?.["LAST_SECURED_SALE_TOTAL_AMT"] ?? 0) !== 0 ? (query[0]?.["LAST_SECURED_SALE_AMT"] ?? 0) / query[0]["LAST_SECURED_SALE_TOTAL_AMT"] : 0 // 작년1~마감월 매출 / 작년1~12 매출
            };
            oResult.push(sale_data);

            //마진
            const margin_data =
            {
                "kpi": orgInfo?.kpi_margin_yn,
                "display_order": 2,
                "type": "마진",
                "target_curr_y_value": curr_target?.A03 ?? 0,
                "actual_curr_ym_value": query[0]?.["CURR_SECURED_MARGIN_AMT"] ?? 0,
                "actual_last_ym_value": query[0]?.["LAST_SECURED_MARGIN_AMT"] ?? 0,
                "actual_curr_ym_rate": (curr_target?.A03 ?? 0) !== 0 ? (query[0]?.["CURR_SECURED_MARGIN_AMT"] ?? 0) / ((curr_target.A03) * 100000000) : 0,
                "actual_last_ym_rate": (query[0]?.["LAST_SECURED_MARGIN_TOTAL_AMT"] ?? 0) !== 0 ? (query[0]?.["LAST_SECURED_MARGIN_AMT"] ?? 0) / query[0]["LAST_SECURED_MARGIN_TOTAL_AMT"] : 0 // 작년1~마감월 마진 / 작년1~12 마진
            };
            oResult.push(margin_data);

            //마진율
            const margin_rate_data =
            {
                "kpi": orgInfo?.kpi_margin_rate_yn,
                "display_order": 3,
                "type": "마진율",
                "target_curr_y_value": (curr_target?.A02 ?? 0) / 100,
                "actual_curr_ym_value": sale_data["actual_curr_ym_value"] !== 0 ? margin_data["actual_curr_ym_value"] / sale_data["actual_curr_ym_value"] : 0,
                "actual_last_ym_value": sale_data["actual_last_ym_value"] !== 0 ? margin_data["actual_last_ym_value"] / sale_data["actual_last_ym_value"] : 0,
                "actual_curr_ym_rate": 0,
                "actual_last_ym_rate": 0
            };
            oResult.push(margin_rate_data);

            //사업sga
            const sga_data =
            {
                "kpi": orgInfo?.kpi_sga_yn,
                "display_order": 4,
                "type": "사업 SG&A",
                "target_curr_y_value": curr_target?.C01 ?? 0,
                "actual_curr_ym_value": sga_query[1]?.["CURR_SECURED_SGA_AMT"] ?? 0,
                "actual_last_ym_value": sga_query[1]?.["LAST_SECURED_SGA_AMT"] ?? 0,
                "actual_curr_ym_rate": (curr_target?.C01 ?? 0) === 0 ? 0 : (sga_query[1]?.["CURR_SECURED_SGA_AMT"] ?? 0) / ((curr_target?.C01) * 100000000),
                "actual_last_ym_rate": (sga_query[1]?.["LAST_SECURED_SGA_TOTAL_AMT"] ?? 0) === 0 ? 0 : (sga_query[1]?.["LAST_SECURED_SGA_AMT"] ?? 0) / (sga_query[1]["LAST_SECURED_SGA_TOTAL_AMT"])
            };
            oResult.push(sga_data);

            // 공헌이익 [마진 - 사업SG&A]
            const contribution_last_target = (query[0]?.["LAST_SECURED_MARGIN_TOTAL_AMT"] ?? 0) - (sga_query[1]?.["LAST_SECURED_SGA_TOTAL_AMT"] ?? 0);
            const contribution_data =
            {
                "kpi": orgInfo?.kpi_contribute_yn,
                "display_order": 5,
                "type": "공헌이익",
                "target_curr_y_value": curr_target?.A04 ?? 0,
                "actual_curr_ym_value": margin_data["actual_curr_ym_value"] - sga_data["actual_curr_ym_value"],
                "actual_last_ym_value": margin_data["actual_last_ym_value"] - sga_data["actual_last_ym_value"],
                "actual_curr_ym_rate": (curr_target?.A04 ?? 0) === 0 ? 0 : (margin_data["actual_curr_ym_value"] - sga_data["actual_curr_ym_value"]) / ((curr_target?.A04 ?? 0) * 100000000),
                "actual_last_ym_rate": (contribution_last_target) === 0 ? 0 : (margin_data["actual_last_ym_value"] - sga_data["actual_last_ym_value"]) / (contribution_last_target) // 작년1~마감월 (마진 - 사업sg&a) / 작년1~12 (마진 - 사업sg&a)
            };
            oResult.push(contribution_data);

            // 전사 SG&A
            const sga_total_data =
            {
                "kpi": orgInfo?.kpi_ent_sga_yn,
                "display_order": 6,
                "type": "전사 SG&A",
                "target_curr_y_value": (curr_target?.C08 ?? 0),
                "actual_curr_ym_value": sga_query[2]?.["CURR_SECURED_SGA_AMT"] ?? 0,
                "actual_last_ym_value": sga_query[2]?.["LAST_SECURED_SGA_AMT"] ?? 0,
                "actual_curr_ym_rate": (curr_target?.C08 ?? 0) === 0 ? 0 : (sga_query[2]?.["CURR_SECURED_SGA_AMT"] ?? 0) / ((curr_target.C08) * 100000000),
                "actual_last_ym_rate": (sga_query[2]?.["LAST_SECURED_SGA_TOTAL_AMT"] ?? 0) === 0 ? 0 : (sga_query[2]?.["LAST_SECURED_SGA_AMT"] ?? 0) / (sga_query[2]?.["LAST_SECURED_SGA_TOTAL_AMT"] ?? 0)
            };
            oResult.push(sga_total_data);

            // 영업이익 [공헌이익 - 전사 SG&A]
            const profit_last_target = contribution_last_target - (sga_query[2]?.["LAST_SECURED_SGA_TOTAL_AMT"] ?? 0);
            const profit_data =
            {
                "kpi": orgInfo?.kpi_profit_yn,
                "display_order": 7,
                "type": "영업이익",
                "target_curr_y_value": (curr_target?.C02 ?? 0),
                "actual_curr_ym_value": (contribution_data["actual_curr_ym_value"]) - (sga_total_data["actual_curr_ym_value"]),
                "actual_last_ym_value": (contribution_data["actual_last_ym_value"]) - (sga_total_data["actual_last_ym_value"]),
                "actual_curr_ym_rate": (curr_target?.C02 ?? 0) === 0 ? 0 : ((contribution_data["actual_curr_ym_value"]) - (curr_target?.C08 ?? 0)) / ((curr_target.C02) * 100000000),
                "actual_last_ym_rate": profit_last_target === 0 ? 0 : (contribution_data["actual_last_ym_value"] - sga_total_data["actual_last_ym_value"]) / profit_last_target // 작년1~마감월 ((마진 - 사업sg&a)-전사sg&a) / 작년1~12 ((마진 - 사업sg&a)-전사sg&a)
            };
            oResult.push(profit_data);

            // 영업이익률 데이터 [영업이익/매출]
            const profit_rate_curr_target = (curr_target?.A01 ?? 0) === 0 ? 0 : (curr_target?.C02 ?? 0) / curr_target.A01;
            const profit_rate_last_target = (query[0]?.["LAST_SECURED_SALE_TOTAL_AMT"] ?? 0) === 0 ? 0 : profit_last_target / query[0]["LAST_SECURED_SALE_TOTAL_AMT"];
            const profit_rate_curr = sale_data["actual_curr_ym_value"] === 0 ? 0 : (profit_data["actual_curr_ym_value"]) / (sale_data["actual_curr_ym_value"]);
            const profit_rate_last = sale_data["actual_last_ym_value"] === 0 ? 0 : (profit_data["actual_last_ym_value"]) / (sale_data["actual_last_ym_value"]);
            const profit_rate_data =
            {
                "kpi": orgInfo?.kpi_profit_rate_yn,
                "display_order": 8,
                "type": "영업이익률",
                "target_curr_y_value": profit_rate_curr_target,
                "actual_curr_ym_value": profit_rate_curr,
                "actual_last_ym_value": profit_rate_last,
                "actual_curr_ym_rate": profit_rate_curr_target === 0 ? 0 : profit_rate_curr / profit_rate_curr_target,
                "actual_last_ym_rate": profit_rate_last_target === 0 ? 0 : profit_rate_last / profit_rate_last_target
            };
            oResult.push(profit_rate_data);


            return oResult;

        } catch (error) {
            console.error(error);
            return { code: error.code, message: error.message, isError: true }
        }
    });
};