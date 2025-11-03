/**
 * DT매출 데이터 모듈화
 * @param {Object} req 
 * @param {Object} orgInfo 조직데이터
 * @param {String} type 분류 기준 
 * 분류기준
 * (actual / forecast)-org - (조직) / get_actual_dt_org_oi, get_forecast_dt_org_oi
 * (actual / forecast)-account - (Account 매출) / get_actual_dt_account_oi, get_forecast_dt_account_oi
 * (actual / forecast)-task - (과제별) / get_actual_dt_task_oi, get_forecast_dt_task_oi
 * year_customer - (추정PL > 멤버사 연도별 합계) / get_forecast_dt_customer_oi
 * year_task - (추정PL > 과제 연도별 합계) / get_forecast_dt_task_year_oi
 * cstco - (추정PL > Account매출 > Ai팝업) / get_plan_cstco_by_biz_account_dt
 * @returns {Array}
 */
module.exports = async function (req, orgInfo, type) {
    // cds 모듈을 통한 DB 커넥트
    const db = await cds.connect.to('db');

    // function 입력 파라미터
    const { year, month, org_id, org_tp, account_cd, version_month } = req.data;

    // 조직 데이터
    const org_level = orgInfo.org_level
    const org_col_nm = org_level + "_id"
    const org_type = orgInfo.org_tp;
    const lv3_ccorg_cd = orgInfo.lv3_ccorg_cd;

    // org_level에 따라 group by 를 위한 조직 레벨 설정
    const s_lv = !org_level.includes('lv') ? 'hdqt' : 'div' 
    
    // type을 o_common에 사용할 수 있게 변경
    const s_type = type.includes('actual') || type.includes('forecast') ? type.split('_')[1] : type 

    // 조회 view선택을 위한 플래그
    const b_account = (!['lv1','lv2'].includes(org_level) && ((org_type === 'hybrid' && lv3_ccorg_cd === '237100') || org_type === 'account'))  || org_tp === 'account' 
    const s_view = b_account ? 'pl_wideview_account_dt_view' : 'pl_wideview_dt_view'
    const last_year = (Number(year) - 1).toString();

    // 올해 데이터 조회에 사용되는 조건
    const s_date_condition = `year = '${year}' and month ${month === '12' ? '>=' : '='} '${version_month}'`
    
    /**
     * org_id 파라미터 하위 조직 조회 컬럼 - 하위조직 id, 하위조직 name, org_order
     * 조건 - org_tag, 하위조직 id가 null이 아닌 것, org_id 파라미터
     */
    const org_column = `${s_lv}_id as id, ${s_lv}_name as name, lv3_id, lv3_name, lv3_ccorg_cd, max(org_order) as org_order`
    const org_where = `${s_lv}_id is not null and ${org_col_nm} = '${org_id}' and org_tag = '${req.data?.tag}'`
    const org_groupBy = `${s_lv}_id, ${s_lv}_name, lv3_id, lv3_name, lv3_ccorg_cd`

    // s_type에 따라 사용되는 column, groupBy컬럼과 base 데이터 sql
    const o_common = {
        org: {
            column: `${s_lv}_id as id, ${s_lv}_name as name, org_tp, year`, 
            groupBy: `${s_lv}_id, ${s_lv}_name, org_tp, year`, 
            sql: `select ${org_column} from common_org_full_level_view where ${org_where}${!!org_tp && org_level.includes('lv') ? ` and org_tp = '${org_tp}'` : ``} group by ${org_groupBy}`
        },
        account: {
            column: `biz_tp_account_cd, year`, 
            groupBy: `biz_tp_account_cd, year`, 
            sql:`select biz_tp_account_cd, biz_tp_account_nm, sort_order from common_account_view where tag = '${req.data?.tag}'`
        },
        task: {
            column: `dgtr_task_cd, year`, 
            groupBy: `dgtr_task_cd, year`,
            sql:`select dgtr_task_cd, dgtr_task_nm, sort_order from common_dt_task_view where tag = '${req.data?.tag}'`
        },
        year_customer: {
            column: `cstco_cd, year`, 
            groupBy: `cstco_cd, year`, 
            sql:`
            select 
                customer.code, 
                customer.name 
            from common_customer as customer 
            where 
                customer.ver = (select ver from common_version where tag = '${req.data?.tag}')`
        },
        year_task: {
            column: `dgtr_task_cd, dgtr_task_nm, year`, 
            groupBy: `dgtr_task_cd, dgtr_task_nm, year`, 
            sql:`select dgtr_task_cd, dgtr_task_nm, sort_order from common_dt_task_view where tag = '${req.data?.tag}'`
        },
        cstco: {
            column: `cstco_cd, case when length(cstco_nm) > 0 then cstco_nm else '기타('||cstco_cd||')' end as cstco_nm`, 
            groupBy: `cstco_cd, cstco_nm`, 
            sql:`select distinct cstco_cd from ${s_view} where biz_tp_account_cd = '${account_cd}' and ${org_col_nm} = '${org_id}' and src_type <> 'WA' and (year < '${year}' or (${s_date_condition}))`
        },
    }
    
    // month 파라미터에 따라 월 누계, 미확보데이터 설정
    let s_m_sale = ``;

    for (let i = 1; i <= Number(month); i++) {
        s_m_sale += i === 1 ? `sale_m${i}_amt` : ` + sale_m${i}_amt`
    }

    // 실적, 추정에 따른 컬럼 추가
    const dt_column = o_common[`${s_type}`]['column'] + (type.includes('actual') ? `, 
        to_double(ifnull(sum(case when src_type <> 'D' then ${s_m_sale} else 0 end),0)) as sale,
        to_double(ifnull(sum(case when src_type <> 'D' then sale_year_amt else 0 end),0)) as sale_year_amt
        ` : `, 
        to_double(ifnull(sum(case when src_type = 'D' then sfdc_sale_year_amt else 0 end),0)) as not_secured,
        to_double(ifnull(sum(case when src_type <> 'D' then sale_year_amt else 0 end),0)) as secured,
        to_double(ifnull(sum(case when src_type <> 'D' then sale_year_amt else sfdc_sale_year_amt end),0)) as forecast
        `)
    const dt_groupBy = o_common[`${s_type}`]['groupBy']

    // 데이터 조회 sql
    let end_sql;
    // 연도별 합계에 사용되는 sql
    if(type.includes('year')){
        end_sql = `with dt as (
            select
                'dt' as type, 
                ${o_common[`${s_type}`]['column']}, 
                to_double(ifnull(sum(case when src_type <> 'D' then sale_year_amt else sfdc_sale_year_amt end),0)) as forecast
            from ${s_view} 
            where 
                src_type <> 'WA'${org_level !== 'lv1' ? ` and ${org_col_nm} = '${org_id}'` : ``}
                and (
                    year < '${year}' 
                    or (${s_date_condition})
                )
                ${s_type === 'year_customer' ? `and length(cstco_cd) > 0` : ``}
            group by ${dt_groupBy}
        ),
        sfdc as (
            select 
                'dt' as type,
                ${o_common[`${s_type}`]['column']}, 
                to_double(ifnull(sum(sale_year_amt),0)) as forecast 
            from pl_sfdc_contract_view 
            where 
                ${org_col_nm} = '${org_id}'
                and year > '${year}'
                and length(dgtr_task_cd) > 0
                ${s_type === 'year_customer' ? `and length(cstco_cd) > 0` : ``}
            group by ${dt_groupBy}
        ),
        base as (
            ${o_common[`${s_type}`]['sql']}
        )
        `
        // 멤버사 연도별에 사용되는 sql 
        if(s_type === 'year_customer'){
            end_sql += `select 
                dt.*, 
                case when length(base.name) > 0 then base.name else '기타('||dt.cstco_cd||')' end as name
            from dt as dt 
            left join base as base 
                on base.code = dt.cstco_cd
            union
            select 
                sfdc.*,
                case when length(base.name) > 0 then base.name else '기타('||sfdc.cstco_cd||')' end as name
            from sfdc as sfdc 
            left join base as base 
                on base.code = sfdc.cstco_cd
            `
        }else{ // 과제 연도별에 사용되는 sql
            end_sql += `select 
                base.*,
                dt.forecast,
                dt.year
            from base as base
            left join dt as dt
                on dt.dgtr_task_cd = base.dgtr_task_cd
            union
            select 
                base.*,
                sfdc.forecast,
                sfdc.year
            from base as base
            left join sfdc as sfdc
                on sfdc.dgtr_task_cd = base.dgtr_task_cd
            `
        }
        
        const data = await db.run(end_sql)
        return {data : data}
    }else if(s_type === 'cstco'){
        end_sql = `with dt as (
            select 
                'dt' as type,
                ${dt_column} 
            from ${s_view} 
            where 
                src_type <> 'WO'${org_level !== 'lv1' ? ` and ${org_col_nm} = '${org_id}'` : ``}
                and (${s_date_condition})
                and biz_tp_account_cd = '${account_cd}'
            group by ${dt_groupBy}
        )
        select * from dt
        `
    }else if(s_type === 'org'){
        // 조직별 데이터에 사용되는 sql
        end_sql = `with dt as (
            select 
                'dt' as type, ${['lv1','lv2'].includes(org_level) ? `lv3_ccorg_cd,` : ''}
                ${dt_column} 
            from ${s_view} 
            where 
                src_type <> 'WA'${org_level !== 'lv1' ? ` and ${org_col_nm} = '${org_id}'` : ``}
                and (
                    year = '${last_year}' 
                    or (${s_date_condition})
                )
            group by ${dt_groupBy}${['lv1','lv2'].includes(org_level) ? `, lv3_ccorg_cd` : ''}
        ),
        etc as (
            select 
                'etc' as type, ${['lv1','lv2'].includes(org_level) ? `'' as lv3_ccorg_cd,` : ''}
                ${dt_column} 
            from pl_wideview_dt_view 
            where 
                ${org_col_nm}='${org_id}' 
                and (rodr_div_ccorg_cd in (
                    select ccorg_cd from common_org_type where org_tp <> 'account'
                )  or rodr_div_ccorg_cd is null) and (rodr_lv3_ccorg_cd <> '237100' or rodr_lv3_ccorg_cd is null)
                and src_type <> 'WA'
                and (
                    year = '${last_year}' 
                    or 
                    (${s_date_condition})
                )
            group by 
                ${dt_groupBy}
        )
        select * from dt union select * from etc
        `
    }else if(s_type === 'account'){
        end_sql = `with dt as (
            select 
                'dt' as type,
                ${dt_column} 
            from ${s_view} 
            where 
                src_type <> 'WO'${org_level !== 'lv1' ? ` and ${org_col_nm} = '${org_id}'` : ``}
                and (
                    year = '${last_year}' 
                    or (${s_date_condition})
                )
            group by ${dt_groupBy}
        )
        select * from dt
        `
    }else {
        end_sql = `
            select 
                'dt' as type,
                ${dt_column} 
            from ${s_view} 
            where 
                src_type <> 'WA'${org_level !== 'lv1' ? ` and ${org_col_nm} = '${org_id}'` : ``}
                and (
                    year = '${last_year}' 
                    or (${s_date_condition})
                )
            group by ${dt_groupBy}
        `
    }
    
    const [data, base_data] = await Promise.all([
        db.run(end_sql),
        db.run(o_common[`${s_type}`]['sql']),
    ])
    
    let a_dt = data.filter(data => data.TYPE === 'dt'),
        a_etc = data.filter(data => data.TYPE === 'etc'),
        a_base = base_data;

    return {base: a_base, data: a_dt, etc: a_etc}
}