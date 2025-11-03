const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const get_br = require('../../function/get_br');
const get_offshoring = require('../../function/get_offshoring');
const get_dt = require('../../function/get_dt');
const get_non_mm = require('../../function/get_non_mm');
const get_rohc = require('../../function/get_rohc');

module.exports = (srv) => {
    srv.on('get_forecast_oi', async (req) => {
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
             * 조직구조 테이블
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;
            const last_year = (Number(year) - 1).toString();

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level)
                .where({ 'org_id': org_id, 'org_tag': req.data?.tag });

            if (!orgInfo) return '조직 조회 실패';
            
            let org_ccorg_cd = orgInfo.org_ccorg_cd;

            // DB 쿼리 실행 (병렬)
            const [non_mm, rsp_data, dt_data, offshoring, rohc, target_data] = await Promise.all([
                get_non_mm(req,orgInfo,'forecast'),
                get_br(req,orgInfo,'forecast'),
                get_dt(req,orgInfo,'forecast_org'),
                get_offshoring(req, orgInfo, 'forecast'),
                get_rohc(req, orgInfo, 'forecast'),
                get_org_target(req,year,['A05','A06','B01','B02','B04'],'org'), // function에 정의되어있는 핸들러를 통하여 필요한 목표값을 불러옴 [ex) A05 = 'BR (MM)']
            ]);
            
            // 조직 정보에 해당하는 목표값
            let a_curr_target = target_data.find(target => target.org_ccorg_cd === org_ccorg_cd);
            
            const curr_dt = dt_data.data.filter(data => data.YEAR === year),
                  last_dt = dt_data.data.filter(data => data.YEAR === last_year),
                  o_rsp = rsp_data[0],
                  o_rohc = rohc[0],
                  o_non_mm = non_mm[0]
            
            // DT매출 = 조직별 월별 매출 중 DT Tagging 대상만 집계 (DT Tagging -> PL_WIDEVIEW 테이블에서 prj_tp_nm이 DT로 시작하는 데이터)
            const dt_sale_data =
            {
                "kpi": orgInfo?.kpi_dt_sale_yn,
                "display_order": 1,
                "type": "DT 매출",
                "b_target": !!(a_curr_target?.['B02'] ?? 0),
                "forecast_value":  curr_dt.reduce((sum,data) => sum += (data?.FORECAST ?? 0), 0),
                "secured_value": curr_dt.reduce((sum,data) => sum += (data?.SECURED ?? 0), 0),
                "not_secured_value": curr_dt.reduce((sum,data) => sum += (data?.NOT_SECURED ?? 0), 0)
            };
            dt_sale_data['plan_ratio'] = dt_sale_data['forecast_value'] - ((a_curr_target?.['B02'] ?? 0) * 100000000)
            dt_sale_data['yoy'] = dt_sale_data['forecast_value'] - (last_dt.reduce((sum,data) => sum += (data?.FORECAST ?? 0), 0))

            oResult.push(dt_sale_data);

            // Offshoring = 조직별 월별 AGS외주비(OI_WIDEVIEW) * 환산효과
            const o_offshoring =
            {
                "kpi": orgInfo?.kpi_offshoring_yn,
                "display_order": 2,
                "type": "Offshoring",
                "b_target": !!(a_curr_target?.['B01'] ?? 0),
                "forecast_value":((offshoring[0]?.CURR_SECURED_OI_TOTAL_AMT ?? 0) + (offshoring[0]?.CURR_NOT_SECURED_OI_AMT ?? 0)),
                "secured_value":((offshoring[0]?.CURR_SECURED_OI_TOTAL_AMT ?? 0) + (offshoring[0]?.CURR_NOT_SECURED_OI_AMT ?? 0)),
                "not_secured_value":offshoring[0]?.CURR_NOT_SECURED_OI_AMT ?? 0,
                "plan_ratio":((offshoring[0]?.CURR_SECURED_OI_TOTAL_AMT ?? 0) + (offshoring[0]?.CURR_NOT_SECURED_OI_AMT ?? 0)) - ((a_curr_target?.['B01'] ?? 0)*100000000),
                "yoy":((offshoring[0]?.CURR_SECURED_OI_TOTAL_AMT ?? 0) + (offshoring[0]?.CURR_NOT_SECURED_OI_AMT ?? 0)) - ((offshoring[0]?.LAST_SECURED_OI_TOTAL_AMT ?? 0) + offshoring[0]?.LAST_NOT_SECURED_OI_AMT ?? 0),
            };
            oResult.push(o_offshoring);

            // Non-MM = 조직별 월별 매출 중 Non-MM Tagging 대상만 집계 (Non-MM Tagging 대상 기준?)
            const non_mm_data =
            {
                "kpi": orgInfo?.kpi_non_mm_yn,
                "display_order": 3,
                "type": "Non-MM",
                "b_target": !!(a_curr_target?.['B04'] ?? 0),
                "forecast_value": o_non_mm?.CURR_FORECAST_SALE_AMT ?? 0,
                "secured_value": o_non_mm?.CURR_SECURED_SALE_TOTAL_AMT ?? 0,
                "not_secured_value": o_non_mm?.CURR_NOT_SECURED_SALE_AMT ?? 0,
                "plan_ratio": (o_non_mm?.CURR_FORECAST_SALE_AMT ?? 0) - ((a_curr_target?.['B04'] ?? 0) * 100000000),
                "yoy": o_non_mm?.FORECAST_SALE_YOY ?? 0,
            };
            oResult.push(non_mm_data);

            // BR = 조직별 월별 빌링인건비 / 총인건비
            const br_data =
            {
                "kpi": orgInfo?.kpi_br_yn,
                "display_order": 4,
                "type": "BR",
                "b_target": !!(a_curr_target?.['A05'] ?? 0),
                "forecast_value": o_rsp?.MM_FORECAST??0,
                "secured_value": o_rsp?.MM_SECURED??0,
                "not_secured_value": o_rsp?.MM_NOT_SECURED??0,
                "plan_ratio": (o_rsp?.MM_FORECAST??0) - ((a_curr_target?.['A05'] ?? 0) / 100),
                "yoy": (o_rsp?.MM_FORECAST??0) - (o_rsp?.MM_LAST_FORECAST??0)
            };
            oResult.push(br_data);

            // RoHC = 조직별 월별 공헌이익 / 총인건비
            const rohc_data =
            {
                "kpi": orgInfo?.kpi_rohc_yn,
                "display_order": 5,
                "type": "RoHC",
                "b_target": !!(a_curr_target?.['A06'] ?? 0),
                "forecast_value": o_rohc?.CURR_FORECAST_ROHC_AMT ?? 0,
                "secured_value": o_rohc?.CURR_SECURED_TOTAL_ROHC_AMT ?? 0,
                "not_secured_value": o_rohc?.CURR_NOT_SECURED_ROHC_AMT ?? 0,
                "plan_ratio": (o_rohc?.CURR_FORECAST_ROHC_AMT ?? 0) - (a_curr_target?.['A06'] ?? 0),
                "yoy": (o_rohc?.CURR_FORECAST_ROHC_AMT ?? 0) - (o_rohc?.LAST_FORECAST_ROHC_AMT ?? 0)
            };

            oResult.push(rohc_data);

            return oResult;
    } catch(error) { 
        console.error(error); 
        return {code:error.code, message:error.message, isError: true} 
    } 

    });
}