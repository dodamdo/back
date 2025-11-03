/**
 * @param {String} year 검색연도
 * @param {String} month 검색월
 * @param {Object} orgInfo 조직데이터
 * @param {String} s_type 조직정보가 사용되는 유형 (실적PL actual, 실적 디테일-actual_detail, 추정PL forecast)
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

    // 공통 조회 조건
    const s_child_level = ['div','hdqt'].includes(org_level) ? 'hdqt' : 'div';
    const b_check_top_level = ['lv1','lv2'].includes(org_level)

    // view 설정
    const s_pl_view = 'pl_wideview_org_view';
    const s_pl_account_view = 'pl_wideview_account_org_view';
    const s_sga_view = 'sga_wideview_view';
    const s_rsp_view = 'rsp_wideview_view';
    let s_pl_view_select = s_pl_view;
    if((org_level !== 'lv1' || org_level !== 'lv2') && lv3_ccorg_cd === '237100'){
        s_pl_view_select = s_pl_account_view;
    }
    
    
    // where 설정
    // month에 따라서 year, month조건 변경
    let date_where = `(year = '${last_year}' or (year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'))`;
    let common_where = (!s_type.includes('detail') ? `` : `${date_where} and `) + (org_level !== 'lv1' ? `${org_col_nm} = '${org_ccorg_cd}' and ` : ``)

    let s_pl_where = common_where + `(lv3_ccorg_cd <> '610000' or lv3_ccorg_cd is null)`;
    let s_sga_where = common_where + `(lv3_ccorg_cd <> '610000' or lv3_ccorg_cd is null)` + (b_check_top_level && !s_type.includes('detail') ? `` : ` and (is_total_cc <> true)`);
    let s_rsp_where = common_where + `(lv3_ccorg_cd <> '610000' or lv3_ccorg_cd is null)`;

    let s_group_by = `year` + (s_type.includes('detail') ? `, lv3_ccorg_cd, org_tp, ${s_child_level}_ccorg_cd, ${s_child_level}_name` : ``),
        s_column = (s_type.includes('detail') ? `lv3_ccorg_cd, org_tp, ${s_child_level}_ccorg_cd as ccorg_cd, ${s_child_level}_name as name, ` : ``);

    // 컬럼 설정
    let s_pl_column = s_column;
    let s_sga_column = s_column;
    let s_rsp_column = s_column;
    let sc_sga_column = (s_type.includes('detail') ? `'' as lv3_ccorg_cd, '' as org_tp, '' as ccorg_cd, '' as name, ` : ``);
    let sc_pl_column = (s_type.includes('detail') ? `'' as lv3_ccorg_cd, '' as org_tp, '' as ccorg_cd, '' as name, ` : ``);
    

    // 추가할 컬럼 작성
    const a_secured_margin_column = [];
    const a_secured_margin_total_column = [];
    const a_secured_forecast_margin_column = [];
    const a_sga_column = [];
    const a_sc_sga_column = [];
    const a_sc_sga_total_column = [];
    const a_rsp_rohc_labor_column = [];
    const a_rsp_rohc_labor_column_total = [];
    for (let i = 1; i <= 12; i++) {
        if (i <= Number(month)) {
            a_secured_margin_column.push(`margin_m${i}_amt`);
            a_sga_column.push(`labor_m${i}_amt+exp_m${i}_amt+iv_m${i}_amt`);
            a_sc_sga_column.push(`exp_m${i}_amt+labor_m${i}_amt`)
            a_rsp_rohc_labor_column.push(`rohc_labor_m${i}_amt`);
        }else{
            a_secured_forecast_margin_column.push(`margin_m${i}_amt`);
        }
        a_secured_margin_total_column.push(`margin_m${i}_amt`);
        a_sc_sga_total_column.push(`exp_m${i}_amt+labor_m${i}_amt`)
        a_rsp_rohc_labor_column_total.push(`rohc_labor_m${i}_amt`);
    }
    const s_secured_margin_column = a_secured_margin_column.join('+');
    const s_sga_col = a_sga_column.join('+');
    const s_sc_sga_column = a_sc_sga_column.join('+');
    const s_rsp_rohc_labor_column = a_rsp_rohc_labor_column.join('+');

    const s_secured_forecast_margin_column = Number(month) === 12 ? 0 : a_secured_forecast_margin_column.join('+');
    
    const s_rsp_rohc_labor_column_total = a_rsp_rohc_labor_column_total.join('+');
    const s_secured_margin_total_column = a_secured_margin_total_column.join('+');
    const s_sc_sga_total_column = a_sc_sga_total_column.join('+');

    if(s_type.includes('actual')){
        s_pl_column += `to_double(ifnull(sum(${s_secured_margin_column}),0)) as SECURED_AMT`;//실적 마진
        s_sga_column += `to_double(ifnull(sum(${s_sga_col}),0)) as SECURED_AMT`;//실적 sga
        s_rsp_column += `to_double(ifnull(sum(${s_rsp_rohc_labor_column}),0)) as SECURED_AMT`;//실적 인건비
        sc_sga_column += `to_double(ifnull(sum(${s_sc_sga_column}),0)) as SECURED_AMT`;//자회사 실적 sga
        sc_pl_column += `to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_secured_margin_column} end),0)) as SECURED_AMT`;//자회사 실적 마진
    }else if(s_type.includes('forecast')){
        s_pl_column += `to_double(ifnull(sum(sfdc_margin_year_amt),0)) as NOT_SECURED_AMT
        , to_double(ifnull(sum(margin_year_amt + sfdc_margin_year_amt),0)) as FORECAST_AMT`;//미확보 마진, 연간합계 마진
        s_sga_column += `0 as NOT_SECURED_AMT, to_double(ifnull(sum(labor_year_amt + iv_year_amt + exp_year_amt),0)) as FORECAST_AMT`;//연간합계 sga
        s_rsp_column += `0 as NOT_SECURED_AMT, to_double(ifnull(sum(${s_rsp_rohc_labor_column_total}),0)) as FORECAST_AMT`;//연간합계 인건비
        sc_sga_column += `0 as NOT_SECURED_AMT, to_double(ifnull(sum(${s_sc_sga_total_column}),0)) as FORECAST_AMT`;//자회사 연간합계 sga
        sc_pl_column += `to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_margin_column} else 0 end),0)) as NOT_SECURED_AMT
        , to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_margin_column} else ${s_secured_margin_total_column} end),0)) as FORECAST_AMT`;//자회사 미확보 마진, 연간합계 마진
    }

    if(!s_type.includes('detail')){
        s_pl_column += `, to_double(ifnull(sum(margin_year_amt),0)) as SECURED_TOTAL_AMT`;//1~12월 실적 마진
        s_sga_column += `, to_double(ifnull(sum(labor_year_amt + iv_year_amt + exp_year_amt),0)) as SECURED_TOTAL_AMT`;//1~12월 실적 sga
        s_rsp_column += `, to_double(ifnull(sum(${s_rsp_rohc_labor_column_total}),0)) as SECURED_TOTAL_AMT`;//1~12월 실적 인건비
        sc_sga_column += `, to_double(ifnull(sum(${s_sc_sga_total_column}),0)) as SECURED_TOTAL_AMT`;//자회사 1~12월 실적 sga
        sc_pl_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_secured_margin_total_column} end),0)) as SECURED_TOTAL_AMT`;//자회사 1~12월 실적 마진

        let sql;
        
        const s_curr_forecast = b_check_top_level ? `(curr_pl.FORECAST_AMT + curr_sc_pl.FORECAST_AMT) - (curr_sga.FORECAST_AMT + curr_sc_sga.FORECAST_AMT)` : `curr_pl.FORECAST_AMT - curr_sga.FORECAST_AMT`,
              s_curr_total = b_check_top_level ? `(curr_pl.SECURED_TOTAL_AMT + curr_sc_pl.SECURED_TOTAL_AMT) - (curr_sga.SECURED_TOTAL_AMT + curr_sc_sga.SECURED_TOTAL_AMT)` : `curr_pl.SECURED_TOTAL_AMT - curr_sga.SECURED_TOTAL_AMT`,
              s_curr_not_secured = b_check_top_level ? `(curr_pl.NOT_SECURED_AMT + curr_sc_pl.NOT_SECURED_AMT) - (curr_sga.NOT_SECURED_AMT + curr_sc_sga.NOT_SECURED_AMT)` : `curr_pl.NOT_SECURED_AMT - curr_sga.NOT_SECURED_AMT`,
              s_curr_secured = b_check_top_level ? `(curr_pl.SECURED_AMT + curr_sc_pl.SECURED_AMT) - (curr_sga.SECURED_AMT + curr_sc_sga.SECURED_AMT)` : `curr_pl.SECURED_AMT - curr_sga.SECURED_AMT`,
              s_last_forecast = b_check_top_level ? `(last_pl.FORECAST_AMT + last_sc_pl.FORECAST_AMT) - (last_sga.FORECAST_AMT + last_sc_sga.FORECAST_AMT)` : `last_pl.FORECAST_AMT - last_sga.FORECAST_AMT`,
              s_last_total = b_check_top_level ? `(last_pl.SECURED_TOTAL_AMT + last_sc_pl.SECURED_TOTAL_AMT) - (last_sga.SECURED_TOTAL_AMT + last_sc_sga.SECURED_TOTAL_AMT)` : `last_pl.SECURED_TOTAL_AMT - last_sga.SECURED_TOTAL_AMT`,
              s_last_secured = b_check_top_level ? `(last_pl.SECURED_AMT + last_sc_pl.SECURED_AMT) - (last_sga.SECURED_AMT + last_sc_sga.SECURED_AMT)` : `last_pl.SECURED_AMT - last_sga.SECURED_AMT`;

        if(s_type === 'actual'){
            sql = `with curr_pl as (
                select ${s_pl_column} from ${s_pl_view_select} where ${s_pl_where} and year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
            ),
            curr_sga as (
                select ${s_sga_column} from ${s_sga_view} where ${s_sga_where} and year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
            ),
            curr_rsp as (
                select ${s_rsp_column} from ${s_rsp_view} where ${s_rsp_where} and year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
            ),
            last_pl as (
                select ${s_pl_column} from ${s_pl_view_select} where ${s_pl_where} and year = '${last_year}'
            ),
            last_sga as (
                select ${s_sga_column} from ${s_sga_view} where ${s_sga_where} and year = '${last_year}'
            ),
            last_rsp as (
                select ${s_rsp_column} from ${s_rsp_view} where ${s_rsp_where} and year = '${last_year}'
            )${b_check_top_level ? `,
            curr_sc_pl as (
                select ${sc_pl_column} from sc_pl_wideview_view where year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
            ),
            curr_sc_sga as (
                select ${sc_sga_column} from sc_wideview_view where year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
            ),
            last_sc_pl as (
                select ${sc_pl_column} from sc_pl_wideview_view where year = '${last_year}'
            ),
            last_sc_sga as (
                select ${sc_sga_column} from sc_wideview_view where year = '${last_year}'
            )` : ``},
            rohc as (
                select 
                    to_double((${s_curr_secured})/nullif(curr_rsp.SECURED_AMT,0)) AS CURR_SECURED_ROHC_AMT,
                    to_double((${s_last_total})/nullif(curr_rsp.SECURED_TOTAL_AMT,0)) AS CURR_SECURED_TOTAL_ROHC_AMT,
                    to_double((${s_last_secured})/nullif(last_rsp.SECURED_AMT,0)) AS LAST_SECURED_ROHC_AMT,
                    to_double((${s_last_total})/nullif(last_rsp.SECURED_TOTAL_AMT,0)) AS LAST_TARGET_ROHC
                from curr_pl as curr_pl
                cross join curr_sga
                cross join curr_rsp
                cross join last_pl
                cross join last_sga
                cross join last_rsp
                ${b_check_top_level ? `cross join curr_sc_pl
                cross join curr_sc_sga
                cross join last_sc_pl
                cross join last_sc_sga` : ``}
            )
            select * from rohc`
        }else{
            sql = `with curr_pl as (
                select ${s_pl_column} from ${s_pl_view_select} where ${s_pl_where} and year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
            ),
            curr_sga as (
                select ${s_sga_column} from ${s_sga_view} where ${s_sga_where} and year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
            ),
            curr_rsp as (
                select ${s_rsp_column} from ${s_rsp_view} where ${s_rsp_where} and year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
            ),
            last_pl as (
                select ${s_pl_column} from ${s_pl_view_select} where ${s_pl_where} and year = '${last_year}'
            ),
            last_sga as (
                select ${s_sga_column} from ${s_sga_view} where ${s_sga_where} and year = '${last_year}'
            ),
            last_rsp as (
                select ${s_rsp_column} from ${s_rsp_view} where ${s_rsp_where} and year = '${last_year}'
            )${b_check_top_level ? `,
            curr_sc_pl as (
                select ${sc_pl_column} from sc_pl_wideview_view where year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
            ),
            curr_sc_sga as (
                select ${sc_sga_column} from sc_wideview_view where year = '${year}' and month ${month === 12 ? '>=' : '='} '${s_version_month}'
            ),
            last_sc_pl as (
                select ${sc_pl_column} from sc_pl_wideview_view where year = '${last_year}'
            ),
            last_sc_sga as (
                select ${sc_sga_column} from sc_wideview_view where year = '${last_year}'
            )` : ``},
            rohc as (
                select 
                    to_double((${s_curr_forecast})/nullif(curr_rsp.FORECAST_AMT,0)) AS CURR_FORECAST_ROHC_AMT,
                    to_double((${s_curr_total})/nullif(curr_rsp.SECURED_TOTAL_AMT,0)) AS CURR_SECURED_TOTAL_ROHC_AMT,
                    to_double((${s_curr_not_secured})/nullif(curr_rsp.FORECAST_AMT,0)) AS CURR_NOT_SECURED_ROHC_AMT,
                    to_double((${s_last_forecast})/nullif(last_rsp.FORECAST_AMT,0)) AS LAST_FORECAST_ROHC_AMT
                from curr_pl as curr_pl
                cross join curr_sga
                cross join curr_rsp
                cross join last_pl
                cross join last_sga
                cross join last_rsp
                ${b_check_top_level ? `cross join curr_sc_pl
                cross join curr_sc_sga
                cross join last_sc_pl
                cross join last_sc_sga` : ``}
            )
            select * from rohc`
        }
        const master_data = await db.run(sql)
        
        return master_data
    }else{
        // sql 생성
        const pl_sql = `select year, ${s_pl_column} from ${s_pl_view_select} where ${s_pl_where} group by ${s_group_by}`;
        const sga_sql = `select year, ${s_sga_column} from ${s_sga_view} where ${s_sga_where} group by ${s_group_by}`;
        const rsp_sql = `select year, ${s_rsp_column} from ${s_rsp_view} where ${s_rsp_where} group by ${s_group_by}`;
        const sc_sga_sql = `select year, ${sc_sga_column} from sc_wideview_view where ${date_where} group by year`;
        const sc_pl_sql = `select year, ${sc_pl_column} from sc_pl_wideview_view where ${date_where} group by year`;
        const pl_account_sql = `select year, ${s_pl_column} from ${s_pl_account_view} where ${s_pl_where} and ${s_child_level}_ccorg_cd is not null group by ${s_group_by}`;
    
        let data_sql = `
            with pl as (${pl_sql}),
            sga as (${sga_sql}),
            rsp as (${rsp_sql})${b_check_top_level ? `,
            account as (${pl_account_sql}),
            sc_sga as (${sc_sga_sql}),
            sc_pl as (${sc_pl_sql})` : ``}
            select 'pl' as type, * from pl
            union all
            select 'sga' as type, * from sga
            union all
            select 'rsp' as type, * from rsp
            ${b_check_top_level ? `union all
            select 'account' as type, * from account
            union all
            select 'sga' as type, * from sc_sga
            union all
            select 'pl' as type, * from sc_pl` : ``}
            `

        // sql 실행
        const data = await db.run(data_sql);
        
        let a_pl_data = data.filter(data => data.TYPE === 'pl'),
            a_sga_data = data.filter(data => data.TYPE === 'sga'),
            a_rsp_data = data.filter(data => data.TYPE === 'rsp'),
            a_pl_account_data = data.filter(data => data.TYPE === 'account');

        //rohc 및 공헌이익 계산 function
        function create_rohc(data){
            data.CURR_SECURED_CONTRIBUTION_AMT = (data?.CURR_SECURED_MARGIN_AMT ?? 0) - (data?.CURR_SECURED_SGA_AMT ?? 0);
            data.LAST_SECURED_CONTRIBUTION_AMT = (data?.LAST_SECURED_MARGIN_AMT ?? 0) - (data?.LAST_SECURED_SGA_AMT ?? 0);
            data.CURR_SECURED_ROHC_AMT = (data?.CURR_SECURED_RSP_AMT ?? 0) === 0 ? 0 : (data?.CURR_SECURED_CONTRIBUTION_AMT ?? 0) / data.CURR_SECURED_RSP_AMT;
            data.LAST_SECURED_ROHC_AMT = (data?.LAST_SECURED_RSP_AMT ?? 0) === 0 ? 0 : (data?.LAST_SECURED_CONTRIBUTION_AMT ?? 0) / data.LAST_SECURED_RSP_AMT;
        }

        // 데이터 가공 전 function
        function call_create_data(object, data, type, data_type, total){
            let sub_total = o_service_total_data;
            if(type === 'biz'){
                sub_total = o_biz_total_data;
            }
            if(!total){
                if(!object[data['CCORG_CD']]){
                    object[data['CCORG_CD']] = {ccorg_cd:data['CCORG_CD'], name:data['NAME'],
                        CURR_SECURED_MARGIN_AMT:0, CURR_SECURED_SGA_AMT:0, CURR_SECURED_RSP_AMT:0, 
                        LAST_SECURED_MARGIN_AMT:0, LAST_SECURED_SGA_AMT:0, LAST_SECURED_RSP_AMT:0}
                };
            }
            if(data.YEAR === year){
                if(!total){
                    create_data(object[data['CCORG_CD']], data, 'CURR', data_type);
                    create_data(sub_total, data, 'CURR', data_type);
                }else{
                    create_data(object, data, 'CURR', data_type);
                }
            }else if(data.YEAR === last_year){
                if(!total){
                    create_data(object[data['CCORG_CD']], data, 'LAST', data_type);
                    create_data(sub_total, data, 'LAST', data_type);
                }else{
                    create_data(object, data, 'LAST', data_type);
                }
            }
        }

        // 데이터 가공 function
        function create_data(object, data, year, data_type){
            object[`${year}_SECURED_${data_type}_AMT`] += (data?.[`SECURED_AMT`] ?? 0);
        }

        // total 베이스 데이터
        const o_total_data = {ccorg_cd:'total', name:'total',
            CURR_SECURED_MARGIN_AMT:0, CURR_SECURED_SGA_AMT:0, CURR_SECURED_RSP_AMT:0, 
            LAST_SECURED_MARGIN_AMT:0, LAST_SECURED_SGA_AMT:0, LAST_SECURED_RSP_AMT:0};
        const o_biz_total_data = {ccorg_cd:'biz_total', name:'biz_total',
            CURR_SECURED_MARGIN_AMT:0, CURR_SECURED_SGA_AMT:0, CURR_SECURED_RSP_AMT:0, 
            LAST_SECURED_MARGIN_AMT:0, LAST_SECURED_SGA_AMT:0, LAST_SECURED_RSP_AMT:0};
        const o_service_total_data = {ccorg_cd:'service_total', name:'service_total',
            CURR_SECURED_MARGIN_AMT:0, CURR_SECURED_SGA_AMT:0, CURR_SECURED_RSP_AMT:0, 
            LAST_SECURED_MARGIN_AMT:0, LAST_SECURED_SGA_AMT:0, LAST_SECURED_RSP_AMT:0};

        // 데이터 정리
        const o_rohc_data = {};
        if((a_pl_data?.length ?? 0)>0){
            let s_type = 'service';
            if(s_pl_view_select === s_pl_account_view){
                s_type = 'biz'
            }
            a_pl_data.forEach(data=>{
                //lv1, lv2 일 경우
                if(b_check_top_level){
                    //cco 하위 제외, staff 조직인 전략기획부분, 기업문화부문 제외
                    if(data.LV3_CCORG_CD !== '237100' && data.CCORG_CD && !['110100', '110600'].includes(data.CCORG_CD)){
                        call_create_data(o_rohc_data, data, 'service', 'MARGIN');
                    }
                    //lv1, lv2 에서만 사용하는 전체 합계를 구하기 위한 function 호출
                    call_create_data(o_total_data, data, 'service', 'MARGIN', 'total');
                //lv1, lv2 가 아닐 경우
                }else{
                    call_create_data(o_rohc_data, data, s_type, 'MARGIN');
                }
            })
        }

        //1,2레벨 검색시 a_pl_account_data데이터가 있을 경우 데이터 작성. biz 데이터를 추가하기 위함.
        if((a_pl_account_data?.length ?? 0)>0){
            a_pl_account_data.forEach(data=>{
                call_create_data(o_rohc_data, data, 'biz', 'MARGIN');
            })
        }

        // sga 데이터 정리
        if((a_sga_data?.length ?? 0)>0){
            a_sga_data.forEach(data=>{
                // lv1, lv2일 경우
                if(b_check_top_level){
                    //데이터가 cco 하위일 경우 biz 처리
                    let s_type = 'service';
                    if(data.LV3_CCORG_CD === '237100'){
                        s_type = 'biz'
                        if(data.CCORG_CD){
                            call_create_data(o_rohc_data, data, s_type, 'SGA');
                        }
                    }else{
                        //cco 하위가 아닐 경우, staff 조직인 전략기획부분, 기업문화부문 제외
                        if(data.CCORG_CD && !['110100', '110600'].includes(data.CCORG_CD)){
                            call_create_data(o_rohc_data, data, s_type, 'SGA');
                        }
                    }
                    //lv1, lv2 에서만 사용하는 전체 합계를 구하기 위한 function 호출
                    call_create_data(o_total_data, data, 'service', 'SGA', 'total');
                // lv1, lv2 가 아닐 경우
                }else{
                    let s_type = 'service';
                    if(s_pl_view_select === s_pl_account_view){
                        s_type = 'biz'
                    }
                    call_create_data(o_rohc_data, data, s_type, 'SGA');
                }
            })
        }

        // rsp 데이터 정리
        if((a_rsp_data?.length ?? 0)>0){
            a_rsp_data.forEach(data=>{
                // lv1, lv2일 경우
                if(b_check_top_level){
                    //데이터가 cco 하위일 경우 biz 처리
                    let s_type = 'service';
                    if(data.LV3_CCORG_CD === '237100'){
                        s_type = 'biz'
                        if(data.CCORG_CD){
                            call_create_data(o_rohc_data, data, s_type, 'RSP');
                        }
                    }else{
                        //cco 하위가 아닐 경우, staff 조직인 전략기획부분, 기업문화부문 제외
                        if(data.CCORG_CD && !['110100', '110600'].includes(data.CCORG_CD)){
                            call_create_data(o_rohc_data, data, s_type, 'RSP');
                        }
                    }
                    //lv1, lv2 에서만 사용하는 전체 합계를 구하기 위한 function 호출
                    call_create_data(o_total_data, data, 'service', 'RSP', 'total');
                // lv1, lv2 가 아닐 경우
                }else{
                    let s_type = 'service';
                    if(s_pl_view_select === s_pl_account_view){
                        s_type = 'biz'
                    }
                    call_create_data(o_rohc_data, data, s_type, 'RSP');
                }
            })
        }

        // 객체 데이터를 배열로 변경
        const a_result = Object.values(o_rohc_data);

        // 하위조직 공헌이익, rohc 구하기
        if((a_result?.length ?? 0)>0){
            a_result.forEach(data=>{
                create_rohc(data);
            })
        }

        //lv1, lv2일 경우 biz, service별 소계 및 전체 합계 구하기
        if(b_check_top_level){
            create_rohc(o_biz_total_data);
            create_rohc(o_service_total_data);
            create_rohc(o_total_data);

            //전체 합계의 rohc값이 없다면 빈배열.
            if(o_total_data.CURR_SECURED_ROHC_AMT || o_total_data.LAST_SECURED_ROHC_AMT){
                aResult.push({total:[o_total_data, o_biz_total_data, o_service_total_data], rohc:a_result});
            }
        }else{
        // 전체 합계 없이 하위 레벨 조직 정보와 합계만 출력
            if(s_pl_view_select === s_pl_account_view){
                create_rohc(o_biz_total_data);
                //합계의 rohc 값이 없다면 빈배열.
                if(o_biz_total_data.CURR_SECURED_ROHC_AMT || o_biz_total_data.LAST_SECURED_ROHC_AMT){
                    aResult.push({total:o_biz_total_data, rohc:a_result});
                }
            }else{
                create_rohc(o_service_total_data);
                //합계의 rohc 값이 없다면 빈배열.
                if(o_service_total_data.CURR_SECURED_ROHC_AMT || o_service_total_data.LAST_SECURED_ROHC_AMT){
                    aResult.push({total:o_service_total_data, rohc:a_result});
                }
            }
        }
    }

    return aResult;
}