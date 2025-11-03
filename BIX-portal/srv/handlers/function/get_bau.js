/**
 * BAU데이터 function 화
 * @param {Object} req
 * @param {Object} orgInfo 조직데이터
 * @param {String} s_type 조직정보가 사용되는 유형 (조직 - actual/forecast + _org, Account매출 - actual/forecast + _account)
 * @returns {Array}
 */
module.exports = async function (req, orgInfo, s_type) {
    // 결과값
    const aResult = []
    // cds 모듈을 통한 DB 커넥트
    const db = await cds.connect.to('db');

    // function 입력 파라미터
    const { year, month, org_id, org_tp } = req.data;
    const s_version_month = req.data.version_month;
    const last_year = (Number(year) - 1).toString();

    // 조직 데이터
    const org_type = orgInfo.org_tp
    const lv3_ccorg_cd = orgInfo.lv3_ccorg_cd;
    const org_level = orgInfo.org_level
    const org_ccorg_cd = orgInfo.org_ccorg_cd
    const org_col_nm = org_level + "_id"
    const b_org_level_check = s_type.includes('org') && ['lv1','lv2'].includes(org_level)

    // org_level에 따라 group by 를 위한 조직 레벨 설정
    const s_lv = !org_level.includes('lv') ? 'hdqt' : 'div',
          s_src_type = s_type.includes('account') ? 'WO' : 'WA'

    /**
     * org_id 파라미터 하위 조직 조회 컬럼 - 하위조직 id, 하위조직 name, org_order
     * 조건 - org_tag, 하위조직 id가 null이 아닌 것, org_id 파라미터
     */
    let org_column = `${s_lv}_id as org_id, ${s_lv}_name as org_name, max(org_order) as org_order, lv3_id, lv3_ccorg_cd, lv3_name`
    let org_where = `${s_lv}_id is not null and ${org_col_nm} = '${org_id}' and org_tag = '${req.data?.tag}'`
    let org_groupBy = `${s_lv}_id, ${s_lv}_name, lv3_id, lv3_ccorg_cd, lv3_name`

    // org_tp 파라미터의 값이 있을 경우 조건 추가
    if(!!org_tp){
        org_where += ` and org_tp = '${org_tp}'`
    }
    
    // 어떤view에서 조회할지를 위한 flag
    const b_account = (!['lv1','lv2'].includes(org_level) && ((org_type === 'hybrid' && lv3_ccorg_cd === '237100') || org_type === 'account'))  || org_tp === 'account' 

    // bd_n6_cd가 존재하는 데이터 추가 여부를 위한 flag
    // const b_bd_n6 = s_type.includes('account') && (['lv1','lv2'].includes(org_level) || org_ccorg_cd === '195200')

    // 조회 view 설정
    let s_view = b_account ? 'pl_wideview_account_bau_view' : 'pl_wideview_bau_view'

    // 조직데이터 호출 sql
    const org_sql = `select ${org_column} from common_org_full_level_view where ${org_where} group by ${org_groupBy}`

    // s_type에 따라 사용되는 컬럼명과 정렬 기준 sql작성
    const o_common = {
        org:{
            column: `${s_lv}_id as org_id, ${s_lv}_name as org_name`, 
            groupBy: `${s_lv}_id, ${s_lv}_name`, 
            key:'org_id', 
            name:'org_name', 
            order:'org_order',
            sql: org_sql
        },
        account:{
            column: `biz_tp_account_cd as account_cd`, 
            groupBy: `biz_tp_account_cd`, 
            key:'account_cd', 
            name:'account_nm', 
            order:'sort_order',
            sql:`select biz_tp_account_cd as account_cd, biz_tp_account_nm as account_nm, sort_order from common_account_view where tag = '${req.data?.tag}'`
        },
    }

    // 실적 매출/마진, 미확보 매출/마진, 자회사 매출/마진 컬럼 생성
    let a_actual_sale = [],
        a_actual_margin = [],
        a_forecast_sale = [],
        a_forecast_margin = [],
        a_sc_sale = [],
        a_sc_margin = [];

    for(let i = 1; i < 13; i++){
        if(i <= Number(month)){
            a_actual_sale.push(`sale_m${i}_amt`)
            a_actual_margin.push(`margin_m${i}_amt`)
        }else{
            a_forecast_sale.push(`sale_m${i}_amt`)
            a_forecast_margin.push(`margin_m${i}_amt`)
        }
        a_sc_sale.push(`sale_m${i}_amt`)
        a_sc_margin.push(`margin_m${i}_amt`)
    }
    
    let s_actual_sale = a_actual_sale.join(' + '),
        s_actual_margin = a_actual_margin.join(' + '),
        s_sc_sale = a_sc_sale.join(' + '),
        s_sc_margin = a_sc_margin.join(' + '),
        s_forecast_sale = month === '12' ? 0 : a_forecast_sale.join(' + '),
        s_forecast_margin = month === '12' ? 0 : a_forecast_margin.join(' + ');

    /**
     * 자회사 조회 컬럼
     * 연도, 월누계 매출/마진, 연간 매출/마진, 미확보 매출/마진, 연간합계 매출/마진
     * 조건 - src_type, 연도, 월 Account별일 경우 biz_tp_account_cd존재 유무
     */
    const sc_column = (s_type.includes('account') ? o_common[`${s_type.split('_')[1]}`]['column'] : `'sc' as org_id, '자회사' as org_name`) + `,
        year,
        '' as org_tp, ${b_org_level_check ? `'' as lv3_ccorg_cd,` : ''}
        to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_actual_sale} end),0)) as m_secured_sale,
        to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_actual_margin} end),0)) as m_secured_margin,
        to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_sc_sale} end),0)) as secured_sale,
        to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_sc_margin} end),0)) as secured_margin,
        to_double(ifnull(sum(case when src_type = 'D' then ${s_forecast_sale} else 0 end),0)) as not_secured_sale,
        to_double(ifnull(sum(case when src_type = 'D' then ${s_forecast_margin} else 0 end),0)) as not_secured_margin,
        to_double(ifnull(sum(case when src_type = 'D' then ${s_forecast_sale} else ${s_sc_sale} end),0)) as forecast_sale,
        to_double(ifnull(sum(case when src_type = 'D' then ${s_forecast_margin} else ${s_sc_margin} end),0)) as forecast_margin
    `
    const sc_where = `
        src_type <> '${s_src_type}' 
        and (
            year = '${last_year}' 
            or (year = '${year}' and month ${month === '12' ? '>=' : '='} '${s_version_month}')
        )`
        + (s_type.includes('account') ? ` and ifnull(length(biz_tp_account_cd),0) > 0` : ``)
    const sc_groupBy = s_type.includes('account') ? o_common[`${s_type.split('_')[1]}`]['groupBy']+', year' : `year`
    
    // pl 호출 컬럼
    const pl_column = o_common[`${s_type.split('_')[1]}`]['column'] + `,
        year,
        org_tp, ${b_org_level_check ? `lv3_ccorg_cd,` : ''}
        to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_actual_sale} end),0)) as m_secured_sale,
        to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_actual_margin} end),0)) as m_secured_margin,
        to_double(ifnull(sum(case when src_type = 'D' then 0 else sale_year_amt end),0)) as secured_sale,
        to_double(ifnull(sum(case when src_type = 'D' then 0 else margin_year_amt end),0)) as secured_margin,
        to_double(ifnull(sum(case when src_type = 'D' then sfdc_sale_year_amt else 0 end),0)) as not_secured_sale,
        to_double(ifnull(sum(case when src_type = 'D' then sfdc_margin_year_amt else 0 end),0)) as not_secured_margin,
        to_double(ifnull(sum(case when src_type = 'D' then sfdc_sale_year_amt else sale_year_amt end),0)) as forecast_sale,
        to_double(ifnull(sum(case when src_type = 'D' then sfdc_margin_year_amt else margin_year_amt end),0)) as forecast_margin
    `
    const pl_where = sc_where + (org_level === 'lv1' ? `` : ` and ${org_col_nm} = '${org_id}'`)
        // + (s_type.includes('account') ? ` and ifnull(length(bd_n6_cd),0) = 0` : ``)
    const pl_groupBy = o_common[`${s_type.split('_')[1]}`]['groupBy'] + `, year, org_tp` + (b_org_level_check ? `, lv3_ccorg_cd` : '')

    /**
     * 기타데이터 호출 컬럼
     * 조직레벨이 1,2레벨이고 Biz조직으로 조회 시 추가
     * account_view를 생성 시 제외되는 데이터
     */
    const etc_column = (s_type.includes('account') ? `'sc' as account_cd` : `'sc' as org_id, '자회사' as org_name`) + `,
        year,
        '' as org_tp, ${b_org_level_check ? `'' as lv3_ccorg_cd,` : ''}
        to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_actual_sale} end),0)) as m_secured_sale,
        to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_actual_margin} end),0)) as m_secured_margin,
        to_double(ifnull(sum(case when src_type = 'D' then 0 else sale_year_amt end),0)) as secured_sale,
        to_double(ifnull(sum(case when src_type = 'D' then 0 else margin_year_amt end),0)) as secured_margin,
        to_double(ifnull(sum(case when src_type = 'D' then sfdc_sale_year_amt else 0 end),0)) as not_secured_sale,
        to_double(ifnull(sum(case when src_type = 'D' then sfdc_margin_year_amt else 0 end),0)) as not_secured_margin,
        to_double(ifnull(sum(case when src_type = 'D' then sfdc_sale_year_amt else sale_year_amt end),0)) as forecast_sale,
        to_double(ifnull(sum(case when src_type = 'D' then sfdc_margin_year_amt else margin_year_amt end),0)) as forecast_margin
    `

    const etc_where = `
    ${org_col_nm} ='${org_id}' 
    and (
        rodr_div_ccorg_cd in (select ccorg_cd from common_org_type where org_tp <> 'account') 
        or rodr_div_ccorg_cd is null
    ) and (
        rodr_lv3_ccorg_cd <> '237100' 
        or rodr_lv3_ccorg_cd is null
    ) and src_type <> 'WA'
    and (
        year = '${last_year}' 
        or (year = '${year}' and month ${month === '12' ? '>=' : '='} '${s_version_month}')
    )`

    // 호출 데이터별 sql 생성
    const pl_sql = `select ${pl_column} from ${s_view} where ${pl_where} group by ${pl_groupBy}`,
          sc_sql = `select ${sc_column} from sc_pl_wideview_view where ${sc_where} group by ${sc_groupBy}`,
          etc_sql = `select ${etc_column} from pl_wideview_bau_view where ${etc_where} group by year`;
        //   ,
        //   bd_n6_sql = `select 
        //         ${sc_column} 
        //     from pl_wideview_bau_view 
        //     where 
        //         src_type <> '${s_src_type}'
        //         and (year = '${last_year}' or (year = '${year}' and month ${month === '12' ? '>=' : '='} '${s_version_month}'))
        //         and length(bd_n6_cd) > 0
        //         and ifnull(length(biz_tp_account_cd),0) > 0
        //     group by 
        //         ${sc_groupBy}`;

    const convert_column = 'biz_tp_account_cd as account_cd' + (s_type.includes('actual') ? `, 
            to_double(ifnull(sum(${s_actual_sale}),0)) as m_secured_sale,
            to_double(ifnull(sum(${s_sc_sale}),0)) as secured_sale
            ` : `, 
            to_double(ifnull(sum(${s_sc_sale}),0)) as forecast_sale,
            to_double(ifnull(sum(${s_sc_sale}),0)) as secured_sale
            `)

    let convert_where = `year = '2024'`;
    //lv1, lv2 이거나, lv3가 cco(237100)일 경우 rodr_ccorg_cd에서 조직 값을, 이외의 경우 sale_ccorg_cd에서 조직 값을 가져옴
    if((org_level === 'lv1' || org_level === 'lv2') || lv3_ccorg_cd === '237100'){
        convert_where += `and rodr_ccorg_cd <> ''`;
    }else{
        convert_where += `and sale_ccorg_cd <> ''`;
    }
    convert_where += org_level === 'lv1' ? '' : ` and ${org_level}_ccorg_cd = '${org_ccorg_cd}'`;

    const convert_sql = `select '2024' as year, ${convert_column} from pl_account_convert_view where ${convert_where} group by biz_tp_account_cd`;
    
    const dt_column = 'biz_tp_account_cd as account_cd' + (s_type.includes('actual') ? `, 
            to_double(ifnull(sum(case when src_type <> 'D' then ${s_actual_sale} else 0 end),0)) as m_secured_sale,
            to_double(ifnull(sum(case when src_type <> 'D' then ${s_sc_sale} else 0 end),0)) as secured_sale
            ` : `, 
            to_double(ifnull(sum(case when src_type <> 'D' then ${s_sc_sale} else 0 end),0)) as forecast_sale,
            to_double(ifnull(sum(case when src_type <> 'D' then ${s_sc_sale} else 0 end),0)) as secured_sale
            `)

    const last_dt_sql = `select 
                '2024' as year,
                ${dt_column} 
            from ${b_account ? 'pl_wideview_account_dt_view' : 'pl_wideview_dt_view'} 
            where 
                src_type <> 'WO'${org_level !== 'lv1' ? ` and ${org_col_nm} = '${org_id}'` : ``}
                and year = '2024' 
            group by biz_tp_account_cd
        `
    
    const s_last_dt_column = s_type.includes('actual') ? `m_secured_sale` : `forecast_sale`
    
    const last_pl_sql = `with dt as (
        ${last_dt_sql}
    ),
    convert as (
        ${convert_sql}
    )
    select	
        'last' as type,
        '2024' as year,
        acc.biz_tp_account_cd as account_cd,
        ifnull(con.secured_sale,0) - ifnull(dt.secured_sale,0) AS secured_sale,
        ifnull(con.${s_last_dt_column},0) - ifnull(dt.${s_last_dt_column},0) AS ${s_last_dt_column}
    FROM common_account_view AS acc
    LEFT JOIN dt AS dt
        ON dt.account_cd = acc.biz_tp_account_cd
    LEFT JOIN convert AS con
        ON con.account_cd = acc.biz_tp_account_cd
    `

    /**
     * pl데이터에 필요한 sub query를 추가하여 sql작성
     * 조직 레벨이 1,2레벨일 경우 자회사 데이터 추가
     * 조직 레벨이 1,2레벨이고 org_tp가 account일 경우 기타 데이터 추가
     */
    const end_sql = `
        with pl as (
            ${pl_sql}
        )${['lv1','lv2'].includes(org_level) ? `,
        sc as (
            ${sc_sql}
        )` : ``}${['lv1','lv2'].includes(org_level) && org_tp === 'account' ? `,
        etc as (
            ${etc_sql}
        )` : ``}
        select 'pl' as type, * from pl
        ${['lv1','lv2'].includes(org_level) ? `union all
            select 'sc' as type, * from sc` : ``}
        ${['lv1','lv2'].includes(org_level) && org_tp === 'account' ? `union all
            select 'etc' as type, * from etc` : ``}
    `

    // 데이터 병렬 호출
    let [data,last_data,base_data] = await Promise.all([
        db.run(end_sql),
        db.run(last_pl_sql),
        db.run(o_common[`${s_type.split('_')[1]}`]['sql'])
    ])
    
    // sql로 리턴되는 데이터는 key값이 대문자로 return 되기 때문에 소문자로 변경
    if(data.length>0){
        data = data.map(obj => {
            return Object.fromEntries(
                Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
            )
        })
    }
    if(last_data.length>0){
        last_data = last_data.map(obj => {
            return Object.fromEntries(
                Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
            )
        })
    }
    if(base_data.length>0){
        base_data = base_data.map(obj => {
            return Object.fromEntries(
                Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
            )
        })
    }

    // 데이터 type에 따라 filter
    let pl_data = data.filter(data => data.type === 'pl'),
        sc_data = data.filter(data => data.type === 'sc'),
        etc_data = data.filter(data => data.type === 'etc');

    // 조회 조직이 1,2레벨이고, org_tp가 delivery인지 확인하기 위한 flag
    const b_delivery = org_tp === 'delivery' && (['lv1','lv2'].includes(org_level))
    
    // o_common에서 정의해놓은 데이터 가져오기
    const s_key = o_common[`${s_type.split('_')[1]}`]['key'],
          s_name = o_common[`${s_type.split('_')[1]}`]['name'],
          s_order = o_common[`${s_type.split('_')[1]}`]['order'];

    let a_etc_pl = [], a_pl = [];

    // s_type에 따라서 데이터 기타 데이터 filter
    if(s_type.includes('account')){
        a_pl = [...pl_data, ...sc_data]
    }else{
        a_etc_pl = b_delivery ? pl_data.filter(pl => (!pl.org_id && !pl.lv3_ccorg_cd) || pl.org_tp !== 'delivery') : pl_data.filter(pl => !pl.org_id)
        a_pl = ['lv1','lv2'].includes(org_level) ? pl_data.filter(pl => !!pl.org_id || !!pl.lv3_ccorg_cd) : pl_data.filter(pl => !!pl.org_id)
    }
    
    const total_data = [...pl_data]
    
    // 조직 레벨이 1,2레벨일 경우 추가되는 데이터 추가 (자회사, 기타데이터)
    if(['lv1','lv2'].includes(org_level)){
        if(!!(sc_data?.length ?? 0)) {
            total_data.push(...sc_data)
        }
        if(org_tp === 'account') {
            a_etc_pl.push(...etc_data)
            total_data.push(...etc_data)
        }
    }
    
    // 데이터 연도에 따라 filter
    let curr_total = total_data.filter(pl => pl.year === year),
        last_total = total_data.filter(pl => pl.year === last_year),
        curr_pl = a_pl.filter(pl => pl.year === year),
        last_pl = a_pl.filter(pl => pl.year === last_year),
        curr_etc = a_etc_pl.filter(etc => etc.year === year),
        last_etc = a_etc_pl.filter(etc => etc.year === last_year),
        curr_sc = sc_data.filter(sc => sc.year === year),
        last_sc = sc_data.filter(sc => sc.year === last_year);

    if(s_type.includes('account')){
        if(last_year === '2024'){
            last_total = [...last_data]
            last_pl = [...last_data]
            if(['lv1','lv2'].includes(org_level)){
                if(!!(last_sc?.length ?? 0)) {
                    last_total.push(...last_sc)
                    last_pl.push(...last_sc)
                }
            }
        }
        if(year === '2024'){
            curr_total = [...last_data]
            curr_pl = [...last_data]
            last_total = []
            last_pl = []
            if(['lv1','lv2'].includes(org_level)){
                if(!!(sc_data?.length ?? 0)) {
                    curr_total.push(...curr_sc)
                    curr_pl.push(...curr_sc)
                }
            }
        }
    }
    
        // curr_bd_n6 = bd_n6_data.filter(bd_n6 => bd_n6.year === year),
        // last_bd_n6 = bd_n6_data.filter(bd_n6 => bd_n6.year === last_year);

    // b_bd_n6가 존재할 경우 bd_n6_cd가 존재하는 데이터 추가
    // if(b_bd_n6){
    //     curr_total.push(...curr_bd_n6)
    //     last_total.push(...last_bd_n6)
    // }

    // s_type과 조직레벨에 따라 합계 명칭 설정
    const s_total = !s_type.includes('account') && ['lv1','lv2'].includes(org_level) ? org_tp === 'account' ? 'Biz 합계' : 'Service 합계' : '합계';
    
    let o_total = {}, o_etc = {}, o_sc = {}, o_result = {};

    // 합계 데이터 
    o_total['sale'] = { display_order: 0, item_order: 1, type: "매출", [s_name]: s_total, [s_key]: 'total' };
    o_total['sale']['m_secured'] = curr_total.reduce((sum,data) => sum += (data?.m_secured_sale ?? 0), 0)
    o_total['sale']['secured_value'] = curr_total.reduce((sum,data) => sum += (data?.secured_sale ?? 0), 0)
    o_total['sale']['not_secured_value'] = curr_total.reduce((sum,data) => sum += (data?.not_secured_sale ?? 0), 0)
    o_total['sale']['forecast_value'] = curr_total.reduce((sum,data) => sum += (data?.forecast_sale ?? 0), 0)
    o_total['sale']['last_m_secured'] = last_total.reduce((sum,data) => sum += (data?.m_secured_sale ?? 0), 0)
    o_total['sale']['last_forecast'] = last_total.reduce((sum,data) => sum += (data?.forecast_sale ?? 0), 0)
    o_total['sale']['last_secured'] = last_total.reduce((sum,data) => sum += (data?.secured_sale ?? 0), 0)
    o_total['sale']['yoy'] = o_total['sale']['forecast_value'] - o_total['sale']['last_forecast']
    
    // 데이터 존재 여부를 확인하기 위한 flag
    let actual_data_check = o_total['sale']['m_secured'] + o_total['sale']['last_m_secured']
    let forecast_data_check = o_total['sale']['forecast_value'] + o_total['sale']['last_forecast']

    // 조직별 데이터일 경우 마진, 마진율 추가
    if(s_type.includes('org')){
        o_total['margin'] = { display_order: 0, item_order: 2, type: "마진", [s_name]: s_total, [s_key]: 'total' };
        o_total['margin']['m_secured'] = curr_total.reduce((sum,data) => sum += (data?.m_secured_margin ?? 0), 0)
        o_total['margin']['secured_value'] = curr_total.reduce((sum,data) => sum += (data?.secured_margin ?? 0), 0)
        o_total['margin']['not_secured_value'] = curr_total.reduce((sum,data) => sum += (data?.not_secured_margin ?? 0), 0)
        o_total['margin']['forecast_value'] = curr_total.reduce((sum,data) => sum += (data?.forecast_margin ?? 0), 0)
        o_total['margin']['last_m_secured'] = last_total.reduce((sum,data) => sum += (data?.m_secured_margin ?? 0), 0)
        o_total['margin']['last_forecast'] = last_total.reduce((sum,data) => sum += (data?.forecast_margin ?? 0), 0)
        o_total['margin']['last_secured'] = last_total.reduce((sum,data) => sum += (data?.secured_margin ?? 0), 0)
        o_total['margin']['yoy'] = o_total['margin']['forecast_value'] - o_total['margin']['last_forecast']
    
        actual_data_check += o_total['margin']['m_secured'] + o_total['margin']['last_m_secured']
        forecast_data_check += o_total['margin']['forecast_value'] + o_total['margin']['last_forecast']

        o_total['margin_rate'] = { display_order: 0, item_order: 3, type: "마진율", [s_name]: s_total, [s_key]: 'total' };
        o_total['margin_rate']['m_secured'] = !o_total['sale']['m_secured'] ? 0 : o_total['margin']['m_secured']/o_total['sale']['m_secured']
        o_total['margin_rate']['secured_value'] = !o_total['sale']['secured_value'] ? 0 : o_total['margin']['secured_value']/o_total['sale']['secured_value']
        o_total['margin_rate']['not_secured_value'] = !o_total['sale']['not_secured_value'] ? 0 : o_total['margin']['not_secured_value']/o_total['sale']['not_secured_value']
        o_total['margin_rate']['forecast_value'] = !o_total['sale']['forecast_value'] ? 0 : o_total['margin']['forecast_value']/o_total['sale']['forecast_value']
        o_total['margin_rate']['last_m_secured'] = !o_total['sale']['last_m_secured'] ? 0 : o_total['margin']['last_m_secured']/o_total['sale']['last_m_secured']
        o_total['margin_rate']['last_forecast'] = !o_total['sale']['last_forecast'] ? 0 : o_total['margin']['last_forecast']/o_total['sale']['last_forecast']
        o_total['margin_rate']['last_secured'] = !o_total['sale']['last_secured'] ? 0 : o_total['margin']['last_secured']/o_total['sale']['last_secured']
        o_total['margin_rate']['yoy'] = o_total['margin_rate']['forecast_value'] - o_total['margin_rate']['last_forecast']
    }

    // 자회사 데이터
    o_sc['sale'] = { display_order: pl_data.length, item_order: 1, type: "매출", [s_name]: '자회사', [s_key]: 'sc' };
    o_sc['sale']['m_secured'] = curr_sc.reduce((sum,data) => sum += (data?.m_secured_sale ?? 0), 0)
    o_sc['sale']['secured_value'] = curr_sc.reduce((sum,data) => sum += (data?.secured_sale ?? 0), 0)
    o_sc['sale']['not_secured_value'] = curr_sc.reduce((sum,data) => sum += (data?.not_secured_sale ?? 0), 0)
    o_sc['sale']['forecast_value'] = curr_sc.reduce((sum,data) => sum += (data?.forecast_sale ?? 0), 0)
    o_sc['sale']['last_m_secured'] = last_sc.reduce((sum,data) => sum += (data?.m_secured_sale ?? 0), 0)
    o_sc['sale']['last_forecast'] = last_sc.reduce((sum,data) => sum += (data?.forecast_sale ?? 0), 0)
    o_sc['sale']['last_secured'] = last_sc.reduce((sum,data) => sum += (data?.secured_sale ?? 0), 0)
    o_sc['sale']['yoy'] = o_sc['sale']['forecast_value'] - o_sc['sale']['last_forecast']

    // 조직별 데이터일 경우 마진 추가
    if(s_type.includes('org')){
        o_sc['margin'] = { display_order: pl_data.length, item_order: 2, type: "마진", [s_name]: '자회사', [s_key]: 'sc' };
        o_sc['margin']['m_secured'] = curr_sc.reduce((sum,data) => sum += (data?.m_secured_margin ?? 0), 0)
        o_sc['margin']['secured_value'] = curr_sc.reduce((sum,data) => sum += (data?.secured_margin ?? 0), 0)
        o_sc['margin']['not_secured_value'] = curr_sc.reduce((sum,data) => sum += (data?.not_secured_margin ?? 0), 0)
        o_sc['margin']['forecast_value'] = curr_sc.reduce((sum,data) => sum += (data?.forecast_margin ?? 0), 0)
        o_sc['margin']['last_m_secured'] = last_sc.reduce((sum,data) => sum += (data?.m_secured_margin ?? 0), 0)
        o_sc['margin']['last_forecast'] = last_sc.reduce((sum,data) => sum += (data?.forecast_margin ?? 0), 0)
        o_sc['margin']['last_secured'] = last_sc.reduce((sum,data) => sum += (data?.secured_margin ?? 0), 0)
        o_sc['margin']['yoy'] = o_sc['margin']['forecast_value'] - o_sc['margin']['last_forecast']
    }

    // 조직별 데이터일 경우 기타 데이터 매출, 마진 추가
    if(s_type.includes('org')){
        o_etc['sale'] = { display_order: (pl_data.length + 1), item_order: 1, type: "매출", [s_name]: '기타', [s_key]: 'etc' };
        o_etc['sale']['m_secured'] = curr_etc.reduce((sum,data) => sum += (data?.m_secured_sale ?? 0), 0)
        o_etc['sale']['secured_value'] = curr_etc.reduce((sum,data) => sum += (data?.secured_sale ?? 0), 0)
        o_etc['sale']['not_secured_value'] = curr_etc.reduce((sum,data) => sum += (data?.not_secured_sale ?? 0), 0)
        o_etc['sale']['forecast_value'] = curr_etc.reduce((sum,data) => sum += (data?.forecast_sale ?? 0), 0)
        o_etc['sale']['last_m_secured'] = last_etc.reduce((sum,data) => sum += (data?.m_secured_sale ?? 0), 0)
        o_etc['sale']['last_forecast'] = last_etc.reduce((sum,data) => sum += (data?.forecast_sale ?? 0), 0)
        o_etc['sale']['last_secured'] = last_etc.reduce((sum,data) => sum += (data?.secured_sale ?? 0), 0)
        o_etc['sale']['yoy'] = o_etc['sale']['forecast_value'] - o_etc['sale']['last_forecast']

        o_etc['margin'] = { display_order: (pl_data.length + 1), item_order: 2, type: "마진", [s_name]: '기타', [s_key]: 'etc' };
        o_etc['margin']['m_secured'] = curr_etc.reduce((sum,data) => sum += (data?.m_secured_margin ?? 0), 0)
        o_etc['margin']['secured_value'] = curr_etc.reduce((sum,data) => sum += (data?.secured_margin ?? 0), 0)
        o_etc['margin']['not_secured_value'] = curr_etc.reduce((sum,data) => sum += (data?.not_secured_margin ?? 0), 0)
        o_etc['margin']['forecast_value'] = curr_etc.reduce((sum,data) => sum += (data?.forecast_margin ?? 0), 0)
        o_etc['margin']['last_m_secured'] = last_etc.reduce((sum,data) => sum += (data?.m_secured_margin ?? 0), 0)
        o_etc['margin']['last_forecast'] = last_etc.reduce((sum,data) => sum += (data?.forecast_margin ?? 0), 0)
        o_etc['margin']['last_secured'] = last_etc.reduce((sum,data) => sum += (data?.secured_margin ?? 0), 0)
        o_etc['margin']['yoy'] = o_etc['margin']['forecast_value'] - o_etc['margin']['last_forecast']
    }
    
    // 데이터를 정렬 기준에 따라서 분류
    base_data.forEach(base => {
        // 조직별이고, 해당 조직의 3레벨 ERP Cost Center가 610000 (Ackerton Partners)일 경우 Ackerton Partners로 나타냄
        if(b_org_level_check && base.lv3_ccorg_cd === '610000'){
            if(!o_result[`${base['lv3_id']}_sale`]){
                const o_lv3_curr_pl = curr_pl.filter(pl => pl.lv3_ccorg_cd === '610000'),
                      o_lv3_last_pl = last_pl.filter(pl => pl.lv3_ccorg_cd === '610000');

                o_result[`${base['lv3_id']}_sale`] = { display_order: base[`${s_order}`], item_order: 1, type: "매출", [s_name]: base[`lv3_name`], [s_key]: base['lv3_id']};
                o_result[`${base['lv3_id']}_sale`]['m_secured'] = o_lv3_curr_pl.reduce((sum,data) => sum += (data?.m_secured_sale ?? 0), 0)
                o_result[`${base['lv3_id']}_sale`]['secured_value'] = o_lv3_curr_pl.reduce((sum,data) => sum += (data?.secured_sale ?? 0), 0)
                o_result[`${base['lv3_id']}_sale`]['not_secured_value'] = o_lv3_curr_pl.reduce((sum,data) => sum += (data?.not_secured_sale ?? 0), 0)
                o_result[`${base['lv3_id']}_sale`]['forecast_value'] = o_lv3_curr_pl.reduce((sum,data) => sum += (data?.forecast_sale ?? 0), 0)
                o_result[`${base['lv3_id']}_sale`]['last_m_secured'] = o_lv3_last_pl.reduce((sum,data) => sum += (data?.m_secured_sale ?? 0), 0)
                o_result[`${base['lv3_id']}_sale`]['last_forecast'] = o_lv3_last_pl.reduce((sum,data) => sum += (data?.forecast_sale ?? 0), 0)
                o_result[`${base['lv3_id']}_sale`]['last_secured'] = o_lv3_last_pl.reduce((sum,data) => sum += (data?.secured_sale ?? 0), 0)
                o_result[`${base['lv3_id']}_sale`]['yoy'] = o_result[`${base['lv3_id']}_sale`]['forecast_value'] - o_result[`${base['lv3_id']}_sale`]['last_forecast']
                
                o_result[`${base['lv3_id']}_margin`] = { "display_order": base[`${s_order}`], "item_order": 2, "type": "마진", [s_name]: base[`lv3_name`], [s_key]: base['lv3_id'] };
                o_result[`${base['lv3_id']}_margin`]['m_secured'] = o_lv3_curr_pl.reduce((sum,data) => sum += (data?.m_secured_margin ?? 0), 0)
                o_result[`${base['lv3_id']}_margin`]['secured_value'] = o_lv3_curr_pl.reduce((sum,data) => sum += (data?.secured_margin ?? 0), 0)
                o_result[`${base['lv3_id']}_margin`]['not_secured_value'] = o_lv3_curr_pl.reduce((sum,data) => sum += (data?.not_secured_margin ?? 0), 0)
                o_result[`${base['lv3_id']}_margin`]['forecast_value'] = o_lv3_curr_pl.reduce((sum,data) => sum += (data?.forecast_margin ?? 0), 0)
                o_result[`${base['lv3_id']}_margin`]['last_m_secured'] = o_lv3_last_pl.reduce((sum,data) => sum += (data?.m_secured_margin ?? 0), 0)
                o_result[`${base['lv3_id']}_margin`]['last_forecast'] = o_lv3_last_pl.reduce((sum,data) => sum += (data?.forecast_margin ?? 0), 0)
                o_result[`${base['lv3_id']}_margin`]['last_secured'] = o_lv3_last_pl.reduce((sum,data) => sum += (data?.secured_margin ?? 0), 0)
                o_result[`${base['lv3_id']}_margin`]['yoy'] = o_result[`${base['lv3_id']}_margin`]['forecast_value'] - o_result[`${base['lv3_id']}_margin`]['last_forecast']

                o_result[`${base['lv3_id']}_margin_rate`] = { "display_order": base[`${s_order}`], "item_order": 3, "type": "마진율", [s_name]: base[`lv3_name`], [s_key]: base['lv3_id'] };
                o_result[`${base['lv3_id']}_margin_rate`]['m_secured'] = !o_result[`${base['lv3_id']}_sale`]['m_secured'] ? 0 : (o_result[`${base['lv3_id']}_margin`]['m_secured']/o_result[`${base['lv3_id']}_sale`]['m_secured'])
                o_result[`${base['lv3_id']}_margin_rate`]['secured_value'] = !o_result[`${base['lv3_id']}_sale`]['secured_value'] ? 0 : (o_result[`${base['lv3_id']}_margin`]['secured_value']/o_result[`${base['lv3_id']}_sale`]['secured_value'])
                o_result[`${base['lv3_id']}_margin_rate`]['not_secured_value'] = !o_result[`${base['lv3_id']}_sale`]['not_secured_value'] ? 0 : (o_result[`${base['lv3_id']}_margin`]['not_secured_value']/o_result[`${base['lv3_id']}_sale`]['not_secured_value'])
                o_result[`${base['lv3_id']}_margin_rate`]['forecast_value'] = !o_result[`${base['lv3_id']}_sale`]['forecast_value'] ? 0 : (o_result[`${base['lv3_id']}_margin`]['forecast_value']/o_result[`${base['lv3_id']}_sale`]['forecast_value'])
                o_result[`${base['lv3_id']}_margin_rate`]['last_m_secured'] = !o_result[`${base['lv3_id']}_sale`]['last_m_secured'] ? 0 : (o_result[`${base['lv3_id']}_margin`]['last_m_secured']/o_result[`${base['lv3_id']}_sale`]['last_m_secured'])
                o_result[`${base['lv3_id']}_margin_rate`]['last_forecast'] = !o_result[`${base['lv3_id']}_sale`]['last_forecast'] ? 0 : (o_result[`${base['lv3_id']}_margin`]['last_forecast']/o_result[`${base['lv3_id']}_sale`]['last_forecast'])
                o_result[`${base['lv3_id']}_margin_rate`]['last_secured'] = !o_result[`${base['lv3_id']}_sale`]['last_secured'] ? 0 : (o_result[`${base['lv3_id']}_margin`]['last_secured']/o_result[`${base['lv3_id']}_sale`]['last_secured'])
                o_result[`${base['lv3_id']}_margin_rate`]['yoy'] = o_result[`${base['lv3_id']}_margin_rate`]['forecast_value'] - o_result[`${base['lv3_id']}_margin_rate`]['last_forecast']
            }
        }else{
            if(!o_result[`${base[`${s_key}`]}_sale`]){
                const o_curr_pl = curr_pl.filter(pl => pl[`${s_key}`] === base[`${s_key}`]),
                      o_last_pl = last_pl.filter(pl => pl[`${s_key}`] === base[`${s_key}`]);
    
                o_result[`${base[`${s_key}`]}_sale`] = { display_order: base[`${s_order}`], item_order: 1, type: "매출", [s_name]: base[`${s_name}`], [s_key]: base[`${s_key}`]};
                o_result[`${base[`${s_key}`]}_sale`]['m_secured'] = o_curr_pl.reduce((sum,data) => sum += (data?.m_secured_sale ?? 0), 0)
                o_result[`${base[`${s_key}`]}_sale`]['secured_value'] = o_curr_pl.reduce((sum,data) => sum += (data?.secured_sale ?? 0), 0)
                o_result[`${base[`${s_key}`]}_sale`]['not_secured_value'] = o_curr_pl.reduce((sum,data) => sum += (data?.not_secured_sale ?? 0), 0)
                o_result[`${base[`${s_key}`]}_sale`]['forecast_value'] = o_curr_pl.reduce((sum,data) => sum += (data?.forecast_sale ?? 0), 0)
                o_result[`${base[`${s_key}`]}_sale`]['last_m_secured'] = o_last_pl.reduce((sum,data) => sum += (data?.m_secured_sale ?? 0), 0)
                o_result[`${base[`${s_key}`]}_sale`]['last_forecast'] = o_last_pl.reduce((sum,data) => sum += (data?.forecast_sale ?? 0), 0)
                o_result[`${base[`${s_key}`]}_sale`]['last_secured'] = o_last_pl.reduce((sum,data) => sum += (data?.secured_sale ?? 0), 0)

                // b_bd_n6가 true이고, biz_tp_account_cd가 EX_CLOUD일 경우 bd_n6_cd데이터 추가
                // if(b_bd_n6 && base[`${s_key}`] === 'EX_CLOUD'){
                //     o_result[`${base[`${s_key}`]}_sale`]['m_secured'] += curr_bd_n6.reduce((sum,data) => sum += (data?.m_secured_sale ?? 0), 0)
                //     o_result[`${base[`${s_key}`]}_sale`]['secured_value'] += curr_bd_n6.reduce((sum,data) => sum += (data?.secured_sale ?? 0), 0)
                //     o_result[`${base[`${s_key}`]}_sale`]['not_secured_value'] += curr_bd_n6.reduce((sum,data) => sum += (data?.not_secured_sale ?? 0), 0)
                //     o_result[`${base[`${s_key}`]}_sale`]['forecast_value'] += curr_bd_n6.reduce((sum,data) => sum += (data?.forecast_sale ?? 0), 0)
                //     o_result[`${base[`${s_key}`]}_sale`]['last_m_secured'] += last_bd_n6.reduce((sum,data) => sum += (data?.m_secured_sale ?? 0), 0)
                //     o_result[`${base[`${s_key}`]}_sale`]['last_forecast'] += last_bd_n6.reduce((sum,data) => sum += (data?.forecast_sale ?? 0), 0)
                //     o_result[`${base[`${s_key}`]}_sale`]['last_secured'] += last_bd_n6.reduce((sum,data) => sum += (data?.secured_sale ?? 0), 0)
                // }

                o_result[`${base[`${s_key}`]}_sale`]['yoy'] = o_result[`${base[`${s_key}`]}_sale`]['forecast_value'] - o_result[`${base[`${s_key}`]}_sale`]['last_forecast']
                
                // 조직별일 경우 마진, 마진율 추가
                if(s_type.includes('org')){
                    o_result[`${base[`${s_key}`]}_margin`] = { "display_order": base[`${s_order}`], "item_order": 2, "type": "마진", [s_name]: base[`${s_name}`], [s_key]: base[`${s_key}`] };
                    o_result[`${base[`${s_key}`]}_margin`]['m_secured'] = o_curr_pl.reduce((sum,data) => sum += (data?.m_secured_margin ?? 0), 0)
                    o_result[`${base[`${s_key}`]}_margin`]['secured_value'] = o_curr_pl.reduce((sum,data) => sum += (data?.secured_margin ?? 0), 0)
                    o_result[`${base[`${s_key}`]}_margin`]['not_secured_value'] = o_curr_pl.reduce((sum,data) => sum += (data?.not_secured_margin ?? 0), 0)
                    o_result[`${base[`${s_key}`]}_margin`]['forecast_value'] = o_curr_pl.reduce((sum,data) => sum += (data?.forecast_margin ?? 0), 0)
                    o_result[`${base[`${s_key}`]}_margin`]['last_m_secured'] = o_last_pl.reduce((sum,data) => sum += (data?.m_secured_margin ?? 0), 0)
                    o_result[`${base[`${s_key}`]}_margin`]['last_forecast'] = o_last_pl.reduce((sum,data) => sum += (data?.forecast_margin ?? 0), 0)
                    o_result[`${base[`${s_key}`]}_margin`]['last_secured'] = o_last_pl.reduce((sum,data) => sum += (data?.secured_margin ?? 0), 0)
                    o_result[`${base[`${s_key}`]}_margin`]['yoy'] = o_result[`${base[`${s_key}`]}_margin`]['forecast_value'] - o_result[`${base[`${s_key}`]}_margin`]['last_forecast']
    
                    o_result[`${base[`${s_key}`]}_margin_rate`] = { "display_order": base[`${s_order}`], "item_order": 3, "type": "마진율", [s_name]: base[`${s_name}`], [s_key]: base[`${s_key}`] };
                    o_result[`${base[`${s_key}`]}_margin_rate`]['m_secured'] = !o_result[`${base[`${s_key}`]}_sale`]['m_secured'] ? 0 : (o_result[`${base[`${s_key}`]}_margin`]['m_secured']/o_result[`${base[`${s_key}`]}_sale`]['m_secured'])
                    o_result[`${base[`${s_key}`]}_margin_rate`]['secured_value'] = !o_result[`${base[`${s_key}`]}_sale`]['secured_value'] ? 0 : (o_result[`${base[`${s_key}`]}_margin`]['secured_value']/o_result[`${base[`${s_key}`]}_sale`]['secured_value'])
                    o_result[`${base[`${s_key}`]}_margin_rate`]['not_secured_value'] = !o_result[`${base[`${s_key}`]}_sale`]['not_secured_value'] ? 0 : (o_result[`${base[`${s_key}`]}_margin`]['not_secured_value']/o_result[`${base[`${s_key}`]}_sale`]['not_secured_value'])
                    o_result[`${base[`${s_key}`]}_margin_rate`]['forecast_value'] = !o_result[`${base[`${s_key}`]}_sale`]['forecast_value'] ? 0 : (o_result[`${base[`${s_key}`]}_margin`]['forecast_value']/o_result[`${base[`${s_key}`]}_sale`]['forecast_value'])
                    o_result[`${base[`${s_key}`]}_margin_rate`]['last_m_secured'] = !o_result[`${base[`${s_key}`]}_sale`]['last_m_secured'] ? 0 : (o_result[`${base[`${s_key}`]}_margin`]['last_m_secured']/o_result[`${base[`${s_key}`]}_sale`]['last_m_secured'])
                    o_result[`${base[`${s_key}`]}_margin_rate`]['last_forecast'] = !o_result[`${base[`${s_key}`]}_sale`]['last_forecast'] ? 0 : (o_result[`${base[`${s_key}`]}_margin`]['last_forecast']/o_result[`${base[`${s_key}`]}_sale`]['last_forecast'])
                    o_result[`${base[`${s_key}`]}_margin_rate`]['last_secured'] = !o_result[`${base[`${s_key}`]}_sale`]['last_secured'] ? 0 : (o_result[`${base[`${s_key}`]}_margin`]['last_secured']/o_result[`${base[`${s_key}`]}_sale`]['last_secured'])
                    o_result[`${base[`${s_key}`]}_margin_rate`]['yoy'] = o_result[`${base[`${s_key}`]}_margin_rate`]['forecast_value'] - o_result[`${base[`${s_key}`]}_margin_rate`]['last_forecast']
                }
            }
        }
    })

    // 실적 PL이고, actual_data_check가 false일 경우 빈 배열 return
    if(s_type.includes('actual') && !actual_data_check){
        return []
    }

    // 추정 PL이고, forecast_data_check가 false일 경우 빈 배열 return
    if(s_type.includes('forecast') && !forecast_data_check){
        return []
    }

    // 객체데이터를 배열로 변경
    const a_total = Object.values(o_total),
          a_result = Object.values(o_result),
          a_sc = Object.values(o_sc),
          a_etc = Object.values(o_etc);
    
    // Account별 이거나, 조직레벨이 본부가 아닐경우 합계 추가
    if(s_type.includes('account') || org_level !== 'hdqt'){
        aResult.push(...a_total)
    }

    aResult.push(...a_result)

    // 조직 레벨이 1,2레벨이고, 자회사 데이터가 존재할 경우 자회사 데이터 추가
    if(b_org_level_check && (curr_sc.length > 0 || last_sc.length>0)){
        aResult.push(...a_sc)
    }

    // 조직별이고, 기타데이터가 존재할경우 기타데이터 추가
    if(s_type.includes('org') && (curr_etc.length > 0 || last_etc.length>0)){
        aResult.push(...a_etc)
    }

    return aResult
}