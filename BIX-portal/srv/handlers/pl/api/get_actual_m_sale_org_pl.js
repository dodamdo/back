const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_sale_margin = require('../../function/get_sale_margin');

module.exports = (srv) => {
    srv.on('get_actual_m_sale_org_pl', async (req) => {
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
            /**
             * common.org_full_level_view [조직정보]
             * 조직구조 테이블
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id, org_tp } = req.data;
            
            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name', 'org_tp', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo){return '조직 조회 실패';}

            //조직 정보
            const org_col_nm = orgInfo.org_level+'_id';

            let search_org, search_org_name, search_org_ccorg;
            if(org_col_nm === 'lv1_id' || org_col_nm === 'lv2_id' || org_col_nm === 'lv3_id'){
                search_org = 'div_id';
                search_org_name = 'div_name';
                search_org_ccorg = 'div_ccorg_cd';
            }else if(org_col_nm === 'div_id' || org_col_nm === 'hdqt_id'){
                search_org = 'hdqt_id';
                search_org_name = 'hdqt_name';
                search_org_ccorg = 'hdqt_ccorg_cd';
            } else {return [];}

            //get_sale_margin호출시 사용되는 type값
            let s_sale_margin_type = 'actual_org_delivery_detail';
            if(org_tp === 'account' || orgInfo.lv3_ccorg_cd === '237100'){
                s_sale_margin_type = 'actual_org_account_detail';
            }
            // DB 쿼리 실행 (병렬)
            const [target_data, pl_data, org_query] = await Promise.all([
                get_org_target(req,year, ['A01', 'A03', 'A02'],'org'),
                get_sale_margin(req, orgInfo, s_sale_margin_type),
                SELECT.from(org_full_level).where({ 'org_tag' : req.data?.tag })
            ]);

            //조직 리스트
            let org_list = [];
            org_query.forEach(data=>{
                if(!org_list.find(data2=>data2.id === data[search_org]) && data[search_org] && data[org_col_nm] === org_id){
                    let oTemp = {
                        id : data[search_org],
                        name : data[search_org_name],
                        ccorg : data[search_org_ccorg],
                        org_order : data['org_order'],
                        org_tp : data['org_tp']
                    };

                    if(org_col_nm === 'lv1_id' || org_col_nm === 'lv2_id'){
                        if(data['lv3_ccorg_cd'] !== '610000' && oTemp.org_tp === 'delivery'){
                            org_list.push(oTemp);
                        }
                    }else{
                        org_list.push(oTemp);
                    };
                };
            });

            //데이터 구성
            const org_data = [];
            org_list.forEach(data=>{
                const o_pl_data = pl_data[0].pl.find(o_data => o_data.ccorg_cd === data.ccorg);
                const select_target = target_data.find(data2=>data2.org_ccorg_cd === data.ccorg);
                const temp_data = {
                    "display_order": data.org_order,
                    "org_id": data.id,
                    "org_name": data.name,
                    "sale" : o_pl_data?.CURR_SECURED_SALE_AMT ?? 0,
                    "sale_target" : (select_target?.['A01'] ?? 0) * 100000000,
                    "margin" : o_pl_data?.CURR_SECURED_MARGIN_AMT ?? 0,
                    "margin_target" : (select_target?.['A03'] ?? 0) * 100000000,
                    "margin_rate" : (o_pl_data?.CURR_SECURED_MARGIN_RATE ?? 0) * 100,
                    "margin_rate_target" : (select_target?.['A02'] ?? 0)
                }

                org_data.push(temp_data);
            });
            oResult.push(...org_data);

            //합계 데이터 구성
            if(org_col_nm === 'div_id'){
                const total_target = target_data.find(data=>data.org_ccorg_cd === orgInfo.org_ccorg_cd);
                const total = {
                    "display_order": 0,
                    "org_id": org_id,
                    "org_name": orgInfo.org_name,
                    "sale" : pl_data[0].total?.CURR_SECURED_SALE_AMT ?? 0,
                    "sale_target" : (total_target?.['A01'] ?? 0) * 100000000,
                    "margin" : pl_data[0].total?.CURR_SECURED_MARGIN_AMT ?? 0,
                    "margin_target" : (total_target?.['A03'] ?? 0) * 100000000,
                    "margin_rate" : (pl_data[0].total?.CURR_SECURED_MARGIN_RATE ?? 0) * 100,
                    "margin_rate_target" : (total_target?.['A02'] ?? 0)
                };
                oResult.unshift(total);
            };

            // display_order 순으로 최종 정렬
            const aSortFields = [
                { field: "display_order", order: "asc" }
            ];
            oResult = sort_array(oResult, aSortFields);

            return oResult
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}