const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_br = require('../../function/get_br');
const get_sale_margin = require('../../function/get_sale_margin');
const get_sga = require('../../function/get_sga');
const get_non_mm = require('../../function/get_non_mm');
const get_rohc = require('../../function/get_rohc');
const get_dt = require('../../function/get_dt');
const get_offshoring = require('../../function/get_offshoring');

module.exports = (srv) => {
    srv.on('get_actual_m_pl_oi', async (req) => {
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
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_tp', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) {return '조직 조회 실패';}

            // DB 쿼리 실행 (병렬)
            const [br_data, sale_margin_data, sga_data, non_mm_data, rohc_data, dt_data, offshoring_data] = await Promise.all([
                get_br(req, orgInfo, 'actual'),
                get_sale_margin(req, orgInfo, 'actual_org'),
                get_sga(req, orgInfo, 'actual'),
                get_non_mm(req, orgInfo, 'actual'),
                get_rohc(req, orgInfo, 'actual'),
                get_dt(req, orgInfo, 'actual_org'),
                get_offshoring(req, orgInfo, 'actual')
            ]);

            //dt매출 합산
            let curr_dt = 0, last_dt = 0;
            if((dt_data.data?.length ?? 0)>0){
                dt_data.data.forEach(data=>{
                    if(data.YEAR === year){
                        curr_dt += data?.SALE ?? 0;
                    }else if(data.YEAR === last_year){
                        last_dt += data?.SALE ?? 0;
                    }
                })
            }

            //데이터 선별 및 가공
            const curr_margin_rate = (sale_margin_data[0]?.["CURR_SECURED_MARGIN_RATE"] ?? 0)*100;
            const last_margin_rate = (sale_margin_data[0]?.["LAST_SECURED_MARGIN_RATE"] ?? 0)*100;
            const curr_contribution = (sale_margin_data[0]?.["CURR_SECURED_MARGIN_AMT"] ?? 0) - (sga_data[1]?.["CURR_SECURED_SGA_AMT"] ?? 0);
            const last_contribution = (sale_margin_data[0]?.["LAST_SECURED_MARGIN_AMT"] ?? 0) - (sga_data[1]?.["LAST_SECURED_SGA_AMT"] ?? 0);

            //lv1에서는 전사 sga 사용
            let sga, sga_yoy;
            if(orgInfo.org_level === 'lv1'){
                sga = sga_data[2]?.["CURR_SECURED_SGA_AMT"] ?? 0;
                sga_yoy = (sga_data[2]?.["LAST_SECURED_SGA_AMT"] ?? 0) === 0 ? 0 : (((sga_data[2]?.["CURR_SECURED_SGA_AMT"] ?? 0) - (sga_data[2]?.["LAST_SECURED_SGA_AMT"] ?? 0)) / (sga_data[2]?.["LAST_SECURED_SGA_AMT"] ?? 0));
            }else{
                sga = sga_data[1]?.["CURR_SECURED_SGA_AMT"] ?? 0;
                sga_yoy = (sga_data[1]?.["LAST_SECURED_SGA_AMT"] ?? 0) === 0 ? 0 : (((sga_data[1]?.["CURR_SECURED_SGA_AMT"] ?? 0) - (sga_data[1]?.["LAST_SECURED_SGA_AMT"] ?? 0)) / (sga_data[1]?.["LAST_SECURED_SGA_AMT"] ?? 0));
            };
            
            //전사 부문에서만 profit, profit-yoy 사용
            const temp_data =
            {
                "sale": Math.round((sale_margin_data[0]?.["CURR_SECURED_SALE_AMT"] ?? 0)/100000000),
                "sale_yoy": parseFloat(((sale_margin_data[0]?.["LAST_SECURED_SALE_AMT"] ?? 0) === 0 ? 0 : (((sale_margin_data[0]?.["CURR_SECURED_SALE_AMT"] ?? 0) - (sale_margin_data[0]?.["LAST_SECURED_SALE_AMT"] ?? 0)) / sale_margin_data[0]["LAST_SECURED_SALE_AMT"]) * 100).toFixed(1)),
                "margin": Math.round((sale_margin_data[0]?.["CURR_SECURED_MARGIN_AMT"] ?? 0)/100000000),
                "margin_yoy": parseFloat(((sale_margin_data[0]?.["LAST_SECURED_MARGIN_AMT"] ?? 0) === 0 ? 0 : (((sale_margin_data[0]?.["CURR_SECURED_MARGIN_AMT"] ?? 0) - (sale_margin_data[0]?.["LAST_SECURED_MARGIN_AMT"] ?? 0)) / sale_margin_data[0]["LAST_SECURED_MARGIN_AMT"]) * 100).toFixed(1)),
                "margin_rate": parseFloat(curr_margin_rate.toFixed(2)),
                "margin_rate_yoy": parseFloat(((last_margin_rate) === 0 ? 0 : ((curr_margin_rate - last_margin_rate) / last_margin_rate )* 100).toFixed(1)),
                "sga": Math.round(sga/100000000),
                "sga_yoy": parseFloat((sga_yoy * 100).toFixed(1)),
                "contribytion": Math.round((curr_contribution)/100000000),
                "contribytion_yoy": parseFloat((last_contribution === 0 ? 0 : ((curr_contribution - last_contribution) / last_contribution)*100).toFixed(1)),
                "dt": Math.round((curr_dt)/100000000),
                "dt_yoy": parseFloat((last_dt === 0 ? 0 : ((curr_dt - last_dt) / last_dt) * 100).toFixed(1)),
                "offshoring": Math.round((offshoring_data[0]?.CURR_SECURED_OI_AMT ?? 0)/100000000),
                "offshoring_yoy": parseFloat(((offshoring_data[0]?.LAST_SECURED_OI_AMT ?? 0) === 0 ? 0 : (((offshoring_data[0]?.CURR_SECURED_OI_AMT ?? 0) - (offshoring_data[0]?.LAST_SECURED_OI_AMT ?? 0)) / (offshoring_data[0]?.LAST_SECURED_OI_AMT ?? 0)) * 100).toFixed(1)),
                "nonMM": Math.round((non_mm_data[0]?.["CURR_SECURED_SALE_AMT"] ?? 0)/100000000),
                "nonMM_yoy": parseFloat(((non_mm_data[0]?.["LAST_SECURED_SALE_AMT"] ?? 0) === 0 ? 0 : (((non_mm_data[0]?.["CURR_SECURED_SALE_AMT"] ?? 0) - (non_mm_data[0]?.["LAST_SECURED_SALE_AMT"] ?? 0)) / (non_mm_data[0]?.["LAST_SECURED_SALE_AMT"] ?? 0)) * 100).toFixed(1)),
                "br": parseFloat(((br_data[0]?.MM_M_SECURED ?? 0)*100).toFixed(2)),
                "br_yoy": parseFloat(((br_data[0]?.MM_M_LAST_SECURED ?? 0) === 0 ? 0 : (((br_data[0]?.MM_M_SECURED ?? 0) - (br_data[0]?.MM_M_LAST_SECURED ?? 0)) / (br_data[0]?.MM_M_LAST_SECURED ?? 0)) * 100).toFixed(1)),
                "rohc": parseFloat((rohc_data[0]?.["CURR_SECURED_ROHC_AMT"] ?? 0).toFixed(2)),
                "rohc_yoy": parseFloat(((rohc_data[0]?.["LAST_SECURED_ROHC_AMT"] ?? 0) === 0 ? 0 : (((rohc_data[0]?.["CURR_SECURED_ROHC_AMT"] ?? 0) - (rohc_data[0]?.["LAST_SECURED_ROHC_AMT"] ?? 0)) / (rohc_data[0]?.["LAST_SECURED_ROHC_AMT"] ?? 0)) * 100).toFixed(1)),
                "profit": Math.round((curr_contribution - (sga_data[2]?.["CURR_SECURED_SGA_AMT"] ?? 0))/100000000), 
                "profit_yoy": parseFloat(((last_contribution - (sga_data[2]?.["LAST_SECURED_SGA_AMT"] ?? 0)) === 0 ? 0 : (((curr_contribution - (sga_data[2]?.["CURR_SECURED_SGA_AMT"] ?? 0)) - ((last_contribution - (sga_data[2]?.["LAST_SECURED_SGA_AMT"] ?? 0)))) / (last_contribution - (sga_data[2]?.["LAST_SECURED_SGA_AMT"] ?? 0)))*100).toFixed(1)),
                "profit_rate": parseFloat(((sale_margin_data[0]?.["CURR_SECURED_SALE_AMT"] ?? 0) === 0 ? 0 : ((curr_contribution - (sga_data[2]?.["CURR_SECURED_SGA_AMT"] ?? 0)) / (sale_margin_data[0]?.["CURR_SECURED_SALE_AMT"] ?? 0)) *100).toFixed(2)), 
                "profit_rate_yoy": parseFloat(((sale_margin_data[0]?.["LAST_SECURED_SALE_AMT"] ?? 0) === 0 ? 0 : (((sale_margin_data[0]?.["CURR_SECURED_SALE_AMT"] ?? 0) === 0 ? 0 : (((curr_contribution - (sga_data[2]?.["CURR_SECURED_SGA_AMT"] ?? 0)) / (sale_margin_data[0]?.["CURR_SECURED_SALE_AMT"] ?? 0)) *100) - (((last_contribution - (sga_data[2]?.["LAST_SECURED_SGA_AMT"] ?? 0)) / (sale_margin_data[0]?.["LAST_SECURED_SALE_AMT"] ?? 0)) *100)) / (((last_contribution - (sga_data[2]?.["LAST_SECURED_SGA_AMT"] ?? 0)) / (sale_margin_data[0]?.["LAST_SECURED_SALE_AMT"] ?? 0)) *100)) *100).toFixed(1))
            };
            oResult.push(temp_data);

            return oResult
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
};