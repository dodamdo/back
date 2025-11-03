const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');

module.exports = (srv) => {
    srv.on('get_actual_sga_detail', async (req) => {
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
            const org_full_level = db.entities('common').org_full_level_view;
            const sga_expense = db.entities('sga').expense_view;
            const sga_investment = db.entities('sga').investment_view;
            // =================================================================================

            // function 입력 파라미터(year - 해당년, month - 마감월(현재4월일시 - 마감월3월입력 받음.), org_id - 조직 id, type - exp:경비, inv-투자비)
            const { year, month, org_id, type, version_month } = req.data;
            const last_year = (Number(year) - 1).toString();
            const i_month = Number(month);
            let date_where = { 'year': last_year, or : {'year' : year, 'month' : version_month} };
            if(month === '12'){
                date_where = { 'year': last_year, or : {'year' : year, 'month' : { '>=' : version_month}} };
            }

            // 조직 정보 얻음
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_ccorg_cd', "org_name", 'org_level']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) return '조직 조회 실패';

            let org_col_nm = orgInfo.org_level + '_id';
            let org_ccorg_col = org_col_nm.split('_',1) + '_ccorg_cd';
            let org_ccorg_cd = orgInfo.org_ccorg_cd;

            //얻은 조직 데이터를 통해 수치 데이터 호출
            let query, s_col_nm;
            if(type === 'exp'){
                //경비
                const a_secured_exp_cost_column = [];
                const a_secured_forecast_exp_cost_column = [];
                for (let i = 1; i <= 12; i++) {
                    if (i <= i_month) {
                        a_secured_exp_cost_column.push(`exp_m${i}_amt`);
                    }else{
                        a_secured_forecast_exp_cost_column.push(`exp_m${i}_amt`);
                    }
                }
                const s_secured_exp_cost_column = a_secured_exp_cost_column.join('+');
                const s_secured_forecast_exp_cost_column = i_month === 12 ? 0 : a_secured_forecast_exp_cost_column.join('+');

                const sga_expense_col_list = ['year', 'description', 'commitment_item', 
                    `ifnull(sum(${s_secured_exp_cost_column}),0) as secured_cost`, `ifnull(sum(${s_secured_forecast_exp_cost_column}),0) as secured_forecast_cost`];
                const sga_expense_where_conditions = { 'shared_exp_yn': false , and:{...date_where}};
                const sga_expense_groupBy_cols = ['year', 'description', 'commitment_item'];
                const sga_expense_orderBy_cols = ['commitment_item', 'year'];

                const sga_expense_where = org_col_nm === 'lv1_id' ? sga_expense_where_conditions : { ...sga_expense_where_conditions, [`${org_ccorg_col}`]: org_ccorg_cd };
                
                query = await SELECT.from(sga_expense).columns(sga_expense_col_list).where(sga_expense_where).groupBy(...sga_expense_groupBy_cols).orderBy(...sga_expense_orderBy_cols);
                s_col_nm = 'exp';
            }else if(type === 'inv'){
                //투자비
                const a_secured_iv_cost_column = [];
                const a_secured_forecast_iv_cost_column = [];
                for (let i = 1; i <= 12; i++) {
                    if (i <= i_month) {
                        a_secured_iv_cost_column.push(`iv_cost_m${i}_amt`);
                    }else{
                        a_secured_forecast_iv_cost_column.push(`iv_cost_m${i}_amt`);
                    }
                }
                const s_secured_iv_cost_column = a_secured_iv_cost_column.join('+');
                const s_secured_forecast_iv_cost_column = i_month === 12 ? 0 : a_secured_forecast_iv_cost_column.join('+');

                const sga_investment_col_list = ['year', 'description', 'commitment_item', 
                    `ifnull(sum(${s_secured_iv_cost_column}),0) as secured_cost`, `ifnull(sum(${s_secured_forecast_iv_cost_column}),0) as secured_forecast_cost`];
                const sga_investment_where_conditions = date_where;
                const sga_investment_groupBy_cols = ['year', 'description', 'commitment_item'];
                const sga_investment_orderBy_cols = ['commitment_item', 'year'];

                const sga_investment_where = org_col_nm === 'lv1_id' ? sga_investment_where_conditions : { [`${org_ccorg_col}`]: org_ccorg_cd, and:{...sga_investment_where_conditions} };

                query = await SELECT.from(sga_investment).columns(sga_investment_col_list).where(sga_investment_where).groupBy(...sga_investment_groupBy_cols).orderBy(...sga_investment_orderBy_cols);
                s_col_nm = 'iv_cost';
            }else{
                return [];
            };
            //데이터 없을 시 빈배열 반환
            if(!query.length){
                return [];
            }

            //리스트 작성 및 년도별 데이터 합산
            const a_list = [];
            const o_curr_y_result = {};
            const o_last_y_result = {};
            query.forEach(data => {
                //commitment_item값이 #N/A로 들어오는 경우가 있어서 예외 처리
                if(data['commitment_item'] === '#N/A'){
                    data['commitment_item'] = null;
                }
                //commitment_item 값이 없다면 etc사용
                const sId = data['commitment_item'] ? data['commitment_item'] : 'etc';
                //description값이 없다면 commitment_item값 사용. commitment_item값도 없다면 기타 사용.
                const sName = data['description'] ? data['description'] : data['commitment_item'] ? data['commitment_item'] : '기타';
                const exist = a_list.some(list => list.name === sName);
                if (!exist) {
                    a_list.push({ id: sId, name: sName });
                }

                if (data.year === year) {
                    // const sName = data.description ? data.description : '기타';
                    if (!o_curr_y_result[sName]) {
                        o_curr_y_result[sName] = {secured_cost:0, secured_forecast_cost:0};
                    }
                   
                    o_curr_y_result[sName].secured_cost += data?.secured_cost ?? 0;
                    o_curr_y_result[sName].secured_forecast_cost += data?.secured_forecast_cost ?? 0;
                } else if (data.year === last_year) {
                    const sName = data.description ? data.description : '기타';
                    if (!o_last_y_result[sName]) {
                        o_last_y_result[sName] = {secured_cost:0};
                    }
                 
                    o_last_y_result[sName].secured_cost += data?.secured_cost ?? 0;
                }
            });

            // 최종 데이터 생성
            const a_final_data = [];
            a_list.forEach(data => {
                //수치 값이 없다면 리턴
                if(!o_curr_y_result[data.name]?.secured_cost && !o_last_y_result[data.name]?.secured_cost && !o_curr_y_result[data.name]?.secured_forecast_cost){
                    return;
                }

                const oTemp = {
                    name: data.name.trim(),
                    cost_curr_ym: o_curr_y_result?.[data.name]?.secured_cost ?? 0,
                    cost_last_ym: o_last_y_result?.[data.name]?.secured_cost ?? 0,
                    cost_total_curr_y: o_curr_y_result?.[data.name]?.secured_forecast_cost ?? 0,
                    cost_gap: (o_curr_y_result?.[data.name]?.secured_cost ?? 0) - (o_last_y_result?.[data.name]?.secured_cost ?? 0)
                };
                a_final_data.push(oTemp);
            });

            oResult.push(...a_final_data);
            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}