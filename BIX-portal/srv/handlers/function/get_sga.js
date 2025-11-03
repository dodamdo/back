/**
 * @param {String} year 검색연도
 * @param {String} month 검색월
 * @param {Object} orgInfo 조직데이터
 * @param {String} s_type 조직정보가 사용되는 유형 (조직 - 실적PL actual, 실적 디테일-actual_detail,
 *                                                          추정PL forecast)
 * @returns {Array}
 */
module.exports = async function (req, orgInfo, s_type) {
    // 결과값
    const aResult = []
    // cds 모듈을 통한 DB 커넥트
    const db = await cds.connect.to('db');

    // function 입력 파라미터
    const { year, month } = req.data;
    const s_version_month = req.data.version_month;

    // 조직 데이터(org_level, org_ccorg_cd, lv3_ccorg_cd)
    const org_level = orgInfo.org_level;
    const org_col_nm = org_level + "_ccorg_cd";
    const org_ccorg_cd = orgInfo.org_ccorg_cd;
    
    const last_year = (Number(year) - 1).toString();

    // 공통 조회 조건
    let s_child_level = ['div','hdqt'].includes(org_level) ? 'hdqt' : 'div';

    // 컬럼 설정
    let s_column = `year, to_double(ifnull(sum(labor_year_amt+iv_year_amt+exp_year_amt),0)) as SECURED_SGA_TOTAL_AMT`;

    // 추가할 컬럼 작성
    const a_sga_column = [];
    const a_exp_columns = [];
    const a_exp_total_columns = [];
    const a_labor_columns = [];
    const a_labor_total_columns = [];
    const a_iv_columns = [];
    const a_ex_iv_columns = [];
    const a_sc_sga_column = [];
    const a_sc_sga_total_column = [];
    for (let i = 1; i <= 12; i++) {
        if (i <= Number(month)) {
            a_sga_column.push(`sum(labor_m${i}_amt)+sum(exp_m${i}_amt)+sum(iv_m${i}_amt)`);
            a_exp_columns.push(`sum(exp_m${i}_amt)`);
            a_labor_columns.push(`sum(labor_m${i}_amt)`);
            a_iv_columns.push(`sum(iv_m${i}_amt)`);
            a_ex_iv_columns.push(`sum(exp_m${i}_amt)+sum(iv_m${i}_amt)`);
            a_sc_sga_column.push(`sum(exp_m${i}_amt)+sum(labor_m${i}_amt)`);
        };
        a_sc_sga_total_column.push(`sum(exp_m${i}_amt)+sum(labor_m${i}_amt)`);
        a_exp_total_columns.push(`sum(exp_m${i}_amt)`);
        a_labor_total_columns.push(`sum(labor_m${i}_amt)`);
    };
    const s_sga_column = a_sga_column.join('+');
    const s_exp_columns = a_exp_columns.join(' + ');
    const s_exp_total_columns = a_exp_total_columns.join(' + ');
    const s_labor_columns = a_labor_columns.join(' + ');
    const s_labor_total_columns = a_labor_total_columns.join(' + ');
    const s_iv_columns = a_iv_columns.join(' + ');
    const s_ex_iv_columns = a_ex_iv_columns.join(' + ');
    const s_sc_sga_column = a_sc_sga_column.join(' + ');
    const s_sc_sga_total_column = a_sc_sga_total_column.join(' + ');

    if(s_type.includes('actual')){
        s_column += `, to_double(ifnull(${s_sga_column},0)) as SECURED_SGA_AMT`;
    }

    if(s_type.includes('detail')){
        s_column += `, ccorg_cd, lv3_ccorg_cd, ${s_child_level}_ccorg_cd as org_ccorg_cd, ${s_child_level}_name as name`;
        s_column += `, to_double(ifnull(${s_exp_columns},0)) as SECURED_EXPENSE_AMT`;
        s_column += `, to_double(ifnull(${s_labor_columns},0)) as SECURED_LABOR_AMT`;
        s_column += `, to_double(ifnull(${s_iv_columns},0)) as SECURED_INVEST_AMT`;
        s_column += `, to_double(ifnull(${s_ex_iv_columns},0)) as SECURED_EXPENSE_INVEST_AMT`;
        s_column += `, to_double(ifnull(sum(labor_year_amt),0)) as SECURED_LABOR_TOTAL_AMT`;
        s_column += `, to_double(ifnull(sum(iv_year_amt+exp_year_amt),0)) as SECURED_EXPENSE_INVEST_TOTAL_AMT`;        
    }else{
        s_column += `, is_total_cc`;
    }

    // where 설정
    let s_where = '';
    // month에 따라서 year, month조건 변경
    let date_where = `(year = '${last_year}' or (year = '${year}' and month = '${s_version_month}'))`;
    if(month === '12'){
        date_where = `(year = '${last_year}' or (year = '${year}' and month >= '${s_version_month}'))`;
    }
    s_where = date_where;

    // level에 따라서 조직 변경
    if(org_level === 'lv2'){
        s_where += ` and (${org_col_nm} = '${org_ccorg_cd}' or ccorg_cd = '999990')`;
    }else if(org_level !== 'lv1'){
        s_where += ` and ${org_col_nm} = '${org_ccorg_cd}'`;
    }

    // group by 설정
    let s_group_by = `year`;
    if(s_type.includes('detail')){
        s_group_by += `, CCORG_CD, lv3_ccorg_cd, ${s_child_level}_ccorg_cd, ${s_child_level}_name`;
    }else{
        s_group_by += `, is_total_cc`;
    }

    // sql 생성
    const sql = `select ${s_column} from sga_wideview_view where ${s_where} group by ${s_group_by}`
    // sql 실행
    const a_sga_data = await db.run(sql);

    if(!s_type.includes('detail')){
        // 데이터 가공 function
        function create_data(object, data, year){
            object[`${year}_SECURED_SGA_AMT`] += data?.SECURED_SGA_AMT ?? 0;
            object[`${year}_SECURED_SGA_TOTAL_AMT`] += data?.SECURED_SGA_TOTAL_AMT ?? 0;
        }

        //lv1, lv2일 경우 자회사 데이터 추가
        if(org_level === 'lv1' || org_level === 'lv2'){
            let sc_where = date_where;
            let sc_column = 'year';
            sc_column += `, to_double(ifnull(${s_sc_sga_column},0)) as SECURED_SGA_AMT`;
            sc_column += `, to_double(ifnull(${s_sc_sga_total_column},0)) as SECURED_SGA_TOTAL_AMT`;

            //데이터 호출
            const sc_add_query = `select ${sc_column} from sc_wideview_view where ${sc_where} group by year`;
            const sc_add_data = await db.run(sc_add_query);

            //데이터 삽입
            if((sc_add_data?.length ?? 0) > 0){
                sc_add_data.forEach(data=>{
                    data.IS_TOTAL_CC = 0;
                    a_sga_data.push(data);
                })
            }
        }

        // 데이터 분리
        const sga_false_data = a_sga_data.filter(o => o.IS_TOTAL_CC === 0);//사업
        const sga_true_data = a_sga_data.filter(o => o.IS_TOTAL_CC === 1);//전사

        // total 베이스 데이터
        const o_total_data = {ccorg_cd:'total', name:'total',
            CURR_SECURED_SGA_AMT:0, LAST_SECURED_SGA_AMT:0, CURR_SECURED_SGA_TOTAL_AMT:0, LAST_SECURED_SGA_TOTAL_AMT:0};//전체
        const o_total_data_false = {ccorg_cd:'total', name:'total', is_total_cc:false, 
            CURR_SECURED_SGA_AMT:0, LAST_SECURED_SGA_AMT:0, CURR_SECURED_SGA_TOTAL_AMT:0, LAST_SECURED_SGA_TOTAL_AMT:0};//사업
        const o_total_data_true = {ccorg_cd:'total', name:'total', is_total_cc:true, 
            CURR_SECURED_SGA_AMT:0, LAST_SECURED_SGA_AMT:0, CURR_SECURED_SGA_TOTAL_AMT:0, LAST_SECURED_SGA_TOTAL_AMT:0};//전사

        //사업
        if((sga_false_data?.length ?? 0) > 0){
            sga_false_data.forEach(data=>{
                if(data.YEAR === year){
                    create_data(o_total_data_false, data, 'CURR');
                    create_data(o_total_data, data, 'CURR');
                }else if(data.YEAR === last_year){
                    create_data(o_total_data_false, data, 'LAST');
                    create_data(o_total_data, data, 'LAST');
                }
            })
        }

        //전사
        if((sga_true_data?.length ?? 0) > 0){
            sga_true_data.forEach(data=>{
                if(data.YEAR === year){
                    create_data(o_total_data_true, data, 'CURR');
                    create_data(o_total_data, data, 'CURR');
                }else if(data.YEAR === last_year){
                    create_data(o_total_data_true, data, 'LAST');
                    create_data(o_total_data, data, 'LAST');
                }
            })
        }
        
        //total yoy 계산
        o_total_data.SECURED_SGA_YOY = (o_total_data?.CURR_SECURED_SGA_AMT ?? 0) - ((o_total_data?.LAST_SECURED_SGA_AMT ?? 0));
        o_total_data.SECURED_SGA_TOTAL_YOY = (o_total_data?.CURR_SECURED_SGA_TOTAL_AMT ?? 0) - ((o_total_data?.LAST_SECURED_SGA_TOTAL_AMT ?? 0))

        o_total_data_false.SECURED_SGA_YOY = (o_total_data_false?.CURR_SECURED_SGA_AMT ?? 0) - ((o_total_data_false?.LAST_SECURED_SGA_AMT ?? 0));
        o_total_data_false.SECURED_SGA_TOTAL_YOY = (o_total_data_false?.CURR_SECURED_SGA_TOTAL_AMT ?? 0) - ((o_total_data_false?.LAST_SECURED_SGA_TOTAL_AMT ?? 0))

        o_total_data_true.SECURED_SGA_YOY = (o_total_data_true?.CURR_SECURED_SGA_AMT ?? 0) - ((o_total_data_true?.LAST_SECURED_SGA_AMT ?? 0));
        o_total_data_true.SECURED_SGA_TOTAL_YOY = (o_total_data_true?.CURR_SECURED_SGA_TOTAL_AMT ?? 0) - ((o_total_data_true?.LAST_SECURED_SGA_TOTAL_AMT ?? 0))

        aResult.push(o_total_data, o_total_data_false, o_total_data_true);
    }else{
        // 데이터가 없을 경우 빈배열 반환
        if((a_sga_data?.length ?? 0)===0){
            return [];
        }

        // 데이터 가공 function
        function create_data(object, data, year){
            object[`${year}_SECURED_EXPENSE_AMT`] += data?.SECURED_EXPENSE_AMT ?? 0;
            object[`${year}_SECURED_LABOR_AMT`] += data?.SECURED_LABOR_AMT ?? 0;
            object[`${year}_SECURED_INVEST_AMT`] += data?.SECURED_INVEST_AMT ?? 0;
            object[`${year}_SECURED_EXPENSE_INVEST_AMT`] += data?.SECURED_EXPENSE_INVEST_AMT ?? 0;
            object[`${year}_SECURED_LABOR_TOTAL_AMT`] += data?.SECURED_LABOR_TOTAL_AMT ?? 0;
            object[`${year}_SECURED_EXPENSE_INVEST_TOTAL_AMT`] += data?.SECURED_EXPENSE_INVEST_TOTAL_AMT ?? 0;
            object[`${year}_SECURED_SGA_AMT`] += data?.SECURED_SGA_AMT ?? 0;
            object[`${year}_SECURED_SGA_TOTAL_AMT`] += data?.SECURED_SGA_TOTAL_AMT ?? 0;
        }

        //lv1, lv2일 경우 자회사 데이터 추가
        if(org_level === 'lv1' || org_level === 'lv2'){
            let sc_where = date_where;
            let sc_column = 'year';
            sc_column += `, to_double(ifnull(${s_exp_columns},0)) as SECURED_EXPENSE_AMT`;
            sc_column += `, to_double(ifnull(${s_labor_columns},0)) as SECURED_LABOR_AMT`;
            sc_column += `, to_double(ifnull(${s_exp_columns},0)) as SECURED_EXPENSE_INVEST_AMT`;
            sc_column += `, to_double(ifnull(${s_exp_total_columns},0)) as SECURED_LABOR_TOTAL_AMT`;
            sc_column += `, to_double(ifnull(${s_labor_total_columns},0)) as SECURED_EXPENSE_INVEST_TOTAL_AMT`;   

            sc_column += `, to_double(ifnull(${s_exp_columns} + ${s_labor_columns},0)) as SECURED_SGA_AMT`;   
            sc_column += `, to_double(ifnull(${s_exp_total_columns} + ${s_labor_total_columns},0)) as SECURED_SGA_TOTAL_AMT`;   

            //데이터 호출
            const sc_add_query = `select ${sc_column} from sc_wideview_view where ${sc_where} group by year`;
            const sc_add_data = await db.run(sc_add_query);

            //데이터 삽입
            if((sc_add_data?.length ?? 0) > 0){
                sc_add_data.forEach(data=>{
                    data.ORG_CCORG_CD = 'sc';
                    data.NAME = '자회사';
                    a_sga_data.push(data);
                })
            }
        }

        // ack에 속한 값과 아닌 값을 구분.
        const ack_sga_data = a_sga_data.filter(data => data.LV3_CCORG_CD === '610000');
        const sga_data = a_sga_data.filter(data => data.LV3_CCORG_CD !== '610000');

        // 합계 값 및 조직별 상세 값을 담기 위한 object 준비
        const o_total_data={ccorg_cd:'total', name:'total',
            CURR_SECURED_EXPENSE_AMT:0, CURR_SECURED_LABOR_AMT:0, CURR_SECURED_INVEST_AMT:0, CURR_SECURED_EXPENSE_INVEST_AMT:0, 
            CURR_SECURED_LABOR_TOTAL_AMT:0, CURR_SECURED_EXPENSE_INVEST_TOTAL_AMT:0, CURR_SECURED_SGA_AMT:0, CURR_SECURED_SGA_TOTAL_AMT:0, 
            LAST_SECURED_EXPENSE_AMT:0, LAST_SECURED_LABOR_AMT:0, LAST_SECURED_INVEST_AMT:0, LAST_SECURED_EXPENSE_INVEST_AMT:0, 
            LAST_SECURED_LABOR_TOTAL_AMT:0, LAST_SECURED_EXPENSE_INVEST_TOTAL_AMT:0, LAST_SECURED_SGA_AMT:0, LAST_SECURED_SGA_TOTAL_AMT:0};
        const o_sga_data={};

        // ack를 제외한 데이터 정리
        if((sga_data?.length ?? 0)>0){
            sga_data.forEach(data=>{
                //lv1, lv2일 경우 CCORG_CD === '999990' 인 값을 '전사'라는 명칭으로 삽입
                if((org_level === 'lv1' || org_level === 'lv2') && data.CCORG_CD === '999990'){
                    data.ORG_CCORG_CD = '999990';
                    data.NAME = '전사';
                }
                if(!o_sga_data[data.ORG_CCORG_CD]){
                    o_sga_data[data.ORG_CCORG_CD] = {ccorg_cd:data.ORG_CCORG_CD, name:data.NAME,
                        CURR_SECURED_EXPENSE_AMT:0, CURR_SECURED_LABOR_AMT:0, CURR_SECURED_INVEST_AMT:0, CURR_SECURED_EXPENSE_INVEST_AMT:0, 
                        CURR_SECURED_LABOR_TOTAL_AMT:0, CURR_SECURED_EXPENSE_INVEST_TOTAL_AMT:0, CURR_SECURED_SGA_AMT:0, CURR_SECURED_SGA_TOTAL_AMT:0, 
                        LAST_SECURED_EXPENSE_AMT:0, LAST_SECURED_LABOR_AMT:0, LAST_SECURED_INVEST_AMT:0, LAST_SECURED_EXPENSE_INVEST_AMT:0, 
                        LAST_SECURED_LABOR_TOTAL_AMT:0, LAST_SECURED_EXPENSE_INVEST_TOTAL_AMT:0, LAST_SECURED_SGA_AMT:0, LAST_SECURED_SGA_TOTAL_AMT:0
                    };
                }
                if(data.YEAR === year){
                    create_data(o_sga_data[data.ORG_CCORG_CD], data, 'CURR');
                    create_data(o_total_data, data, 'CURR');
                }else if(data.YEAR === last_year){
                    create_data(o_sga_data[data.ORG_CCORG_CD], data, 'LAST');
                    create_data(o_total_data, data, 'LAST');
                }
            })
        }

        // ack 데이터 정리
        if((ack_sga_data?.length ?? 0)>0){
            ack_sga_data.forEach(data=>{
                if(org_level === 'lv1' || org_level === 'lv2'){
                    data.ORG_CCORG_CD = '610000';
                    data.NAME = 'ack';
                }
                if(!o_sga_data[data.ORG_CCORG_CD]){
                    o_sga_data[data.ORG_CCORG_CD] = {ccorg_cd:data.ORG_CCORG_CD, name:data.NAME,
                        CURR_SECURED_EXPENSE_AMT:0, CURR_SECURED_LABOR_AMT:0, CURR_SECURED_INVEST_AMT:0, CURR_SECURED_EXPENSE_INVEST_AMT:0, 
                        CURR_SECURED_LABOR_TOTAL_AMT:0, CURR_SECURED_EXPENSE_INVEST_TOTAL_AMT:0, CURR_SECURED_SGA_AMT:0, CURR_SECURED_SGA_TOTAL_AMT:0, 
                        LAST_SECURED_EXPENSE_AMT:0, LAST_SECURED_LABOR_AMT:0, LAST_SECURED_INVEST_AMT:0, LAST_SECURED_EXPENSE_INVEST_AMT:0, 
                        LAST_SECURED_LABOR_TOTAL_AMT:0, LAST_SECURED_EXPENSE_INVEST_TOTAL_AMT:0, LAST_SECURED_SGA_AMT:0, LAST_SECURED_SGA_TOTAL_AMT:0
                    };
                }
                if(data.YEAR === year){
                    create_data(o_sga_data[data.ORG_CCORG_CD], data, 'CURR');
                    create_data(o_total_data, data, 'CURR');
                }else if(data.YEAR === last_year){
                    create_data(o_sga_data[data.ORG_CCORG_CD], data, 'LAST');
                    create_data(o_total_data, data, 'LAST');
                }
            })
        }
        // 객체 데이터를 배열로 변경
        const a_result = Object.values(o_sga_data);

        // 반환 데이터
        aResult.push({total:o_total_data, sga:a_result});
    }

    return aResult;
}