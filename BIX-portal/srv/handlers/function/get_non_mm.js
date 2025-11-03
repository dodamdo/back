/**
 * @param {String} year 검색연도
 * @param {String} month 검색월
 * @param {Object} orgInfo 조직데이터
 * @param {String} s_type 조직정보가 사용되는 유형 (실적PL actual, 실적 account 디테일-actual_account_detail, 실적 lob 디테일-actual_lob_detail,
 *                                                  추정PL forecast, 추정 account 디테일-forecast_account_detail, 추정 lob 디테일-forecast_lob_detail)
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
    const lv3_ccorg_cd = orgInfo.lv3_ccorg_cd;
    
    const last_year = (Number(year) - 1).toString();

    //lv1, lv2 및 cloud부문 검색시 데이터 추가 합산
    // const b_bd_n6 = ['lv1','lv2'].includes(org_level) || org_ccorg_cd === '195200'

    // view 설정
    let s_view = 'pl_wideview_non_mm_view';
    if((org_level !== 'lv1' || org_level !== 'lv2') && lv3_ccorg_cd === '237100'){
        s_view = 'pl_wideview_account_non_mm_view';
    }
    
    // month에 따라서 year, month조건 변경
    let date_where = `(year = '${last_year}' or (year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'))`;
    
    // where 설정
    let s_where = date_where
    // let s_bd_n6_where = date_where;

    // level에 따라서 조직 변경
    if(org_level !== 'lv1'){
        s_where += ` and ${org_col_nm} = '${org_ccorg_cd}'`;
    }


    // group by 설정
    let s_group_by = `year`;
    // let s_bd_n6_group_by = `year`;


    // 컬럼 설정
    let s_column = `year`;
    // let s_bd_n6_column = `year`;

    // 추가할 컬럼 작성
    let a_secured_sale_column = [];
    let a_secured_margin_column = [];
    for (let i = 1; i <= Number(month); i++) {
        a_secured_sale_column.push(`sale_m${i}_amt`);
        a_secured_margin_column.push(`margin_m${i}_amt`);
    }
    let s_secured_sale_column = a_secured_sale_column.join('+');
    let s_secured_margin_column = a_secured_margin_column.join('+');

    if(!s_type.includes('detail')){
        let s_sql;
        if(s_type === 'actual'){
            s_sql = `with curr_non_mm as (
                select 
                    to_double(ifnull(sum(sale_year_amt),0)) as SECURED_SALE_TOTAL_AMT,
                    to_double(ifnull(sum(${s_secured_sale_column}),0)) as SECURED_SALE_AMT
                from ${s_view}
                where 
                    ${org_level !== 'lv1' ? `${org_col_nm} = '${org_ccorg_cd}' and `: ``} src_type not in('WA', 'D')
                    and year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
                ),
                last_non_mm as (
                select 
                    to_double(ifnull(sum(sale_year_amt),0)) as SECURED_SALE_TOTAL_AMT,
                    to_double(ifnull(sum(${s_secured_sale_column}),0)) as SECURED_SALE_AMT
                from ${s_view}
                where 
                    ${org_level !== 'lv1' ? `${org_col_nm} = '${org_ccorg_cd}' and `: ``} src_type not in('WA', 'D')
                    and year = '${last_year}'
                )
                select 
                    curr.SECURED_SALE_TOTAL_AMT as CURR_SECURED_SALE_TOTAL_AMT, 
                    curr.SECURED_SALE_AMT as CURR_SECURED_SALE_AMT, 
                    last.SECURED_SALE_TOTAL_AMT as LAST_SECURED_SALE_TOTAL_AMT, 
                    last.SECURED_SALE_AMT as LAST_SECURED_SALE_AMT
                from curr_non_mm as curr
                cross join last_non_mm as last`
        }else{
            s_sql = `with curr_secured_non_mm as (
                select 
                    to_double(ifnull(sum(sale_year_amt),0)) as SECURED_SALE_TOTAL_AMT
                from ${s_view}
                where 
                    ${org_level !== 'lv1' ? `${org_col_nm} = '${org_ccorg_cd}' and `: ``} src_type not in('WA', 'D')
                    and year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
                ),
                last_secured_non_mm as (
                select 
                    to_double(ifnull(sum(sale_year_amt),0)) as SECURED_SALE_TOTAL_AMT
                from ${s_view}
                where 
                    ${org_level !== 'lv1' ? `${org_col_nm} = '${org_ccorg_cd}' and `: ``} src_type not in('WA', 'D')
                    and year = '${last_year}'
                ),
                curr_not_secured_non_mm as (
                select 
                    to_double(ifnull(sum(sfdc_sale_year_amt),0)) as NOT_SECURED_SALE_AMT
                from ${s_view}
                where 
                    ${org_level !== 'lv1' ? `${org_col_nm} = '${org_ccorg_cd}' and `: ``} src_type = 'D'
                    and year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
                ),
                last_not_secured_non_mm as (
                select 
                    to_double(ifnull(sum(sfdc_sale_year_amt),0)) as NOT_SECURED_SALE_AMT
                from ${s_view}
                where 
                    ${org_level !== 'lv1' ? `${org_col_nm} = '${org_ccorg_cd}' and `: ``} src_type = 'D'
                    and year = '${last_year}'
                )
                select 
                    curr_secured.SECURED_SALE_TOTAL_AMT as CURR_SECURED_SALE_TOTAL_AMT, 
                    curr_not_secured.NOT_SECURED_SALE_AMT as CURR_NOT_SECURED_SALE_AMT, 
                    (curr_secured.SECURED_SALE_TOTAL_AMT + curr_not_secured.NOT_SECURED_SALE_AMT) as CURR_FORECAST_SALE_AMT, 
                    (last_secured.SECURED_SALE_TOTAL_AMT + last_not_secured.NOT_SECURED_SALE_AMT) as LAST_FORECAST_SALE_AMT,
                    (curr_secured.SECURED_SALE_TOTAL_AMT + curr_not_secured.NOT_SECURED_SALE_AMT) - (last_secured.SECURED_SALE_TOTAL_AMT + last_not_secured.NOT_SECURED_SALE_AMT) as FORECAST_SALE_YOY
                from curr_secured_non_mm as curr_secured
                cross join last_secured_non_mm as last_secured
                cross join curr_not_secured_non_mm as curr_not_secured
                cross join last_not_secured_non_mm as last_not_secured`
        }
        const master_data = await db.run(s_sql);

        return master_data
    }else{
        if(s_type.includes('account')){
            s_column += `, biz_tp_account_cd`;
            s_group_by += `, biz_tp_account_cd`;
            // s_where += ` and ifnull(length(bd_n6_cd),0) = 0`;
    
            // s_bd_n6_column += `, 'EX_CLOUD' as biz_tp_account_cd`;
            // s_bd_n6_where += ` and length(bd_n6_cd) > 0`;
        }else if(s_type.includes('lob')){
            s_column += `, bd_n2_cd`;
            s_group_by += `, bd_n2_cd`;
        }

        s_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else sale_year_amt end),0)) as SECURED_SALE_TOTAL_AMT,
        to_double(ifnull(sum(case when src_type = 'D' then 0 else margin_year_amt end),0)) as SECURED_MARGIN_TOTAL_AMT`;//1~12월 실적 매출 합, 1~12월 실적 마진 합
        // s_bd_n6_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else sale_year_amt end),0)) as SECURED_SALE_TOTAL_AMT,
        // to_double(ifnull(sum(case when src_type = 'D' then 0 else margin_year_amt end),0)) as SECURED_MARGIN_TOTAL_AMT`;//1~12월 실적 매출 합, 1~12월 실적 마진 합
    
        if(s_type.includes('actual')){
            s_column += `, to_double(ifnull(sum(${s_secured_sale_column}),0)) as SECURED_SALE_AMT,
            to_double(ifnull(sum(${s_secured_margin_column}),0)) as SECURED_MARGIN_AMT`;//실적 매출, 실적 마진
            s_where += ` and src_type not in('WA', 'D')`;
    
            // s_bd_n6_column += `, to_double(ifnull(sum(${s_secured_sale_column}),0)) as SECURED_SALE_AMT,
            // to_double(ifnull(sum(${s_secured_margin_column}),0)) as SECURED_MARGIN_AMT`;//실적 매출, 실적 마진
            // s_bd_n6_where += ` and src_type not in('WA', 'D')`;
        }else if(s_type.includes('forecast')){
            // 미확보 매출 데이터, 연간합계 매출 데이터, 미확보 마진 데이터, 연간합계 마진 데이터
            s_column += `, to_double(ifnull(sum(case when src_type = 'D' then sfdc_sale_year_amt else 0 end),0)) as NOT_SECURED_SALE_AMT,
            to_double(ifnull(sum(case when src_type = 'D' then sfdc_sale_year_amt else sale_year_amt end),0)) as FORECAST_SALE_AMT,
            to_double(ifnull(sum(case when src_type = 'D' then sfdc_margin_year_amt else 0 end),0)) as NOT_SECURED_MARGIN_AMT,
            to_double(ifnull(sum(case when src_type = 'D' then sfdc_margin_year_amt else margin_year_amt end),0)) as FORECAST_MARGIN_AMT`;
            s_where += ` and src_type not in('WA')`
    
            // s_bd_n6_column += `, to_double(ifnull(sum(case when src_type = 'D' then sfdc_sale_year_amt else 0 end),0)) as NOT_SECURED_SALE_AMT,
            // to_double(ifnull(sum(case when src_type = 'D' then sfdc_sale_year_amt else sale_year_amt end),0)) as FORECAST_SALE_AMT,
            // to_double(ifnull(sum(case when src_type = 'D' then sfdc_margin_year_amt else 0 end),0)) as NOT_SECURED_MARGIN_AMT,
            // to_double(ifnull(sum(case when src_type = 'D' then sfdc_margin_year_amt else margin_year_amt end),0)) as FORECAST_MARGIN_AMT`;
            // s_bd_n6_where += ` and src_type not in('WA')`
        }
        // sql 생성
        const non_mm_sql = `select ${s_column} from ${s_view} where ${s_where} group by ${s_group_by}`;
        // const bd_n6_sql = `select ${s_bd_n6_column} from ${s_view} where ${s_bd_n6_where} group by ${s_bd_n6_group_by}`;
    
        const sql = `
        with non_mm as (${non_mm_sql})
        select * from non_mm`

        // const sql = `
        // with non_mm as (${non_mm_sql})${s_type.includes('account') && b_bd_n6 ? `,
        // bd_n6 as (${bd_n6_sql})` : ``}
        // select * from non_mm
        // ${s_type.includes('account') && b_bd_n6 ? `union all 
        // select * from bd_n6`:``}
        // `
    
        // sql 실행
        const a_nonmm_data = await db.run(sql)
    
        // 데이터 가공 function
        function create_data(object, data, year){
            object[`${year}_SECURED_SALE_AMT`] += (data?.SECURED_SALE_AMT ?? 0);
            object[`${year}_SECURED_SALE_TOTAL_AMT`] += (data?.SECURED_SALE_TOTAL_AMT ?? 0);
            object[`${year}_NOT_SECURED_SALE_AMT`] += (data?.NOT_SECURED_SALE_AMT ?? 0);
            object[`${year}_FORECAST_SALE_AMT`] += (data?.FORECAST_SALE_AMT ?? 0);
            object[`${year}_SECURED_MARGIN_AMT`] += (data?.SECURED_MARGIN_AMT ?? 0);
            object[`${year}_SECURED_MARGIN_TOTAL_AMT`] += (data?.SECURED_MARGIN_TOTAL_AMT ?? 0);
            object[`${year}_NOT_SECURED_MARGIN_AMT`] += (data?.NOT_SECURED_MARGIN_AMT ?? 0);
            object[`${year}_FORECAST_MARGIN_AMT`] += (data?.FORECAST_MARGIN_AMT ?? 0);
            object[`${year}_SECURED_MARGIN_RATE`] = (object?.[`${year}_SECURED_SALE_AMT`] ?? 0) === 0 ? 0 : ((object?.[`${year}_SECURED_MARGIN_AMT`] ?? 0) / object[`${year}_SECURED_SALE_AMT`]);
            object[`${year}_SECURED_MARGIN_TOTAL_RATE`] = (object?.[`${year}_SECURED_SALE_TOTAL_AMT`] ?? 0) === 0 ? 0 : ((object?.[`${year}_SECURED_MARGIN_TOTAL_AMT`] ?? 0) / object[`${year}_SECURED_SALE_TOTAL_AMT`]);
            object[`${year}_NOT_SECURED_MARGIN_RATE`] = (object?.[`${year}_NOT_SECURED_SALE_AMT`] ?? 0) === 0 ? 0 : ((object?.[`${year}_NOT_SECURED_MARGIN_AMT`] ?? 0) / object[`${year}_NOT_SECURED_SALE_AMT`]);
            object[`${year}_FORECAST_MARGIN_RATE`] = (object?.[`${year}_FORECAST_SALE_AMT`] ?? 0) === 0 ? 0 : ((object?.[`${year}_FORECAST_MARGIN_AMT`] ?? 0) / object[`${year}_FORECAST_SALE_AMT`]);
    
            object.FORECAST_SALE_YOY = (object?.CURR_FORECAST_SALE_AMT ?? 0) - (object?.LAST_FORECAST_SALE_AMT ?? 0);//매출 yoy
            object.FORECAST_MARGIN_YOY = (object?.CURR_FORECAST_MARGIN_AMT ?? 0) - (object?.LAST_FORECAST_MARGIN_AMT ?? 0);//마진 yoy
            object.FORECAST_MARGIN_RATE_YOY = (object?.CURR_FORECAST_MARGIN_RATE ?? 0) - (object?.LAST_FORECAST_MARGIN_RATE ?? 0);//마진율 yoy
        }
    
        // 컬럼 설정
        let s_account_lob_col = 'BIZ_TP_ACCOUNT_CD';
        if(s_type.includes('lob')){
            s_account_lob_col = 'BD_N2_CD';
        }
    
        // total 베이스 데이터
        const o_total_data = {[s_account_lob_col]:'total', 
            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_SECURED_SALE_TOTAL_AMT:0, LAST_SECURED_SALE_TOTAL_AMT:0, 
            CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_SALE_AMT:0, LAST_FORECAST_SALE_AMT:0,
            CURR_SECURED_MARGIN_AMT:0, LAST_SECURED_MARGIN_AMT:0, CURR_SECURED_MARGIN_TOTAL_AMT:0, LAST_SECURED_MARGIN_TOTAL_AMT:0, 
            CURR_NOT_SECURED_MARGIN_AMT:0, LAST_NOT_SECURED_MARGIN_AMT:0, CURR_FORECAST_MARGIN_AMT:0, LAST_FORECAST_MARGIN_AMT:0};
    
        // 데이터 정리
        const o_nonmm_data = {};
        if((a_nonmm_data?.length ?? 0)>0){
            a_nonmm_data.forEach(data=>{
                if(!o_nonmm_data[data[s_account_lob_col]]){
                    o_nonmm_data[data[s_account_lob_col]] = {[s_account_lob_col]:data[s_account_lob_col],
                        CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_SECURED_SALE_TOTAL_AMT:0, LAST_SECURED_SALE_TOTAL_AMT:0, 
                        CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_SALE_AMT:0, LAST_FORECAST_SALE_AMT:0,
                        CURR_SECURED_MARGIN_AMT:0, LAST_SECURED_MARGIN_AMT:0, CURR_SECURED_MARGIN_TOTAL_AMT:0, LAST_SECURED_MARGIN_TOTAL_AMT:0, 
                        CURR_NOT_SECURED_MARGIN_AMT:0, LAST_NOT_SECURED_MARGIN_AMT:0, CURR_FORECAST_MARGIN_AMT:0, LAST_FORECAST_MARGIN_AMT:0};
                }
                if(data.YEAR === year){
                    create_data(o_nonmm_data[data[s_account_lob_col]], data, 'CURR');
                    create_data(o_total_data, data, 'CURR');
                }else if(data.YEAR === last_year){
                    create_data(o_nonmm_data[data[s_account_lob_col]], data, 'LAST');
                    create_data(o_total_data, data, 'LAST');
                }
            })
        }
        
        // 객체 데이터를 배열로 변경
        const a_result = Object.values(o_nonmm_data);
    
        // 빈배열 반환
        if(s_type.includes('actual')){
            if(!o_total_data.CURR_SECURED_SALE_AMT && !o_total_data.CURR_SECURED_MARGIN_AMT){
                return [];
            };
        }else if(s_type.includes('forecast')){
            if(!o_total_data.CURR_FORECAST_SALE_AMT && !o_total_data.CURR_FORECAST_MARGIN_AMT){
                return [];
            };
        }
    
        // 반환 데이터
        aResult.push({total:o_total_data, non_mm:a_result});
    
        return aResult;
    }

}