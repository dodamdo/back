const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const get_br = require('../../function/get_br');
const get_sale_margin = require('../../function/get_sale_margin');
const get_sga = require('../../function/get_sga');
const get_non_mm = require('../../function/get_non_mm');
const get_rohc = require('../../function/get_rohc');
const get_dt = require('../../function/get_dt');

module.exports = (srv) => {
    srv.on('get_actual_m_rate_gap_pl_oi', async (req) => {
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
            const last_year = (Number(year) - 1).toString();

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd','org_tp']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) return '조직 조회 실패';

            // DB 쿼리 실행 (병렬)
            const [query_target, br_data, sale_margin_data, sga_data, non_mm_data, rohc_data, dt_data] = await Promise.all([
                // PL 실적, 목표 조회
                get_org_target(req,year, ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'B02', 'B04'],'org'),
                get_br(req, orgInfo, 'actual'),
                get_sale_margin(req, orgInfo, 'actual_org'),
                get_sga(req, orgInfo, 'actual'),
                get_non_mm(req, orgInfo, 'actual'),
                get_rohc(req, orgInfo, 'actual'),
                get_dt(req, orgInfo, 'actual_org')
            ]);
            
            //dt매출 합산
            let curr_dt = 0, last_dt = 0, last_total_dt = 0;
            if((dt_data.data?.length ?? 0)>0){
                dt_data.data.forEach(data=>{
                    if(data.YEAR === year){
                        curr_dt += data?.SALE ?? 0;
                    }else if(data.YEAR === last_year){
                        last_dt += data?.SALE ?? 0;
                        last_total_dt += data?.SALE_YEAR_AMT ?? 0;
                    }
                })
            }

            const curr_target = query_target.find(o => o.org_id === org_id),
                last_target = {
                    "target_sale": sale_margin_data[0]?.["LAST_SECURED_SALE_TOTAL_AMT"] ?? 0,
                    "target_margin": sale_margin_data[0]?.["LAST_SECURED_MARGIN_TOTAL_AMT"] ?? 0,
                    "target_margin_rate": sale_margin_data[0]?.["LAST_SECURED_TOTAL_MARGIN_RATE"] ?? 0,
                    "target_dt_sale": last_total_dt,
                    "target_br_mm": br_data[0]?.MM_LAST_SECURED ?? 0,
                    "target_rohc": rohc_data[0]?.["LAST_TARGET_ROHC"] ?? 0,
                    "target_cont_profit": (sale_margin_data[0]?.["LAST_SECURED_MARGIN_TOTAL_AMT"] ?? 0) - (sga_data[1]?.["LAST_SECURED_SGA_TOTAL_AMT"] ?? 0),
                    "target_non_mm": non_mm_data[0]?.["LAST_SECURED_SALE_TOTAL_AMT"] ?? 0
                },
                curr_br = br_data[0]?.MM_M_SECURED ?? 0,
                last_br = br_data[0]?.MM_M_LAST_SECURED ?? 0,    
                curr_margin_rate = (sale_margin_data[0]?.["CURR_SECURED_MARGIN_RATE"] ?? 0),
                last_margin_rate = (sale_margin_data[0]?.["LAST_SECURED_MARGIN_RATE"] ?? 0),
                curr_contribution = (sale_margin_data[0]?.["CURR_SECURED_MARGIN_AMT"] ?? 0) - (sga_data[1]?.["CURR_SECURED_SGA_AMT"] ?? 0),
                last_contribution = (sale_margin_data[0]?.["LAST_SECURED_MARGIN_AMT"] ?? 0) - (sga_data[1]?.["LAST_SECURED_SGA_AMT"] ?? 0);

            const sale_curr_rate = (curr_target?.['A01'] ?? 0) === 0 ? 0 : ((sale_margin_data[0]?.["CURR_SECURED_SALE_AMT"] ?? 0) / ((curr_target?.['A01'] ?? 0)*100000000)) * 100;
            const sale_last_rate = (last_target?.target_sale ?? 0) === 0 ? 0 : ((sale_margin_data[0]?.["LAST_SECURED_SALE_AMT"] ?? 0) / (last_target?.target_sale ?? 0)) * 100;
            const margin_curr_rate = (curr_target?.['A03'] ?? 0) === 0 ? 0 : ((sale_margin_data[0]?.["CURR_SECURED_MARGIN_AMT"] ?? 0) / ((curr_target?.['A03'] ?? 0)*100000000)) * 100;
            const margin_last_rate = (last_target?.target_margin ?? 0) === 0 ? 0 : ((sale_margin_data[0]?.["LAST_SECURED_MARGIN_AMT"] ?? 0) / (last_target?.target_margin ?? 0)) * 100;
            const margin_rate_curr_rate = (curr_target?.['A02'] ?? 0) === 0 ? 0 : (curr_margin_rate / ((curr_target?.['A02'] ?? 0)/100)) * 100;
            const margin_rate_last_rate = (last_target?.target_margin_rate ?? 0) === 0 ? 0 : (last_margin_rate / (last_target?.target_margin_rate ?? 0)) * 100;
            const dt_curr_rate = (curr_target?.['B02'] ?? 0) === 0 ? 0 : (curr_dt / ((curr_target?.['B02'] ?? 0)*100000000)) * 100;
            const dt_last_rate = (last_target?.target_dt_sale ?? 0) === 0 ? 0 : (last_dt / (last_target?.target_dt_sale ?? 0)) * 100;
            const br_mm_curr_rate = (curr_target?.['A05'] ?? 0) === 0 ? 0 : (curr_br / ((curr_target?.['A05'] ?? 0)/100)) * 100;
            const br_mm_last_rate = (last_target?.target_br_mm ?? 0) === 0 ? 0 : (last_br / (last_target?.target_br_mm ?? 0)) * 100;
            const rohc_curr_rate = (curr_target?.['A06'] ?? 0) === 0 ? 0 : ((rohc_data[0]?.["CURR_SECURED_ROHC_AMT"] ?? 0) / (curr_target?.['A06'] ?? 0)) * 100;
            const rohc_last_rate = (last_target?.target_rohc ?? 0) === 0 ? 0 : ((rohc_data[0]?.["LAST_SECURED_ROHC_AMT"] ?? 0) / (last_target?.target_rohc ?? 0)) * 100;
            const contribution_curr_rate = (curr_target?.['A04'] ?? 0) === 0 ? 0 : curr_contribution / ((curr_target?.['A04'] ?? 0)*100000000) * 100;
            const contribution_last_rate = (last_target?.target_cont_profit ?? 0) === 0 ? 0 : last_contribution / (last_target?.target_cont_profit ?? 0) * 100;
            const nonmm_curr_rate = (curr_target?.['B04'] ?? 0) === 0 ? 0 : (non_mm_data[0]?.["CURR_SECURED_SALE_AMT"] ?? 0) / ((curr_target?.['B04'] ?? 0)*100000000) * 100;
            const nonmm_last_rate = (last_target?.target_non_mm ?? 0) === 0 ? 0 : (non_mm_data[0]?.["LAST_SECURED_SALE_AMT"] ?? 0) / (last_target?.target_non_mm ?? 0) * 100;
   
            const temp_data =
                {
                    sale_gap : sale_curr_rate - sale_last_rate,//전사, biz, cloud
                    margin_gap : margin_curr_rate - margin_last_rate,//전사
                    margin_rate_gap : margin_rate_curr_rate - margin_rate_last_rate,//전사, service, cloud
                    dt_gap : dt_curr_rate - dt_last_rate,//전사, service, biz, cloud
                    br_mm_gap : br_mm_curr_rate - br_mm_last_rate,//service, cloud
                    rohc_gap : rohc_curr_rate - rohc_last_rate,//service, biz, cloud
                    contribution_gap : contribution_curr_rate - contribution_last_rate,//biz, cloud
                    nonmm_gap : nonmm_curr_rate - nonmm_last_rate //cloud
                };

            oResult.push(temp_data);
            return oResult
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
};