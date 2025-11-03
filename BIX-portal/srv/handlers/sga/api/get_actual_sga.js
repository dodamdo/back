const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_sga = require('../../function/get_sga');

module.exports = (srv) => {
    srv.on('get_actual_sga', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            // function 호출 리턴 객체
            let aRes = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            // entities('<cds namespace 명>').<cds entity 명>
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
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_ccorg_cd', "org_name", 'org_level']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) {return '조직 조회 실패';}

            //조직 정보
            const org_level = orgInfo.org_level;
            const org_col_nm = org_level + '_ccorg_cd';
            const org_col_nm_name = orgInfo.org_name;

            // 조회 조건 별 하위 집계대상 (전사~ 부문 상위 - 부문 / 부문, 본부 - 본부)
            let search_org, search_org_name, search_org_ccorg, child_level;
            if (org_level.includes('lv')) {
                search_org = 'div_id';
                search_org_name = 'div_name';
                search_org_ccorg = 'div_ccorg_cd';
                child_level = 'div';
            } else if (org_level === 'div' || org_level === 'hdqt') {
                search_org = 'hdqt_id';
                search_org_name = 'hdqt_name';
                search_org_ccorg = 'hdqt_ccorg_cd';
                child_level = 'hdqt';
            } else { return []; }

            // DB 쿼리 실행 (병렬)
            const [target_query, org_query, query] = await Promise.all([
                get_org_target(req, year, ['C05','C07'], 'org'),
                SELECT.from(org_full_level).where({ 'org_tag' : req.data?.tag }),
                get_sga(req, orgInfo, 'actual_detail')
            ]);

            // 데이터가 없을 때 빈 배열 반환
            if((query?.length ?? 0) === 0 ){
                return [];
            }

            // 하위 org 정리
            const org_list = [];
            org_query.forEach(data=>{
                if(data[org_col_nm] === orgInfo.org_ccorg_cd && data['org_level'] !== 'team' && data['org_level'] === child_level){
                    const oTemp = {
                        id: data[search_org],
                        name: data[search_org_name],
                        ccorg: data[search_org_ccorg],
                        org_order: data['org_order']
                    };

                    if(orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2'){
                        if(data.lv3_ccorg_cd !== '610000'){
                            org_list.push(oTemp);
                        }
                    }else{
                        org_list.push(oTemp);
                    }
                }
            });

            // lv1, lv2에서 ackerton 및 전사 조직 추가.
            if((orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2')){
                const ackerton_org = org_query.find(data=>data.org_ccorg_cd === '610000');
                const ack_org_data = {
                    id: ackerton_org['org_id'],
                    name: ackerton_org['org_name'],
                    ccorg: ackerton_org['org_ccorg_cd'],
                    org_order: ackerton_org['org_order']
                };
                org_list.push(ack_org_data);

                const o_temp = {
                    id: "999990",
                    name: "전사",
                    ccorg: "999990",
                    org_order: '99999999999'
                };
                org_list.push(o_temp);

                const o_temp_sc = {
                    id: "sc",
                    name: "자회사",
                    ccorg: "sc",
                    org_order: '99999999998'
                };
                org_list.push(o_temp_sc);
            }

            // 데이터 구성을 위한 function
            function create_data(object, data, type, target, total){
                let s_name, s_org_id, s_org_order, curr_ex_iv_sum, last_ex_iv_sum, curr_target, last_target, 
                    actual_curr_ym_value, actual_last_ym_value, curr_target_actual_value, last_target_actual_value;
                // 합계일 경우
                if(total){
                    s_name = org_col_nm_name;
                    s_org_id = org_id;
                    if(org_level !== 'hdqt'){
                        s_name = '합계';
                    }
                    
                    if(type === 'LABOR'){s_org_order = '001';}
                    else if(type === 'EXPENSE'){s_org_order = '002';}
                    else if(type === 'INVEST'){s_org_order = '003';}
                    else if(type === 'TOTAL'){s_org_order = '004';}
                //합계가 아닐 경우
                }else{
                    s_org_id = data.id;
                    s_name = data.name;
                    s_org_order = data.org_order;
                }

                actual_curr_ym_value = data?.[`CURR_SECURED_${type}_AMT`] ?? 0;
                actual_last_ym_value = data?.[`LAST_SECURED_${type}_AMT`] ?? 0;

                // type에 따른 분류
                if(type === 'LABOR'){
                    curr_ex_iv_sum = null; 
                    last_ex_iv_sum = null; 
                    curr_target = target?.C05 ?? 0; 
                    last_target = data?.LAST_SECURED_LABOR_TOTAL_AMT ?? 0;
                    curr_target_actual_value = actual_curr_ym_value; 
                    last_target_actual_value = actual_last_ym_value;
                }else if(type === 'EXPENSE' || type === 'INVEST'){ 
                    curr_ex_iv_sum = data?.CURR_SECURED_EXPENSE_INVEST_AMT ?? 0; 
                    last_ex_iv_sum = data?.LAST_SECURED_EXPENSE_INVEST_AMT ?? 0; 
                    curr_target = target?.C07 ?? 0; 
                    last_target = data?.LAST_SECURED_EXPENSE_INVEST_TOTAL_AMT ?? 0;
                    curr_target_actual_value = data?.CURR_SECURED_EXPENSE_INVEST_AMT ?? 0; 
                    last_target_actual_value = data?.LAST_SECURED_EXPENSE_INVEST_AMT ?? 0;
                }else if(type === 'TOTAL'){ 
                    curr_ex_iv_sum = 'TOTAL'; 
                    last_ex_iv_sum = 'TOTAL'; 
                    curr_target = (target?.C05 ?? 0) + (target?.C07 ?? 0); 
                    last_target = data?.LAST_SECURED_SGA_TOTAL_AMT ?? 0;
                    actual_curr_ym_value = data?.CURR_SECURED_SGA_AMT ?? 0; 
                    actual_last_ym_value = data?.LAST_SECURED_SGA_AMT ?? 0;
                    curr_target_actual_value = data?.CURR_SECURED_SGA_AMT ?? 0; 
                    last_target_actual_value = data?.LAST_SECURED_SGA_AMT ?? 0;}

                // 데이터 구성
                object.div_id = s_org_id;
                object.org_name = s_name;
                object.type = type;
                object.org_order = s_org_order;
                object.curr_target_value = curr_target;
                object.last_target_value = last_target;
                object.actual_curr_ym_value = actual_curr_ym_value;
                object.actual_last_ym_value = actual_last_ym_value;
                object.curr_ex_iv_sum = curr_ex_iv_sum;
                object.last_ex_iv_sum = last_ex_iv_sum;
                object.curr_rate = curr_target === 0 ? 0 : curr_target_actual_value / (curr_target * 100000000);
                object.last_rate = last_target === 0 ? 0 : last_target_actual_value / last_target;
            }

            //합계값 구하기 위한 로직
            const total_target = target_query.find(data=>data.org_ccorg_cd === orgInfo.org_ccorg_cd);
            const sga_labor_total = {};
            create_data(sga_labor_total, query[0]?.total, 'LABOR', total_target, 'total');

            const sga_expence_total = {};
            create_data(sga_expence_total, query[0]?.total, 'EXPENSE', total_target, 'total');

            const sga_invest_total = {};
            create_data(sga_invest_total, query[0]?.total, 'INVEST', total_target, 'total');

            const sga_subtotal_total = {};
            create_data(sga_subtotal_total, query[0]?.total, 'TOTAL', total_target, 'total');

            // 하위 조직 값을 구하기 위한 로직
            const a_result = [];
            org_list.forEach(data => {
                // 해당 조직의 sga 데이터
                let o_sga_org = query[0].sga.find(data2=>data2.ccorg_cd === data.ccorg);
                // 해당 조직의 목표 데이터
                const target = target_query.find(data2=>data2.org_ccorg_cd === data.ccorg);

                // sga 데이터에 조직 정보도 넣음
                if(o_sga_org){
                    o_sga_org.id = data.id;
                    o_sga_org.name = data.name;
                    o_sga_org.org_order = data.org_order;
                }else{
                    o_sga_org = {
                        id:data.id,
                        name:data.name,
                        org_order:data.org_order
                    }
                }

                //데이터 구성
                const o_labor = {};
                create_data(o_labor, o_sga_org, 'LABOR', target);

                const o_invest = {};
                create_data(o_invest, o_sga_org, 'INVEST', target);

                const o_expence = {};
                create_data(o_expence, o_sga_org, 'EXPENSE', target);

                const o_total = {};
                create_data(o_total, o_sga_org, 'TOTAL', target);

                a_result.push(o_labor, o_expence, o_invest, o_total);
            });

            // 반환을 위한 데이터 구성
            aRes.push(sga_labor_total, sga_expence_total, sga_invest_total, sga_subtotal_total);
            if(org_level !== 'hdqt'){
                aRes.push(...a_result);
            }

            //데이터 정렬
            const a_sort_field = [
                { field: "org_order", order: "asc" }
            ];
            aRes = sort_array(aRes, a_sort_field);
           
            return aRes;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}         