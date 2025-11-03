const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const get_br = require('../../function/get_br');
const get_non_mm = require('../../function/get_non_mm');
const get_rohc = require('../../function/get_rohc');
const get_dt = require('../../function/get_dt');
const get_offshoring = require('../../function/get_offshoring');

module.exports = (srv) => {
    srv.on('get_actual_oi', async (req) => {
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
            const orgInfo = await SELECT.one.from(org_full_level).where({ 'org_id': org_id, 'org_tag': req.data?.tag });
            if (!orgInfo) { return '조직 조회 실패'; };
            
            // 조직 정보
            const org_ccorg_cd = orgInfo.org_ccorg_cd;

            // DB 쿼리 실행 (병렬)
            const [target_data, dt_pl_data, br_base_data, non_mm, rohc, offshoring] = await Promise.all([
                get_org_target(req, year, ['A04', 'A05', 'A06', 'B01', 'B02', 'B04', 'C04'], 'org'),
                get_dt(req, orgInfo, 'actual_org'),
                get_br(req, orgInfo, 'actual'),
                get_non_mm(req, orgInfo, 'actual'),
                get_rohc(req, orgInfo, 'actual'),
                get_offshoring(req, orgInfo, 'actual')
            ]);

            //dt매출 합산
            let curr_dt = 0, last_dt = 0, last_total_dt = 0;
            if((dt_pl_data.data?.length ?? 0)>0){
                dt_pl_data.data.forEach(data=>{
                    if(data.YEAR === year){
                        curr_dt += data?.SALE ?? 0;
                    }else if(data.YEAR === last_year){
                        last_dt += data?.SALE ?? 0;
                        last_total_dt += data?.SALE_YEAR_AMT ?? 0;
                    }
                })
            }
            const curr_target = target_data.find(a => a.org_ccorg_cd === org_ccorg_cd);

            // DT매출
            const sale_data =
            {
                "kpi": orgInfo?.kpi_dt_sale_yn,
                "display_order": 1,
                "type": "DT 매출",
                "target_curr_y_value": curr_target?.['B02'] ?? 0,
                "actual_curr_ym_value": curr_dt,
                "actual_last_ym_value": last_dt,
                "actual_curr_ym_rate": (curr_target?.['B02'] ?? 0) !== 0 ? curr_dt / (curr_target['B02'] * 100000000) : 0,
                "actual_last_ym_rate": last_total_dt !== 0 ? last_dt / last_total_dt : 0 // 작년1~마감월 dt매출 / 작년1~12 dt매출
            };
            oResult.push(sale_data);

            // Offshoring = 조직별 월별 AGS외주비(OI_WIDEVIEW) * 환산효과
            const o_offshoring =
            {
                "kpi": orgInfo?.kpi_offshoring_yn,
                "display_order": 2,
                "type": "Offshoring",
                "target_curr_y_value": curr_target?.['B01'] ?? 0,
                "actual_curr_ym_value": offshoring[0]?.CURR_SECURED_OI_AMT ?? 0,
                "actual_last_ym_value": offshoring[0]?.LAST_SECURED_OI_AMT ?? 0,
                "actual_curr_ym_rate": (curr_target?.['B01'] ?? 0) === 0 ? 0 : (offshoring[0]?.CURR_SECURED_OI_AMT ?? 0) / (curr_target['B01'] * 100000000),
                "actual_last_ym_rate": (offshoring[0]?.LAST_SECURED_OI_TOTAL_AMT ?? 0) === 0 ? 0 : (offshoring[0]?.LAST_SECURED_OI_AMT ?? 0) / offshoring[0].LAST_SECURED_OI_TOTAL_AMT
            };
            oResult.push(o_offshoring);

            // Non-MM
            const non_mm_data =
            {
                "kpi": orgInfo?.kpi_non_mm_yn,
                "display_order": 3,
                "type": "Non-MM",
                "target_curr_y_value": curr_target?.['B04'] ?? 0,
                "actual_curr_ym_value": non_mm[0]?.CURR_SECURED_SALE_AMT ?? 0,
                "actual_last_ym_value": non_mm[0]?.LAST_SECURED_SALE_AMT ?? 0,
                "actual_curr_ym_rate": (curr_target?.['B04'] ?? 0) === 0 ? 0 : (non_mm[0]?.CURR_SECURED_SALE_AMT ?? 0) / (curr_target['B04'] * 100000000),
                "actual_last_ym_rate": (non_mm[0]?.LAST_SECURED_SALE_TOTAL_AMT ?? 0) === 0 ? 0 : (non_mm[0]?.LAST_SECURED_SALE_AMT ?? 0) / non_mm[0].LAST_SECURED_SALE_TOTAL_AMT
            };
            oResult.push(non_mm_data);

            // BR = 조직별 월별 빌링인건비 / 총인건비
            const br_data =
            {
                "kpi": orgInfo?.kpi_br_yn,
                "display_order": 4,
                "type": "BR",
                "target_curr_y_value": (curr_target?.['A05'] ?? 0) / 100,
                "actual_curr_ym_value": br_base_data[0]?.MM_M_SECURED ?? 0,
                "actual_last_ym_value": br_base_data[0]?.MM_M_LAST_SECURED ?? 0,
                "actual_curr_ym_rate": (curr_target?.['A05'] ?? 0) === 0 ? 0 : (br_base_data[0]?.MM_M_SECURED ?? 0) / (curr_target['A05'] / 100),
                "actual_last_ym_rate": (br_base_data[0]?.MM_LAST_SECURED ?? 0) === 0 ? 0 : (br_base_data[0]?.MM_M_LAST_SECURED ?? 0) / (br_base_data[0]?.MM_LAST_SECURED ?? 0)
            };
            oResult.push(br_data);

            // RoHC = 조직별 월별 공헌이익 / 총인건비
            const rohc_data =
            {
                "kpi": orgInfo?.kpi_rohc_yn,
                "display_order": 5,
                "type": "RoHC",
                "target_curr_y_value": (curr_target?.['A06'] ?? 0),
                "actual_curr_ym_value": rohc[0]?.CURR_SECURED_ROHC_AMT ?? 0,
                "actual_last_ym_value": rohc[0]?.LAST_SECURED_ROHC_AMT ?? 0,
                "actual_curr_ym_rate": (curr_target?.['A06'] ?? 0) !== 0 ? (rohc[0]?.CURR_SECURED_ROHC_AMT ?? 0) / (curr_target?.['A06'] ?? 0) : 0,
                "actual_last_ym_rate": (rohc[0]?.LAST_TARGET_ROHC ?? 0) !== 0 ? (rohc[0]?.LAST_SECURED_ROHC_AMT ?? 0) / (rohc[0].LAST_TARGET_ROHC) : 0
            };

            oResult.push(rohc_data);
            return oResult;
        } catch (error) {
            console.error(error);
            return { code: error.code, message: error.message, isError: true }
        }
    });
}