/**
 * pl_pipeline_view function
 * @param {Object} req 
 * @param {Object} orgInfo 조직데이터
 * @param {String} s_type 조회기준 
 * @param {Boolean} b_row_data Row Data return 여부 
 * 
 * 조회기준
 * actual - (Ai 월간 리포트 본부별 수주/매출 현황) / get_actual_m_sale_rodr_org_pl
 * total - (전사 pipeline 상세) / get_forecast_pl_pipeline_detail
 * org - (부문 pipeline 상세) / get_forecast_pl_pipeline_org_detail
 * account - (account 상세) / get_forecast_pl_pipeline_account
 * cstco - (account 상세 ai 팝업) / get_plan_account_by_cstco
 * 
 * (Row Data return) ai_deal - (Ai 월간 리포트 Deal Stage Code별 프로젝트 현황) / get_ai_forecast_deal_type_pl
 * (Row Data return) ai_total_bau / ai_total_dt - (Ai 주간 리포트 Bau / Dt별 합계 금액) / get_ai_total_rodr
 * (Row Data return) chart - (전사 pipeline 상세 차트의 상단 데이터) / get_chart
 * (Row Data return) chart_chart - (전사 pipeline 상세 차트의 하단 월간 데이터) / get_chart_detail
 * (Row Data return) chart_table - (전사 pipeline 상세 차트의 하단 프로젝트 데이터) / get_chart_detail
 * @returns {Array}
 */
module.exports = async function (req, orgInfo, s_type, b_row_data) {
    // cds 모듈을 통한 DB 커넥트
    const db = await cds.connect.to('db');

    // function 입력 파라미터
    const { year, month, org_id, start_date, end_date, deal_stage_cd, date_type, type, version_month } = req.data;

    // 조직 데이터
    const org_level = orgInfo.org_level
    const org_col_nm = org_level + "_id"

    // org_level에 따라 group by 를 위한 조직 레벨 설정
    const s_lv = !org_level.includes('lv') ? 'hdqt' : 'div' 

    /**
     * org_id 파라미터 하위 조직 조회 컬럼 - 하위조직 id, 하위조직 name, org_order
     * 조건 - org_tag, 하위조직 id가 null이 아닌 것, org_id 파라미터
     */
    let org_column = `${s_lv}_id as id, ${s_lv}_name as name, max(org_order) as org_order`
    let org_where = `${s_lv}_id is not null and ${org_col_nm} = '${org_id}' and org_tag = '${req.data?.tag}'`
    let org_groupBy = `${s_lv}_id, ${s_lv}_name`

    // 1,2 레벨 or s_type이 actual인 경우 org_tp 조건 추가
    if(['lv1','lv2'].includes(org_level) || s_type === 'actual'){
        org_where += ` and org_tp = 'account'`
    }

    // 조직데이터 호출 sql
    const org_sql = `select ${org_column} from common_org_full_level_view where ${org_where} group by ${org_groupBy}`

    // Row Data로 return 하는 경우
    if(!!b_row_data){
        // 컬럼 설정
        let sql_column, sql_groupBy,sql;
        // 공통적으로 적용되는 조건 - 조직 정보
        let sql_where = org_level === 'lv1' ? `` : `${org_col_nm} = '${org_id}' and`

        // s_type이 ai_deal인 경우
        if(s_type === 'ai_deal'){
        sql_column = `
            ver,
            rodr_ccorg_cd,
            deal_stage_cd,
            biz_opp_nm,
            biz_opp_no,
            biz_opp_no_sfdc,
            biz_tp_account_cd,
            biz_tp_account_nm,
            cstco_cd,
            cstco_nm,
            cls_rsn_tp_cd,
            cls_rsn_tp_nm,
            expected_contract_date,
            deal_stage_chg_dt,
            to_double(ifnull(sum(rodr_m1_amt + rodr_m2_amt + rodr_m3_amt + rodr_m4_amt + rodr_m5_amt + rodr_m6_amt + rodr_m7_amt + rodr_m8_amt + rodr_m9_amt + rodr_m10_amt + rodr_m11_amt + rodr_m12_amt),0)) as rodr_year_amt,
            to_double(ifnull(sum(rodr_year_amt),0)) as db_rodr_year_amt`

        sql_groupBy = `
            ver,
            rodr_ccorg_cd,
            deal_stage_cd,
            biz_opp_nm,
            biz_opp_no,
            biz_opp_no_sfdc,
            biz_tp_account_cd,
            biz_tp_account_nm,
            cstco_cd,
            cstco_nm,
            cls_rsn_tp_cd,
            cls_rsn_tp_nm,
            expected_contract_date,
            deal_stage_chg_dt
        `
            // month 파라미터 달의 마지막 날짜 계산
            const s_last_day = new Date(year, month, 0).getDate().toString().padStart(2, '0');

            // 달의 첫째날, 마지막날 
            const s_first_date = `${year}-${month}-01`
            const s_last_date = `${year}-${month}-${s_last_day}`
            
            // where 조건 추가 - SFDC 일간/주간 데이터 배치여부, Deal stage 코드, Deal Stage 변경일 or 예상 계약일자, 년도, 월
            sql_where += ` weekly_yn = false
            and deal_stage_cd in ('Negotiated','Lead','Contracted','Qualified','Deal Lost','Deselected')
            and ${deal_stage_cd === 'qualified' ? 'expected_contract_date' : 'deal_stage_chg_dt'} between '${s_first_date}' and '${s_last_date}'
            and year = '${year}' and month ${month === '12' ? '>=' : '=' } '${version_month}'
            and ver = '${req.data.ver}'`

            sql = `select ${sql_column} from pl_pipeline_view where ${sql_where} group by ${sql_groupBy}`
        }else if (s_type === 'chart_chart'){
            sql_column = `pl.ver,
            pl.deal_stage_cd,
            pl.biz_opp_nm,
            pl.biz_opp_no,
            pl.biz_opp_no_sfdc,
            pl.expected_contract_date,
            pl.deal_stage_chg_dt,
            to_double(ifnull(sum(pl.rodr_m1_amt + pl.rodr_m2_amt + pl.rodr_m3_amt + pl.rodr_m4_amt + pl.rodr_m5_amt + pl.rodr_m6_amt + pl.rodr_m7_amt + pl.rodr_m8_amt + pl.rodr_m9_amt + pl.rodr_m10_amt + pl.rodr_m11_amt + pl.rodr_m12_amt),0)) as rodr_year_amt`
            
            sql_where = (org_level === 'lv1' ? `` : `org.${org_col_nm} = '${org_id}' and`) + ` length(pl.deal_stage_cd) > 0 and pl.weekly_yn = true`

            sql_groupBy = `pl.ver,
            pl.deal_stage_cd,
            pl.biz_opp_nm,
            pl.biz_opp_no,
            pl.biz_opp_no_sfdc,
            pl.expected_contract_date,
            pl.deal_stage_chg_dt`
            
            
            sql = `select 
                ${sql_column} 
            from pl_pipeline_view as pl
            left join common_org_full_level_view as org 
                on pl.rodr_ccorg_cd = org.org_ccorg_cd
                and org_tag = '${req.data?.tag}'
            where ${sql_where} group by ${sql_groupBy}`
            
        }else if (s_type === 'chart'){
            // start_date를 날짜형식으로 변경
            const date = new Date(start_date)
            
            /**
             * s_type이 chart일 때의 파라미터인 date_type에 따라서 지난달 or 지난주 시작일을 설정
             */
            if(date_type === 'monthly'){
                date.setMonth(date.getMonth() - 1)
            }else{
                date.setDate(date.getDate()-7)
            }
            
            const s_last_start_date = date.toISOString().split('T')[0]

            sql_column = `pl.ver,
            pl.deal_stage_cd,
            pl.biz_opp_nm,
            pl.biz_opp_no,
            pl.biz_opp_no_sfdc,
            pl.deal_stage_chg_dt,
            to_double(ifnull(sum(pl.rodr_m1_amt + pl.rodr_m2_amt + pl.rodr_m3_amt + pl.rodr_m4_amt + pl.rodr_m5_amt + pl.rodr_m6_amt + pl.rodr_m7_amt + pl.rodr_m8_amt + pl.rodr_m9_amt + pl.rodr_m10_amt + pl.rodr_m11_amt + pl.rodr_m12_amt),0)) as rodr_year_amt`
            
            sql_where = (org_level === 'lv1' ? `` : `org.${org_col_nm} = '${org_id}' and`) + ` pl.weekly_yn = true
            and pl.deal_stage_cd in ('Lead','Contracted','Deal Lost','Deselected')
            and pl.deal_stage_chg_dt between '${s_last_start_date}' and '${end_date}'`

            sql_groupBy = `pl.ver,
            pl.deal_stage_cd,
            pl.biz_opp_nm,
            pl.biz_opp_no,
            pl.biz_opp_no_sfdc,
            pl.deal_stage_chg_dt`

            sql = `select 
                ${sql_column} 
            from pl_pipeline_view as pl
            left join common_org_full_level_view as org 
                on pl.rodr_ccorg_cd = org.org_ccorg_cd
                and org_tag = '${req.data?.tag}'
            where ${sql_where} group by ${sql_groupBy}`

        }else if (s_type === 'chart_table'){
            let s_deal_stage_cd = deal_stage_cd === 'DealLost' ? 'Deal Lost' : deal_stage_cd

            sql_where = (org_level === 'lv1' ? `` : `org.${org_col_nm} = '${org_id}' and`) + ` weekly_yn = true and deal_stage_cd = '${s_deal_stage_cd}' and deal_stage_chg_dt between '${start_date}' and '${end_date}'`

            const pipeline_column = `pl.ver,
                pl.rodr_ccorg_cd,
                pl.deal_stage_cd,
                pl.biz_opp_nm,
                pl.biz_opp_no,
                pl.biz_opp_no_sfdc,
                pl.biz_tp_account_cd,
                pl.biz_tp_account_nm,
                pl.expected_contract_date,
                pl.deal_stage_chg_dt,
                to_double(ifnull(sum(pl.rodr_m1_amt + pl.rodr_m2_amt + pl.rodr_m3_amt + pl.rodr_m4_amt + pl.rodr_m5_amt + pl.rodr_m6_amt + pl.rodr_m7_amt + pl.rodr_m8_amt + pl.rodr_m9_amt + pl.rodr_m10_amt + pl.rodr_m11_amt + pl.rodr_m12_amt),0)) as prj_amt,
                pl.cstco_cd,
                pl.cstco_nm,
                org.org_name as rodr_org_name${['Deal Lost', 'Deselected'].includes(s_deal_stage_cd) ? `,
                pl.cls_rsn_tp_cd,
                pl.cls_rsn_tp_nm`:``}`

            const sfdc_sql_column = `pl.ver, 
                pl.biz_opp_no_sfdc, 
                pl.biz_opp_no, 
                pl.sale_ccorg_cd, 
                pl.sales_ratio, 
                pl.prj_no, 
                pl.deal_stage_cd,
                to_double(ifnull(sum(pl.sale_m1_amt + pl.sale_m2_amt + pl.sale_m3_amt + pl.sale_m4_amt + pl.sale_m5_amt + pl.sale_m6_amt + pl.sale_m7_amt + pl.sale_m8_amt + pl.sale_m9_amt + pl.sale_m10_amt + pl.sale_m11_amt + pl.sale_m12_amt),0)) as prj_amt,
                org.org_name`

            const pipeline_sql = `
            select 
            ${pipeline_column}
            from pl_pipeline_view as pl 
            left join common_org_full_level_view as org 
            on pl.rodr_ccorg_cd = org.org_ccorg_cd
            and org_tag = '${req.data?.tag}'
            where ${sql_where}
            group by 
                pl.ver,
                pl.rodr_ccorg_cd,
                pl.deal_stage_cd,
                pl.biz_opp_nm,
                pl.biz_opp_no,
                pl.biz_opp_no_sfdc,
                pl.biz_tp_account_cd,
                pl.biz_tp_account_nm,
                pl.expected_contract_date,
                pl.deal_stage_chg_dt,
                pl.cstco_cd,
                pl.cstco_nm,
                org.org_name${['Deal Lost', 'Deselected'].includes(s_deal_stage_cd) ? `,
                pl.cls_rsn_tp_cd,
                pl.cls_rsn_tp_nm`:``}`

            const sfdc_sql = `
            select 
            ${sfdc_sql_column}
            from pl_if_sfdc as pl 
            left join common_org_full_level_view as org 
                on pl.sale_ccorg_cd = org.org_ccorg_cd
                and org_tag = '${req.data?.tag}'
            where
                deal_stage_cd = '${s_deal_stage_cd}'
                and deal_stage_chg_dt between '${start_date}' and '${end_date}'
            group by 
                pl.ver, 
                pl.biz_opp_no_sfdc, 
                pl.biz_opp_no, 
                pl.sale_ccorg_cd, 
                pl.sales_ratio, 
                pl.prj_no, 
                pl.deal_stage_cd,
                org.org_name`

            // 데이터 호출
            const [pipeline_data, sfdc_data] = await Promise.all([
                db.run(pipeline_sql),
                db.run(sfdc_sql),
            ])
    
            let a_data = {pipeline:[],sfdc:[]}
    
            if(pipeline_data.length>0){
                a_data.pipeline = pipeline_data.map(obj => {
                    return Object.fromEntries(
                        Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
                    )
                })
            }
            if(sfdc_data.length>0){
                a_data.sfdc = sfdc_data.map(obj => {
                    return Object.fromEntries(
                        Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
                    )
                })
            }
            
            return a_data
        }else if (s_type.includes('ai_total')){
            /**
             * 전주 시작날짜와 마지막 날짜를 구하기 위한 로직
             */
            const last_start_date = new Date(start_date)
            const last_end_date = new Date(end_date)

            last_start_date.setDate(last_start_date.getDate()-7)
            last_end_date.setDate(last_end_date.getDate()-7)

            // 데이터와 format을 맞춤 (yyyy-MM-dd)
            const s_last_start_date = last_start_date.toISOString().split('T')[0]
            const s_last_end_date = last_end_date.toISOString().split('T')[0]

            /**
             * where 조건 추가 
             * SFDC 일간/주간 데이터 배치여부(weekly_yn)
             * Deal stage 코드(deal_stage_cd) - Ai 주간 리포트 합계 금액을 구할 시 ('Contracted','Deal Lost','Deselected') 제외
             * s_type이 ai_total_..일 경우 지난 기간과 비교하는 로직이 있기 때문에 지난 기간 시작일(s_last_start_date) - end_date 기간으로 설정
             * type 파라미터가 'dt'일 경우 dgtr_task_cd(DT과제 코드)가 존재, 'bau'일 경우 '' or null
             */
            sql_where += ` weekly_yn = true
            and deal_stage_cd not in ('Contracted','Deal Lost','Deselected')
            and ${type === 'dt' ? `length(dgtr_task_cd) > 0` : `ifnull(length(dgtr_task_cd),0) = 0`}`

            sql = `
            with curr as (
                select 
                count(DISTINCT biz_opp_no_sfdc) as rodr_cnt, 
                to_double(ifnull(sum(rodr_year_amt),0)) as rodr_amt
                from pl_pipeline_view
                where ${sql_where}
                and deal_stage_chg_dt between '${start_date}' and '${end_date}'
            ),
            last as (
                select 
                count(DISTINCT biz_opp_no_sfdc) as rodr_cnt, 
                to_double(ifnull(sum(rodr_year_amt),0)) as rodr_amt
                from pl_pipeline_view
                where ${sql_where}
                and deal_stage_chg_dt between '${s_last_start_date}' and '${s_last_end_date}'
            )
            select 'curr' as type, * from curr
            union all 
            select 'last' as type, * from last
            `
        }
        
        // 데이터 호출
        const data = await db.run(sql)
        let a_data = []

        if(data.length>0){
            a_data = data.map(obj => {
                return Object.fromEntries(
                    Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
                )
            })
        }
        
        return a_data
    }

    /**
     * s_type이 actual일 경우 month 파라미터에 해당하는 달의 수주금액만 필요함
     */
    if(s_type === 'actual'){
        /**
         * 컬럼 - month 파라미터에 해당하는 달의 수주금액 컬럼, 조직 id, name
         * 조건 - SFDC 일간/주간 데이터 배치여부(weekly_yn), 조직유형(org_tp), 조직 ID, 마감년월
         */
        let pl_column = `to_double(ifnull(sum(rodr_m${Number(month)}_amt), 0)) as rodr, ${s_lv}_id as id, ${s_lv}_name as name`
        let pl_where = `weekly_yn = false and org_tp = 'account' and ${org_col_nm} = '${org_id}' and year = '${year}' and month ${month === '12' ? '>=' : '='} '${version_month}'`
        let pl_groupBy = `${s_lv}_id, ${s_lv}_name`

        // pl 조회 sql
        let pl_sql = `select ${pl_column} from pl_pipeline_view where ${pl_where} group by ${pl_groupBy}`

        // 조직 정보와 join한 sql
        let sql = `select org.id, org.name, org.org_order, to_double(ifnull(pl.rodr,0)) as rodr from (${org_sql}) as org left join (${pl_sql}) as pl on org.id = pl.id`

        // 데이터 호출
        let data = await db.run(sql)

        let a_data = []

        if(data.length>0){
            a_data = data.map(obj => {
                return Object.fromEntries(
                    Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
                )
            })
        }
        
        return a_data
    }

    // 조직데이터 호출
    const org_data = await db.run(org_sql)

    // 전년도가 아니고, month 파라미터가 12월 일 경우가 없기 때문에 빈배열 return
    if (year !== (new Date().getFullYear() - 1).toString() && month === '12'){
        return s_type === 'account' ? {month: [], rodr: [], deal: []} : {base: org_data, month: [], rodr: [], deal: []}
    }
    
    ////////////////////////////////////////////////공통으로 사용되는 변수 설정////////////////////////////////////////////////

    /**
     * s_type에 따른 데이터 관리
     * key, name, order는 sql의 컬럼명과 맞추기 
     * column의 경우 alias(as)를 통해서 sql의 컬럼명과 맞추기
     */
    let o_common = {
        account:{
            column: `pl.biz_tp_account_cd`, 
            groupBy: `pl.biz_tp_account_cd`, 
            key:'BIZ_TP_ACCOUNT_CD', 
            name:'BIZ_TP_ACCOUNT_NM', 
            order:'SORT_ORDER',
            sql:`select biz_tp_account_cd, biz_tp_account_nm, sort_order from common_account_view where tag = '${req.data?.tag}'`
        },
        total:{
            column: `pl.${s_lv}_id as id, pl.${s_lv}_name as name`, 
            groupBy: `pl.${s_lv}_id, pl.${s_lv}_name`, 
            key:'ID', 
            name:'NAME', 
            order:'ORG_ORDER',
            sql: org_sql
        },
        org:{
            column: `pl.${s_lv}_id as id, pl.${s_lv}_name as name`, 
            groupBy: `pl.${s_lv}_id, pl.${s_lv}_name`, 
            key:'ID', 
            name:'NAME', 
            order:'ORG_ORDER',
            sql: org_sql
        },
        cstco:{
            column: `pl.cstco_cd as code, pl.cstco_nm as name`, 
            groupBy: `pl.cstco_cd, pl.cstco_nm`, 
            key:'CODE', 
            name:'NAME', 
            order:'',
            sql: `select code, name from common_customer_view where tag = '${req.data?.tag}' and biz_tp_account_cd = '${req.data.account_cd}'`
        }
    }
    
    // 미확보 deal stage code
    const a_deal_stage_cd = ['Lead', 'Identified', 'Validated', 'Qualified', 'Negotiated']
    
    // 수주금액별 데이터 
    const rodr_data_column = {
        'TOTAL_DATA': 0,
        'LESS100MIL': 0,
        '100MIL_500MIL': 0,
        '500MIL_1BIL': 0,
        '1BIL_3BIL': 0,
        '3BIL_5BIL': 0,
        '5BIL_10BIL': 0,
        'MORE10BIL': 0
    }

    // 수주금액별 데이터 key값으로 이루어진 배열
    const a_rodr_key = Object.keys(rodr_data_column)

    // 미확보 데이터를 위한 index설정
    const i_index = Number(month) === 12 ? 12 : Number(month) + 1

    // 공통으로 사용되는 column
    let common_column = o_common[`${s_type}`]['column']

    let s_sale = ``
    let s_rodr = ``
    let s_origin = ``

    // 월, 수주금액, Deal Stage별 컬럼을 공통컬럼으로 선언
    let m_sql_column = common_column,
        deal_sql_column = common_column,
        rodr_sql_column = common_column

    /**
     * 월별 데이터에 월별 수주, 매출, 수주건수 컬럼 추자
     * month 파라미터 이후 ~ 12월 (미확보) 수주, 매출(확도반영), 매출, 건수 컬럼 생성
     */
    for(let i=12; i>=i_index; i--){
        m_sql_column += `, to_double(ifnull(sum(pl.origin_sale_m${i}_amt),0)) as m_${i}_origin`
        m_sql_column += `, to_double(ifnull(sum(pl.rodr_m${i}_amt),0)) as m_${i}_rodr`
        m_sql_column += `, to_double(ifnull(sum(case when pl.rodr_m${i}_amt = 0 then 0 else 1 end),0)) as m_${i}_cnt`
        m_sql_column += `, to_double(ifnull(sum(pl.sale_m${i}_amt),0)) as m_${i}_sale`

        s_origin += i === 12 ? `pl.origin_sale_m${i}_amt` : ` + pl.origin_sale_m${i}_amt`
        s_rodr += i === 12 ? `pl.rodr_m${i}_amt` : ` + pl.rodr_m${i}_amt`
        s_sale += i === 12 ? `pl.sale_m${i}_amt` : ` + pl.sale_m${i}_amt`
    }

    // Deal Stage별 컬럼에 Deal Stage코드, 미확보 수주 / 매출(확도반영) / 매출 / 수주건수 컬럼 추가
    deal_sql_column += `, deal_stage_cd
    , to_double(ifnull(sum(${s_origin}),0)) as origin
    , to_double(ifnull(sum(${s_rodr}),0)) as rodr
    , count(${s_rodr}) as cnt
    , to_double(ifnull(sum(${s_sale}),0)) as sale`

    // 수주금액별 컬럼에 수주금액별 수주 / 매출(확도반영) / 매출 / 수주건수 컬럼 추가
    rodr_sql_column += `, to_double(ifnull(sum(case when ${s_rodr} < 100000000 then ${s_rodr} else 0 end),0)) as rodr_less100mil
    , to_double(ifnull(sum(case when ${s_rodr} >= 100000000 and ${s_rodr} <500000000 then ${s_rodr} else 0 end),0)) as rodr_100mil_500mil
    , to_double(ifnull(sum(case when ${s_rodr} >= 500000000 and ${s_rodr} <1000000000 then ${s_rodr} else 0 end),0)) as rodr_500mil_1bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 1000000000 and ${s_rodr} <3000000000 then ${s_rodr} else 0 end),0)) as rodr_1bil_3bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 3000000000 and ${s_rodr} <5000000000 then ${s_rodr} else 0 end),0)) as rodr_3bil_5bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 5000000000 and ${s_rodr} <10000000000 then ${s_rodr} else 0 end),0)) as rodr_5bil_10bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 10000000000 then ${s_rodr} else 0 end),0)) as rodr_more10bil
    , to_double(ifnull(sum(${s_rodr}),0)) as rodr_total_data
    , to_double(ifnull(sum(case when ${s_rodr} < 100000000 then ${s_origin} else 0 end),0)) as origin_less100mil
    , to_double(ifnull(sum(case when ${s_rodr} >= 100000000 and ${s_rodr} <500000000 then ${s_origin} else 0 end),0)) as origin_100mil_500mil
    , to_double(ifnull(sum(case when ${s_rodr} >= 500000000 and ${s_rodr} <1000000000 then ${s_origin} else 0 end),0)) as origin_500mil_1bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 1000000000 and ${s_rodr} <3000000000 then ${s_origin} else 0 end),0)) as origin_1bil_3bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 3000000000 and ${s_rodr} <5000000000 then ${s_origin} else 0 end),0)) as origin_3bil_5bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 5000000000 and ${s_rodr} <10000000000 then ${s_origin} else 0 end),0)) as origin_5bil_10bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 10000000000 then ${s_origin} else 0 end),0)) as origin_more10bil
    , to_double(ifnull(sum(${s_origin}),0)) as origin_total_data
    , to_double(ifnull(sum(case when ${s_rodr} < 100000000 then 1 else 0 end),0)) as cnt_less100mil
    , to_double(ifnull(sum(case when ${s_rodr} >= 100000000 and ${s_rodr} <500000000 then 1 else 0 end),0)) as cnt_100mil_500mil
    , to_double(ifnull(sum(case when ${s_rodr} >= 500000000 and ${s_rodr} <1000000000 then 1 else 0 end),0)) as cnt_500mil_1bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 1000000000 and ${s_rodr} <3000000000 then 1 else 0 end),0)) as cnt_1bil_3bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 3000000000 and ${s_rodr} <5000000000 then 1 else 0 end),0)) as cnt_3bil_5bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 5000000000 and ${s_rodr} <10000000000 then 1 else 0 end),0)) as cnt_5bil_10bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 10000000000 then 1 else 0 end),0)) as cnt_more10bil
    , count(${s_rodr}) as cnt_total_data
    , to_double(ifnull(sum(case when ${s_rodr} < 100000000 then ${s_sale} else 0 end),0)) as sale_less100mil
    , to_double(ifnull(sum(case when ${s_rodr} >= 100000000 and ${s_rodr} <500000000 then ${s_sale} else 0 end),0)) as sale_100mil_500mil
    , to_double(ifnull(sum(case when ${s_rodr} >= 500000000 and ${s_rodr} <1000000000 then ${s_sale} else 0 end),0)) as sale_500mil_1bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 1000000000 and ${s_rodr} <3000000000 then ${s_sale} else 0 end),0)) as sale_1bil_3bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 3000000000 and ${s_rodr} <5000000000 then ${s_sale} else 0 end),0)) as sale_3bil_5bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 5000000000 and ${s_rodr} <10000000000 then ${s_sale} else 0 end),0)) as sale_5bil_10bil
    , to_double(ifnull(sum(case when ${s_rodr} >= 10000000000 then ${s_sale} else 0 end),0)) as sale_more10bil
    , to_double(ifnull(sum(${s_sale}),0)) as sale_total_data`

    let sql_groupBy = o_common[`${s_type}`]['groupBy']
    let sql_where = `pl.weekly_yn = false 
    and pl.year = '${year}' and pl.month ${month === '12' ? '>=' : '='} '${version_month}'
    and pl.deal_stage_cd in (${a_deal_stage_cd.map(code => `'${code}'`).join(', ')})`
    

    // 전사 (lv1_) 레벨 조회일 경우, 조직 정보가 없는 id 포함하도록, org_id 조건 없이 전체 aggregation
    if(org_level !== 'lv1'){
        sql_where += ` and pl.${org_col_nm} = '${org_id}'`
    }

    // s_type이 account일 경우 조직데이터 포함 조건 추가
    if(s_type === 'account'){
        let a_org = [...new Set(org_data.map(org => `'${org.ID}'`))].join(', ')
        sql_where += `and ${s_lv}_id in (${a_org})`
    }

    // s_type이 cstco일 경우 account 코드값 조건 추가
    if(s_type === 'cstco'){
        sql_where += `and biz_tp_account_cd = '${req.data.account_cd}'`
    }

    // 데이터 조회를 위한 sql
    let m_sql = `select ${m_sql_column} from pl_pipeline_view as pl where ${sql_where} group by ${sql_groupBy}`
    let deal_sql = `select ${deal_sql_column} from pl_pipeline_view as pl where ${sql_where} group by ${sql_groupBy}, deal_stage_cd`
    let rodr_sql = `select ${rodr_sql_column} from pl_pipeline_view as pl where ${sql_where} group by ${sql_groupBy}`

    // DB 쿼리 실행 (병렬) 
    const [month_data,deal_data,rodr_data, base_data] = await Promise.all([
        db.run(m_sql),
        db.run(deal_sql),
        db.run(rodr_sql),
        db.run(`${o_common[`${s_type}`]['sql']}`)
    ])
    
    // s_type에 따라 기준 데이터 및 key / name / order 컬럼 선택
    const s_key = o_common[`${s_type}`]['key'],
    s_name = o_common[`${s_type}`]['name'],
    s_order = o_common[`${s_type}`]['order'],
    s_type_nm = s_type === 'total' ? '매출(확도 반영)' : '매출';
    
    // 합계 데이터
    let o_total = {
        month:{
            order: { DISPLAY_ORDER: '0', ITEM_ORDER: 1, [`${s_name}`]: '합계', [`${s_key}`]: 'total', TYPE: '수주', TOTAL_DATA: 0 },
            origin: { DISPLAY_ORDER: '0', ITEM_ORDER: 2, [`${s_name}`]: '합계', [`${s_key}`]: 'total', TYPE: '매출', TOTAL_DATA: 0 },
            sale: { DISPLAY_ORDER: '0', ITEM_ORDER: 3, [`${s_name}`]: '합계', [`${s_key}`]: 'total', TYPE: s_type_nm, TOTAL_DATA: 0 },
            count: { DISPLAY_ORDER: '0', ITEM_ORDER: 4, [`${s_name}`]: '합계', [`${s_key}`]: 'total', TYPE: '건수', TOTAL_DATA: 0 },
        },
        deal:{
            order: { DISPLAY_ORDER: '0', ITEM_ORDER: 1, [`${s_name}`]: '합계', [`${s_key}`]: 'total', TYPE: '수주', TOTAL_DATA: 0 },
            origin: { DISPLAY_ORDER: '0', ITEM_ORDER: 2, [`${s_name}`]: '합계', [`${s_key}`]: 'total', TYPE: '매출', TOTAL_DATA: 0 },
            sale: { DISPLAY_ORDER: '0', ITEM_ORDER: 3, [`${s_name}`]: '합계', [`${s_key}`]: 'total', TYPE: s_type_nm, TOTAL_DATA: 0 },
            count: { DISPLAY_ORDER: '0', ITEM_ORDER: 4, [`${s_name}`]: '합계', [`${s_key}`]: 'total', TYPE: '건수', TOTAL_DATA: 0 },
        },
        rodr:{
            order: { DISPLAY_ORDER: '0', ITEM_ORDER: 1, [`${s_name}`]: '합계', [`${s_key}`]: 'total', TYPE: '수주', TOTAL_DATA: 0 },
            origin: { DISPLAY_ORDER: '0', ITEM_ORDER: 2, [`${s_name}`]: '합계', [`${s_key}`]: 'total', TYPE: '매출', TOTAL_DATA: 0 },
            sale: { DISPLAY_ORDER: '0', ITEM_ORDER: 3, [`${s_name}`]: '합계', [`${s_key}`]: 'total', TYPE: s_type_nm, TOTAL_DATA: 0 },
            count: { DISPLAY_ORDER: '0', ITEM_ORDER: 4, [`${s_name}`]: '합계', [`${s_key}`]: 'total', TYPE: '건수', TOTAL_DATA: 0 },
        }
    }
    
    let o_result = {
        month:{order: {},sale: {},origin: {},count: {}},
        deal:{order: {},sale: {},origin: {},count: {}},
        rodr:{order: {},sale: {},origin: {},count: {}}
    }
    
    if(s_type !== 'cstco'){
        base_data.forEach(base => {
            // base에 해당하는 월별, Deal Stage별, 수주금액별 데이터 filter
            let a_month = month_data.find(month => month[`${s_key}`] === base[`${s_key}`])
            let a_deal = deal_data.filter(deal => deal[`${s_key}`] === base[`${s_key}`])
            let a_rodr = rodr_data.find(rodr => rodr[`${s_key}`] === base[`${s_key}`])
    
            if(!o_result['month']['order'][`${base[`${s_key}`]}`]){
                o_result['month']['order'][`${base[`${s_key}`]}`] = {DISPLAY_ORDER: base[`${s_order}`], ITEM_ORDER: 1, [`${s_name}`]: base[`${s_name}`], [`${s_key}`]: base[`${s_key}`], TYPE: '수주', TOTAL_DATA: 0}
                o_result['month']['origin'][`${base[`${s_key}`]}`] = {DISPLAY_ORDER: base[`${s_order}`], ITEM_ORDER: 2, [`${s_name}`]: base[`${s_name}`], [`${s_key}`]: base[`${s_key}`], TYPE: '매출', TOTAL_DATA: 0}
                o_result['month']['sale'][`${base[`${s_key}`]}`] = {DISPLAY_ORDER: base[`${s_order}`], ITEM_ORDER: 3, [`${s_name}`]: base[`${s_name}`], [`${s_key}`]: base[`${s_key}`], TYPE: s_type_nm, TOTAL_DATA: 0}
                o_result['month']['count'][`${base[`${s_key}`]}`] = {DISPLAY_ORDER: base[`${s_order}`], ITEM_ORDER: 4, [`${s_name}`]: base[`${s_name}`], [`${s_key}`]: base[`${s_key}`], TYPE: '건수', TOTAL_DATA: 0}
    
                o_result['deal']['order'][`${base[`${s_key}`]}`] = {DISPLAY_ORDER: base[`${s_order}`], ITEM_ORDER: 1, [`${s_name}`]: base[`${s_name}`], [`${s_key}`]: base[`${s_key}`], TYPE: '수주', TOTAL_DATA: 0}
                o_result['deal']['origin'][`${base[`${s_key}`]}`] = {DISPLAY_ORDER: base[`${s_order}`], ITEM_ORDER: 2, [`${s_name}`]: base[`${s_name}`], [`${s_key}`]: base[`${s_key}`], TYPE: '매출', TOTAL_DATA: 0}
                o_result['deal']['sale'][`${base[`${s_key}`]}`] = {DISPLAY_ORDER: base[`${s_order}`], ITEM_ORDER: 3, [`${s_name}`]: base[`${s_name}`], [`${s_key}`]: base[`${s_key}`], TYPE: s_type_nm, TOTAL_DATA: 0}
                o_result['deal']['count'][`${base[`${s_key}`]}`] = {DISPLAY_ORDER: base[`${s_order}`], ITEM_ORDER: 4, [`${s_name}`]: base[`${s_name}`], [`${s_key}`]: base[`${s_key}`], TYPE: '건수', TOTAL_DATA: 0}
    
                o_result['rodr']['order'][`${base[`${s_key}`]}`] = {DISPLAY_ORDER: base[`${s_order}`], ITEM_ORDER: 1, [`${s_name}`]: base[`${s_name}`], [`${s_key}`]: base[`${s_key}`], TYPE: '수주', TOTAL_DATA: 0}
                o_result['rodr']['origin'][`${base[`${s_key}`]}`] = {DISPLAY_ORDER: base[`${s_order}`], ITEM_ORDER: 2, [`${s_name}`]: base[`${s_name}`], [`${s_key}`]: base[`${s_key}`], TYPE: '매출', TOTAL_DATA: 0}
                o_result['rodr']['sale'][`${base[`${s_key}`]}`] = {DISPLAY_ORDER: base[`${s_order}`], ITEM_ORDER: 3, [`${s_name}`]: base[`${s_name}`], [`${s_key}`]: base[`${s_key}`], TYPE: s_type_nm, TOTAL_DATA: 0}
                o_result['rodr']['count'][`${base[`${s_key}`]}`] = {DISPLAY_ORDER: base[`${s_order}`], ITEM_ORDER: 4, [`${s_name}`]: base[`${s_name}`], [`${s_key}`]: base[`${s_key}`], TYPE: '건수', TOTAL_DATA: 0}
            }
    
            // 조직 월별 데이터 추가 및 월별 합계 데이터 계산
            for(let i=12; i>=i_index; i--){
                const s_index = i.toString().padStart(2, '0')
                o_result['month']['order'][`${base[`${s_key}`]}`][`M_${s_index}_DATA`] = (a_month?.[`M_${i}_RODR`] ?? 0)
                o_result['month']['count'][`${base[`${s_key}`]}`][`M_${s_index}_DATA`] = (a_month?.[`M_${i}_CNT`] ?? 0)
                o_result['month']['origin'][`${base[`${s_key}`]}`][`M_${s_index}_DATA`] = (a_month?.[`M_${i}_ORIGIN`] ?? 0)
                o_result['month']['order'][`${base[`${s_key}`]}`][`TOTAL_DATA`] += (a_month?.[`M_${i}_RODR`] ?? 0)
                o_result['month']['count'][`${base[`${s_key}`]}`][`TOTAL_DATA`] += (a_month?.[`M_${i}_CNT`] ?? 0)
                o_result['month']['origin'][`${base[`${s_key}`]}`][`TOTAL_DATA`] += (a_month?.[`M_${i}_ORIGIN`] ?? 0)
                o_result['month']['sale'][`${base[`${s_key}`]}`][`M_${s_index}_DATA`] = (a_month?.[`M_${i}_SALE`] ?? 0)
                o_result['month']['sale'][`${base[`${s_key}`]}`][`TOTAL_DATA`] += (a_month?.[`M_${i}_SALE`] ?? 0)
                
                // 합계
                o_total['month']['order'][`M_${s_index}_DATA`] = (o_total['month']['order'][`M_${s_index}_DATA`] || 0) + (a_month?.[`M_${i}_RODR`] ?? 0)
                o_total['month']['count'][`M_${s_index}_DATA`] = (o_total['month']['count'][`M_${s_index}_DATA`] || 0) + (a_month?.[`M_${i}_CNT`] ?? 0)
                o_total['month']['origin'][`M_${s_index}_DATA`] = (o_total['month']['origin'][`M_${s_index}_DATA`] || 0) + (a_month?.[`M_${i}_ORIGIN`] ?? 0)
                o_total['month']['sale'][`M_${s_index}_DATA`] = (o_total['month']['sale'][`M_${s_index}_DATA`] || 0) + (a_month?.[`M_${i}_SALE`] ?? 0)
                o_total['month']['order'][`TOTAL_DATA`] += (a_month?.[`M_${i}_RODR`] ?? 0)
                o_total['month']['count'][`TOTAL_DATA`] += (a_month?.[`M_${i}_CNT`] ?? 0)
                o_total['month']['origin'][`TOTAL_DATA`] += (a_month?.[`M_${i}_ORIGIN`] ?? 0)
                o_total['month']['sale'][`TOTAL_DATA`] += (a_month?.[`M_${i}_SALE`] ?? 0)
            }
    
            // 조직 Deal Stage별 데이터 추가 및 Deal Stage별 합계 데이터 계산
            a_deal_stage_cd.forEach(code => {
                const filtered_data = a_deal.find(data => data.DEAL_STAGE_CD === code)
                let s_data_column = code.toUpperCase().replace('-', '_').replace(' ', '_') + '_DATA';
                o_result['deal']['order'][`${base[`${s_key}`]}`][`${s_data_column}`] = filtered_data?.[`RODR`] ?? 0
                o_result['deal']['count'][`${base[`${s_key}`]}`][`${s_data_column}`] = filtered_data?.[`CNT`] ?? 0
                o_result['deal']['origin'][`${base[`${s_key}`]}`][`${s_data_column}`] = filtered_data?.[`ORIGIN`] ?? 0
                o_result['deal']['sale'][`${base[`${s_key}`]}`][`${s_data_column}`] = filtered_data?.[`SALE`] ?? 0
                o_result['deal']['order'][`${base[`${s_key}`]}`][`TOTAL_DATA`] += (filtered_data?.[`RODR`] ?? 0)
                o_result['deal']['count'][`${base[`${s_key}`]}`][`TOTAL_DATA`] += (filtered_data?.[`CNT`] ?? 0)
                o_result['deal']['origin'][`${base[`${s_key}`]}`][`TOTAL_DATA`] += (filtered_data?.[`ORIGIN`] ?? 0)
                o_result['deal']['sale'][`${base[`${s_key}`]}`][`TOTAL_DATA`] += (filtered_data?.[`SALE`] ?? 0)
                
                // 합계
                o_total['deal']['order'][`${s_data_column}`] = (o_total['deal']['order'][`${s_data_column}`] || 0) + (filtered_data?.[`RODR`] ?? 0)
                o_total['deal']['count'][`${s_data_column}`] = (o_total['deal']['count'][`${s_data_column}`] || 0) + (filtered_data?.[`CNT`] ?? 0)
                o_total['deal']['origin'][`${s_data_column}`] = (o_total['deal']['origin'][`${s_data_column}`] || 0) + (filtered_data?.[`ORIGIN`] ?? 0)
                o_total['deal']['sale'][`${s_data_column}`] = (o_total['deal']['sale'][`${s_data_column}`] || 0) + (filtered_data?.[`SALE`] ?? 0)
                o_total['deal']['order'][`TOTAL_DATA`] += (filtered_data?.[`RODR`] ?? 0)
                o_total['deal']['count'][`TOTAL_DATA`] += (filtered_data?.[`CNT`] ?? 0)
                o_total['deal']['origin'][`TOTAL_DATA`] += (filtered_data?.[`ORIGIN`] ?? 0)
                o_total['deal']['sale'][`TOTAL_DATA`] += (filtered_data?.[`SALE`] ?? 0)
            })
    
            // 조직 수주금액별 데이터 추가 및 수주금액별 합계 데이터 계산
            a_rodr_key.forEach(key => {
                o_result['rodr']['order'][`${base[`${s_key}`]}`][`${key}`] = a_rodr?.[`RODR_${key}`] ?? 0
                o_result['rodr']['count'][`${base[`${s_key}`]}`][`${key}`] = a_rodr?.[`CNT_${key}`] ?? 0
                o_result['rodr']['origin'][`${base[`${s_key}`]}`][`${key}`] = a_rodr?.[`ORIGIN_${key}`] ?? 0
                o_result['rodr']['sale'][`${base[`${s_key}`]}`][`${key}`] = a_rodr?.[`SALE_${key}`] ?? 0
                
                // 합계
                o_total['rodr']['order'][`${key}`] = (o_total['rodr']['order'][`${key}`] || 0) + (a_rodr?.[`RODR_${key}`] ?? 0)
                o_total['rodr']['count'][`${key}`] = (o_total['rodr']['count'][`${key}`] || 0) + (a_rodr?.[`CNT_${key}`] ?? 0)
                o_total['rodr']['origin'][`${key}`] = (o_total['rodr']['origin'][`${key}`] || 0) + (a_rodr?.[`ORIGIN_${key}`] ?? 0)
                o_total['rodr']['sale'][`${key}`] = (o_total['rodr']['sale'][`${key}`] || 0) + (a_rodr?.[`SALE_${key}`] ?? 0)
            })
        })
    }else{
        // 멤버사 월별
        month_data.forEach(month => {
            let s_column_name = !!month[`${s_name}`] ? month[`${s_name}`] : `기타(${month[`${s_key}`]})`
    
            if(!o_result['month']['order'][`${month[`${s_key}`]}`]){
                o_result['month']['order'][`${month[`${s_key}`]}`] = {DISPLAY_ORDER: month[`${s_order}`], ITEM_ORDER: 1, [`${s_name}`]: s_column_name, [`${s_key}`]: month[`${s_key}`], TYPE: '수주', TOTAL_DATA: 0}
                o_result['month']['origin'][`${month[`${s_key}`]}`] = {DISPLAY_ORDER: month[`${s_order}`], ITEM_ORDER: 2, [`${s_name}`]: s_column_name, [`${s_key}`]: month[`${s_key}`], TYPE: '매출', TOTAL_DATA: 0}
                o_result['month']['sale'][`${month[`${s_key}`]}`] = {DISPLAY_ORDER: month[`${s_order}`], ITEM_ORDER: 3, [`${s_name}`]: s_column_name, [`${s_key}`]: month[`${s_key}`], TYPE: s_type_nm, TOTAL_DATA: 0}
                o_result['month']['count'][`${month[`${s_key}`]}`] = {DISPLAY_ORDER: month[`${s_order}`], ITEM_ORDER: 4, [`${s_name}`]: s_column_name, [`${s_key}`]: month[`${s_key}`], TYPE: '건수', TOTAL_DATA: 0}
            }
    
            // 멤버사 월별 데이터 추가 및 월별 합계 데이터 계산
            for(let i=12; i>=i_index; i--){
                const s_index = i.toString().padStart(2, '0')
                o_result['month']['order'][`${month[`${s_key}`]}`][`M_${s_index}_DATA`] = (month?.[`M_${i}_RODR`] ?? 0)
                o_result['month']['count'][`${month[`${s_key}`]}`][`M_${s_index}_DATA`] = (month?.[`M_${i}_CNT`] ?? 0)
                o_result['month']['origin'][`${month[`${s_key}`]}`][`M_${s_index}_DATA`] = (month?.[`M_${i}_ORIGIN`] ?? 0)
                o_result['month']['order'][`${month[`${s_key}`]}`][`TOTAL_DATA`] += (month?.[`M_${i}_RODR`] ?? 0)
                o_result['month']['count'][`${month[`${s_key}`]}`][`TOTAL_DATA`] += (month?.[`M_${i}_CNT`] ?? 0)
                o_result['month']['origin'][`${month[`${s_key}`]}`][`TOTAL_DATA`] += (month?.[`M_${i}_ORIGIN`] ?? 0)
                o_result['month']['sale'][`${month[`${s_key}`]}`][`M_${s_index}_DATA`] = (month?.[`M_${i}_SALE`] ?? 0)
                o_result['month']['sale'][`${month[`${s_key}`]}`][`TOTAL_DATA`] += (month?.[`M_${i}_SALE`] ?? 0)
            }
        })
        // 멤버사 Deal Stage별
        deal_data.forEach(deal => {
            let s_column_name = !!deal[`${s_name}`] ? deal[`${s_name}`] : `기타(${deal[`${s_key}`]})`
    
            if(!o_result['deal']['order'][`${deal[`${s_key}`]}`]){
                let a_deal = deal_data.filter(o_deal => o_deal[`${s_key}`] === deal[`${s_key}`])
                o_result['deal']['order'][`${deal[`${s_key}`]}`] = {DISPLAY_ORDER: deal[`${s_order}`], ITEM_ORDER: 1, [`${s_name}`]: s_column_name, [`${s_key}`]: deal[`${s_key}`], TYPE: '수주', TOTAL_DATA: 0}
                o_result['deal']['origin'][`${deal[`${s_key}`]}`] = {DISPLAY_ORDER: deal[`${s_order}`], ITEM_ORDER: 2, [`${s_name}`]: s_column_name, [`${s_key}`]: deal[`${s_key}`], TYPE: '매출', TOTAL_DATA: 0}
                o_result['deal']['sale'][`${deal[`${s_key}`]}`] = {DISPLAY_ORDER: deal[`${s_order}`], ITEM_ORDER: 3, [`${s_name}`]: s_column_name, [`${s_key}`]: deal[`${s_key}`], TYPE: s_type_nm, TOTAL_DATA: 0}
                o_result['deal']['count'][`${deal[`${s_key}`]}`] = {DISPLAY_ORDER: deal[`${s_order}`], ITEM_ORDER: 4, [`${s_name}`]: s_column_name, [`${s_key}`]: deal[`${s_key}`], TYPE: '건수', TOTAL_DATA: 0}

                // 멤버사 Deal Stage별 데이터 추가 및 Deal Stage별 합계 데이터 계산
                a_deal_stage_cd.forEach(code => {
                    const filtered_data = a_deal.find(data => data.DEAL_STAGE_CD === code)
                    let s_data_column = code.toUpperCase().replace('-', '_').replace(' ', '_') + '_DATA';
                    o_result['deal']['order'][`${deal[`${s_key}`]}`][`${s_data_column}`] = filtered_data?.[`RODR`] ?? 0
                    o_result['deal']['count'][`${deal[`${s_key}`]}`][`${s_data_column}`] = filtered_data?.[`CNT`] ?? 0
                    o_result['deal']['origin'][`${deal[`${s_key}`]}`][`${s_data_column}`] = filtered_data?.[`ORIGIN`] ?? 0
                    o_result['deal']['sale'][`${deal[`${s_key}`]}`][`${s_data_column}`] = filtered_data?.[`SALE`] ?? 0
                    o_result['deal']['order'][`${deal[`${s_key}`]}`][`TOTAL_DATA`] += (filtered_data?.[`RODR`] ?? 0)
                    o_result['deal']['count'][`${deal[`${s_key}`]}`][`TOTAL_DATA`] += (filtered_data?.[`CNT`] ?? 0)
                    o_result['deal']['origin'][`${deal[`${s_key}`]}`][`TOTAL_DATA`] += (filtered_data?.[`ORIGIN`] ?? 0)
                    o_result['deal']['sale'][`${deal[`${s_key}`]}`][`TOTAL_DATA`] += (filtered_data?.[`SALE`] ?? 0)
                })
            }

        })
        // 멤버사 수주금액별 
        rodr_data.forEach(rodr => {
            let s_column_name = !!rodr[`${s_name}`] ? rodr[`${s_name}`] : `기타(${rodr[`${s_key}`]})`
    
            if(!o_result['rodr']['order'][`${rodr[`${s_key}`]}`]){
                o_result['rodr']['order'][`${rodr[`${s_key}`]}`] = {DISPLAY_ORDER: rodr[`${s_order}`], ITEM_ORDER: 1, [`${s_name}`]: s_column_name, [`${s_key}`]: rodr[`${s_key}`], TYPE: '수주', TOTAL_DATA: 0}
                o_result['rodr']['origin'][`${rodr[`${s_key}`]}`] = {DISPLAY_ORDER: rodr[`${s_order}`], ITEM_ORDER: 2, [`${s_name}`]: s_column_name, [`${s_key}`]: rodr[`${s_key}`], TYPE: '매출', TOTAL_DATA: 0}
                o_result['rodr']['sale'][`${rodr[`${s_key}`]}`] = {DISPLAY_ORDER: rodr[`${s_order}`], ITEM_ORDER: 3, [`${s_name}`]: s_column_name, [`${s_key}`]: rodr[`${s_key}`], TYPE: s_type_nm, TOTAL_DATA: 0}
                o_result['rodr']['count'][`${rodr[`${s_key}`]}`] = {DISPLAY_ORDER: rodr[`${s_order}`], ITEM_ORDER: 4, [`${s_name}`]: s_column_name, [`${s_key}`]: rodr[`${s_key}`], TYPE: '건수', TOTAL_DATA: 0}
            }
    
            // 멤버사 수주금액별 데이터 추가 및 수주금액별 합계 데이터 계산
            a_rodr_key.forEach(key => {
                o_result['rodr']['order'][`${rodr[`${s_key}`]}`][`${key}`] = rodr?.[`RODR_${key}`] ?? 0
                o_result['rodr']['count'][`${rodr[`${s_key}`]}`][`${key}`] = rodr?.[`CNT_${key}`] ?? 0
                o_result['rodr']['origin'][`${rodr[`${s_key}`]}`][`${key}`] = rodr?.[`ORIGIN_${key}`] ?? 0
                o_result['rodr']['sale'][`${rodr[`${s_key}`]}`][`${key}`] = rodr?.[`SALE_${key}`] ?? 0
            })
        })
    }
    
    // 객체 데이터를 배열로 변경
    let a_month = [...Object.values(o_result['month']['order']), ...Object.values(o_result['month']['sale']), ...Object.values(o_result['month']['count'])],
        a_deal = [...Object.values(o_result['deal']['order']), ...Object.values(o_result['deal']['sale']), ...Object.values(o_result['deal']['count'])],
        a_rodr = [...Object.values(o_result['rodr']['order']), ...Object.values(o_result['rodr']['sale']), ...Object.values(o_result['rodr']['count'])]
    
    // s_type이 cstco일 경우 합계 데이터가 0인 데이터 제외
    if(s_type === 'cstco'){
        a_month = a_month.filter(month => month.TOTAL_DATA !== 0)
        a_deal = a_deal.filter(deal => deal.TOTAL_DATA !== 0)
        a_rodr = a_rodr.filter(rodr => rodr.TOTAL_DATA !== 0)
    }

    // 월별, Deal Stage별, 수주금액별 return 데이터 구성
    let base_result = base_data
    let month_result = a_month
    let deal_result = a_deal
    let rodr_result = a_rodr
    
    // s_type이 total(전사 Pipeline 상세)일 경우 매출(확도 반영) 추가
    if(s_type === 'total'){
        month_result.push(...Object.values(o_result['month']['origin']))
        deal_result.push(...Object.values(o_result['deal']['origin']))
        rodr_result.push(...Object.values(o_result['rodr']['origin']))
    }

    // org_level이 본부가 아니고, s_type이 cstco가 아닌 경우에만 합계 데이터 추가
    if((org_level !== 'hdqt' && s_type !== 'cstco') || s_type === 'account'){
        month_result.push(o_total['month']['order'],o_total['month']['sale'],o_total['month']['count'])
        deal_result.push(o_total['deal']['order'],o_total['deal']['sale'],o_total['deal']['count'])
        rodr_result.push(o_total['rodr']['order'],o_total['rodr']['sale'],o_total['rodr']['count'])

        // s_type이 total(전사 Pipeline 상세)일 경우 매출(확도 반영) 추가
        if(s_type === 'total'){
            month_result.push(o_total['month']['origin'])
            deal_result.push(o_total['deal']['origin'])
            rodr_result.push(o_total['rodr']['origin'])
        }
    }

    if(base_data.length>0){
        base_result = base_result.map(obj => {
            return Object.fromEntries(
                Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
            )
        })
    }else{
        base_result= []
    }
    
    if(month_data.length>0){
        month_result = month_result.map(obj => {
            return Object.fromEntries(
                Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
            )
        })
    }else{
        month_result= []
    }

    if(deal_data.length>0){
        deal_result = deal_result.map(obj => {
            return Object.fromEntries(
                Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
            )
        })
    }else{
        deal_result= []
    }

    if(rodr_data.length>0){
        rodr_result = rodr_result.map(obj => {
            return Object.fromEntries(
                Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
            )
        })
    }else{
        rodr_result= []
    }

    return {base:base_result,month: month_result, deal:deal_result, rodr:rodr_result}
}