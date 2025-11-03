/**
 * @param {String} year 검색연도
 * @param {String} month 검색월
 * @param {Object} orgInfo 조직데이터
 * @param {String} s_type 조직정보가 사용되는 유형 (조직 - 3레벨 이하의 경우 선택한 조직이 237100(cco) 하위인 경우 actual_org_account_detail 사용. 이외에는 actual_org_delivery_detail
 *                                                         실적PL actual_org, 실적account디테일-actual_org_account_detail, 실적delivery디테일-actual_org_delivery_detail,
 *                                                         추정PL forecast_org, 추정account디테일-forecast_org_account_detail, 추정delivery디테일-forecast_org_delivery_detail,
 *                                                  대내/대외 - 실적 대내/대외 actual_relsco, 추정 대내/대외 forecast_relsco
 *                                                  account - 실적account매출 , 추정account매출 forecast_acc_sale
 *                                                  고객사 - 실적 고객사 actual_cstco, 추정 고객사 forecast_cstco)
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
    let s_child_level = ['div','hdqt'].includes(org_level) ? 'hdqt' : 'div';
    let s_column = `year, lv3_ccorg_cd, org_tp, ${s_child_level}_ccorg_cd as ccorg_cd, ${s_child_level}_name as name`;
    let s_where = '';
    // month에 따라서 year, month조건 변경
    let date_where = `(year = '${last_year}' or (year = '${year}' and month = '${s_version_month}'))`;
    if(month === '12'){
        date_where = `(year = '${last_year}' or (year = '${year}' and month >= '${s_version_month}'))`;
    }
    s_where = date_where;
    
    s_where += org_level === 'lv1' ? '' : ` and ${org_col_nm} = '${org_ccorg_cd}'`;
    let s_group_by = `year, lv3_ccorg_cd, org_tp, ${s_child_level}_ccorg_cd, ${s_child_level}_name`;
    let s_view;

    //컬럼 구성을 위한 배열
    let a_secured_sale_column = [];
    let a_secured_forecast_sale_column = [];
    let a_secured_margin_column = [];
    let a_secured_forecast_margin_column = [];
    let a_sc_sale = [];
    let a_sc_margin = [];
    for (let i = 1; i <= 12; i++) {
        if (i <= Number(month)) {
            //1~선택 월
            a_secured_sale_column.push(`sale_m${i}_amt`);
            a_secured_margin_column.push(`margin_m${i}_amt`);
        }else{
            //선택 월~12
            a_secured_forecast_sale_column.push(`sale_m${i}_amt`);
            a_secured_forecast_margin_column.push(`margin_m${i}_amt`);
        }
        //1~12
        a_sc_sale.push(`sale_m${i}_amt`);
        a_sc_margin.push(`margin_m${i}_amt`);
    }
    let s_secured_sale_column = a_secured_sale_column.join('+');
    let s_secured_forecast_sale_column = a_secured_forecast_sale_column.join('+');
    let s_secured_margin_column = a_secured_margin_column.join('+');
    let s_secured_forecast_margin_column = a_secured_forecast_margin_column.join('+');
    let s_sc_sale = a_sc_sale.join('+');
    let s_sc_margin = a_sc_margin.join('+');

    const o_total_data = {ccorg_cd : 'total', name : 'total'};
    const o_pl_data = {};
    //조직 로직
    if(s_type.includes('org')){
        // 1,2 레벨 detail 검색시 account 기타 결과 값에 추가할 function
        async function add_acc_detail(){
            // 기타 데이터를 추출하기 위한 조직 코드
            const org_type_sql = `select ccorg_cd, org_tp from common_org_type where org_tp <> 'account'`;
            const org_type = await db.run(org_type_sql);
            const a_delivery_org_data = org_type.map(data=>data.CCORG_CD);

            let s_etc_column = `year, lv3_ccorg_cd, org_tp, ${s_child_level}_ccorg_cd as ccorg_cd, ${s_child_level}_name as name`;

            // 컬럼추가
            s_etc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_secured_sale_column} end),0)) as SECURED_SALE_AMT`;
            s_etc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_secured_margin_column} end),0)) as SECURED_MARGIN_AMT`;
            s_etc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else sale_year_amt end),0)) as SECURED_SALE_TOTAL_AMT`;
            s_etc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else margin_year_amt end),0)) as SECURED_MARGIN_TOTAL_AMT`;
            if(s_type.includes('forecast')){
                // 12월일 경우 s_secured_forecast_sale_column, s_secured_forecast_margin_column값 없음. 0으로 대체
                if(s_secured_forecast_sale_column){
                    s_etc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_secured_forecast_sale_column} end),0)) as SECURED_FORECAST_SALE_AMT`;
                }else{
                    s_etc_column += `, to_double( 0 ) as SECURED_FORECAST_SALE_AMT`;
                }
                if(s_secured_forecast_margin_column){
                    s_etc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_secured_forecast_margin_column} end),0)) as SECURED_FORECAST_MARGIN_AMT`;
                }else{
                    s_etc_column += `, to_double( 0 ) as SECURED_FORECAST_MARGIN_AMT`;
                }
                s_etc_column += `, to_double(ifnull(sum(case when src_type = 'D' then sfdc_sale_year_amt else 0 end),0)) as NOT_SECURED_SALE_AMT`;
                s_etc_column += `, to_double(ifnull(sum(case when src_type = 'D' then sfdc_margin_year_amt else 0 end),0)) as NOT_SECURED_MARGIN_AMT`;
            }
            
            let s_etc_where = `src_type not in('WA', 'D')`;
            if(s_type.includes('forecast')){
                s_etc_where = `src_type not in('WA')`;
            }
            
            if(a_delivery_org_data?.length > 0){
                // 조직값 string화
                const s_delivery_org_data = a_delivery_org_data.map(data=>`'${data}'`).join(',');
                // rodr_div_ccorg_cd이 null이거나 추출한 조직이 있는 경우. 중복 데이터 방지를 위한 rodr_lv3_ccorg_cd이 237100이 아니거나 rodr_lv3_ccorg_cd이 null인 값을 조건으로 query 실행
                const etc_add_query = `select ${s_etc_column} from pl_wideview_view where ${s_etc_where} and (rodr_div_ccorg_cd in(${s_delivery_org_data}) or rodr_div_ccorg_cd is null) and (rodr_lv3_ccorg_cd <> '237100' or rodr_lv3_ccorg_cd is null) and ${date_where} group by ${s_group_by}`;
                const etc_add_data = await db.run(etc_add_query);
                return etc_add_data;
            }else{
                return;
            }
        }

        //데이터 정리 function
        function create_data(object, data, year){
            object[`${year}_SECURED_SALE_AMT`] = (object[`${year}_SECURED_SALE_AMT`] ?? 0) + (data?.SECURED_SALE_AMT ?? 0);//확보
            object[`${year}_SECURED_MARGIN_AMT`] = (object[`${year}_SECURED_MARGIN_AMT`] ?? 0) + (data?.SECURED_MARGIN_AMT ?? 0);//확보

            object[`${year}_SECURED_SALE_TOTAL_AMT`] = (object[`${year}_SECURED_SALE_TOTAL_AMT`] ?? 0) + (data?.SECURED_SALE_TOTAL_AMT ?? 0);//확보1~12
            object[`${year}_SECURED_MARGIN_TOTAL_AMT`] = (object[`${year}_SECURED_MARGIN_TOTAL_AMT`] ?? 0) + (data?.SECURED_MARGIN_TOTAL_AMT ?? 0);//확보1~12
            
            object[`${year}_SECURED_FORECAST_SALE_AMT`] = (object[`${year}_SECURED_FORECAST_SALE_AMT`] ?? 0) + (data?.SECURED_FORECAST_SALE_AMT ?? 0);//확보추정
            object[`${year}_SECURED_FORECAST_MARGIN_AMT`] = (object[`${year}_SECURED_FORECAST_MARGIN_AMT`] ?? 0) + (data?.SECURED_FORECAST_MARGIN_AMT ?? 0);//확보추정

            object[`${year}_NOT_SECURED_SALE_AMT`] = (object[`${year}_NOT_SECURED_SALE_AMT`] ?? 0) + (data?.NOT_SECURED_SALE_AMT ?? 0);//미확보
            object[`${year}_NOT_SECURED_MARGIN_AMT`] = (object[`${year}_NOT_SECURED_MARGIN_AMT`] ?? 0) + (data?.NOT_SECURED_MARGIN_AMT ?? 0);//미확보
        }

        // 컬럼추가
        s_column += `, to_double(ifnull(sum(${s_secured_sale_column}),0)) as SECURED_SALE_AMT`;
        s_column += `, to_double(ifnull(sum(${s_secured_margin_column}),0)) as SECURED_MARGIN_AMT`;
        s_column += `, to_double(ifnull(sum(sale_year_amt),0)) as SECURED_SALE_TOTAL_AMT`;
        s_column += `, to_double(ifnull(sum(margin_year_amt),0)) as SECURED_MARGIN_TOTAL_AMT`;
        if(s_type.includes('forecast')){
            if(s_secured_forecast_sale_column){
                s_column += `, to_double(ifnull(sum(${s_secured_forecast_sale_column}),0)) as SECURED_FORECAST_SALE_AMT`;
            }else{
                s_column += `, to_double( 0 ) as SECURED_FORECAST_SALE_AMT`;
            }
            if(s_secured_forecast_margin_column){
                s_column += `, to_double(ifnull(sum(${s_secured_forecast_margin_column}),0)) as SECURED_FORECAST_MARGIN_AMT`;
            }else{
                s_column += `, to_double( 0 ) as SECURED_FORECAST_MARGIN_AMT`;
            }
            s_column += `, to_double(ifnull(sum(sfdc_sale_year_amt),0)) as NOT_SECURED_SALE_AMT`;
            s_column += `, to_double(ifnull(sum(sfdc_margin_year_amt),0)) as NOT_SECURED_MARGIN_AMT`;
        }
        
        // view 설정
        let acc_etc_add_data;
        if(s_type.includes('account') || lv3_ccorg_cd === '237100'){
            s_view = 'pl_wideview_account_org_view';
            if(org_level === 'lv1' || org_level === 'lv2'){
                // 1,2 레벨 detail 검색시 account 기타 결과 값에 추가할 function
                acc_etc_add_data = await add_acc_detail();
            }
        }else{
            s_view = 'pl_wideview_org_view';
        }

        // sql 생성
        const sql = `select ${s_column} from ${s_view} where ${s_where} group by ${s_group_by}`;

        // sql 실행
        const a_pl_data = await db.run(sql);

        // 년도별 정리
        const curr_pl_data = a_pl_data.filter(data=>data.YEAR === year);
        const last_pl_data = a_pl_data.filter(data=>data.YEAR === last_year);
        
        //디테일 account 1,2레벨 검색시 추가 데이터가 있을 경우
        if(acc_etc_add_data){
            // 추가 데이터를 기타로 넣기 위한 설정
            acc_etc_add_data.forEach(data=>{
                data.LV3_CCORG_CD = null;
                data.CCORG_CD = null;
            })

            const curr_acc_etc_add_data = acc_etc_add_data.filter(data=>data.YEAR === year);
            const last_acc_etc_add_data = acc_etc_add_data.filter(data=>data.YEAR === last_year);

            // 메인 데이터에 추가 데이터 삽입
            curr_pl_data.push(...curr_acc_etc_add_data);
            last_pl_data.push(...last_acc_etc_add_data);
        }

        //합계 데이터 구하기
        curr_pl_data.forEach(data=>{
            create_data(o_total_data, data, 'CURR');
        })

        last_pl_data.forEach(data=>{
            create_data(o_total_data, data, 'LAST');
        })

        //1,2 레벨 검색시 자회사 데이터 추가 로직
        if(org_level === 'lv1' || org_level === 'lv2'){
            let sc_where = date_where;
            let sc_column = 'year';
            sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_secured_sale_column} end),0)) as SECURED_SALE_AMT`;//1~마감월 확보 데이터
            sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_secured_margin_column} end),0)) as SECURED_MARGIN_AMT`;//1~마감월 확보 데이터

            sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_sc_sale} end),0)) as SECURED_SALE_TOTAL_AMT`;//1~12월 확보 데이터
            sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_sc_margin} end),0)) as SECURED_MARGIN_TOTAL_AMT`;//1~12월 확보 데이터
            if(s_type.includes('forecast')){
                sc_where += ` and src_type <> 'WA'`;

                s_secured_forecast_sale_column = Number(month) === 12 ? 0 : s_secured_forecast_sale_column;
                s_secured_forecast_margin_column = Number(month) === 12 ? 0 : s_secured_forecast_margin_column;
                sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_secured_forecast_sale_column} end),0)) as SECURED_FORECAST_SALE_AMT`;//마감월~12 확보 데이터
                sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_sale_column} else 0 end),0)) as NOT_SECURED_SALE_AMT`;//마감월~12 미확보 데이터
                sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_secured_forecast_margin_column} end),0)) as SECURED_FORECAST_MARGIN_AMT`;//마감월~12 확보 데이터
                sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_margin_column} else 0 end),0)) as NOT_SECURED_MARGIN_AMT`;//마감월~12 미확보 데이터
            }

            //데이터 호출
            const sc_add_query = `select ${sc_column} from sc_pl_wideview_view where ${sc_where} group by year`;
            const sc_add_data = await db.run(sc_add_query);

            //데이터 삽입
            if((sc_add_data?.length ?? 0) > 0){
                sc_add_data.forEach(data=>{
                    if(data.YEAR === year){
                        create_data(o_total_data, data, 'CURR');

                        if(!o_pl_data.sc){
                            o_pl_data.sc = {ccorg_cd:'sc', name:'자회사'};
                        }
                        create_data(o_pl_data.sc, data, 'CURR');
                    }else if(data.YEAR === last_year){
                        create_data(o_total_data, data, 'LAST');

                        if(!o_pl_data.sc){
                            o_pl_data.sc = {ccorg_cd:'sc', name:'자회사'};
                        }
                        create_data(o_pl_data.sc, data, 'LAST');
                    }
                })
            }
        }

        //합계값의 마진율
        o_total_data.CURR_SECURED_MARGIN_RATE = (o_total_data?.CURR_SECURED_SALE_AMT ?? 0) === 0 ? 0 : (o_total_data?.CURR_SECURED_MARGIN_AMT ?? 0) / o_total_data.CURR_SECURED_SALE_AMT;//금년 확보 마진율
        o_total_data.LAST_SECURED_MARGIN_RATE = (o_total_data?.LAST_SECURED_SALE_AMT ?? 0) === 0 ? 0 : (o_total_data?.LAST_SECURED_MARGIN_AMT ?? 0) / o_total_data.LAST_SECURED_SALE_AMT;//작년 확보 마진율
        
        o_total_data.CURR_SECURED_TOTAL_MARGIN_RATE = (o_total_data?.CURR_SECURED_SALE_TOTAL_AMT ?? 0) === 0 ? 0 : (o_total_data?.CURR_SECURED_MARGIN_TOTAL_AMT ?? 0) / o_total_data.CURR_SECURED_SALE_TOTAL_AMT;//금년 전체확보 마진율
        o_total_data.LAST_SECURED_TOTAL_MARGIN_RATE = (o_total_data?.LAST_SECURED_SALE_TOTAL_AMT ?? 0) === 0 ? 0 : (o_total_data?.LAST_SECURED_MARGIN_TOTAL_AMT ?? 0) / o_total_data.LAST_SECURED_SALE_TOTAL_AMT;//작년 전체확보 마진율
        
        o_total_data.CURR_SECURED_FORECAST_MARGIN_RATE = (o_total_data?.CURR_SECURED_FORECAST_SALE_AMT ?? 0) === 0 ? 0 : (o_total_data?.CURR_SECURED_FORECAST_MARGIN_AMT ?? 0) / o_total_data.CURR_SECURED_FORECAST_SALE_AMT;//금년 확보추정 마진율
        o_total_data.LAST_SECURED_FORECAST_MARGIN_RATE = (o_total_data?.LAST_SECURED_FORECAST_SALE_AMT ?? 0) === 0 ? 0 : (o_total_data?.LAST_SECURED_FORECAST_MARGIN_AMT ?? 0) / o_total_data.LAST_SECURED_FORECAST_SALE_AMT;//작년 확보추정 마진율

        o_total_data.CURR_NOT_SECURED_MARGIN_RATE = (o_total_data?.CURR_NOT_SECURED_SALE_AMT ?? 0) === 0 ? 0 : (o_total_data?.CURR_NOT_SECURED_MARGIN_AMT ?? 0) / o_total_data.CURR_NOT_SECURED_SALE_AMT;//금년 미확보 마진율
        o_total_data.LAST_NOT_SECURED_MARGIN_RATE = (o_total_data?.LAST_NOT_SECURED_SALE_AMT ?? 0) === 0 ? 0 : (o_total_data?.LAST_NOT_SECURED_MARGIN_AMT ?? 0) / o_total_data.LAST_NOT_SECURED_SALE_AMT;//작년 미확보 마진율

        //합계값의 추정
        o_total_data.CURR_FORECAST_SALE_AMT = (o_total_data?.CURR_FORECAST_SALE_AMT ?? 0) + (o_total_data?.CURR_SECURED_SALE_AMT ?? 0) + (o_total_data?.CURR_SECURED_FORECAST_SALE_AMT ?? 0) + (o_total_data?.CURR_NOT_SECURED_SALE_AMT ?? 0);//추정 확보+확보추정+미확보
        o_total_data.CURR_FORECAST_MARGIN_AMT = (o_total_data?.CURR_FORECAST_MARGIN_AMT ?? 0) + (o_total_data?.CURR_SECURED_MARGIN_AMT ?? 0) + (o_total_data?.CURR_SECURED_FORECAST_MARGIN_AMT ?? 0) + (o_total_data?.CURR_NOT_SECURED_MARGIN_AMT ?? 0);//추정 확보+확보추정+미확보

        o_total_data.LAST_FORECAST_SALE_AMT = (o_total_data?.LAST_FORECAST_SALE_AMT ?? 0) + (o_total_data?.LAST_SECURED_SALE_AMT ?? 0) + (o_total_data?.LAST_SECURED_FORECAST_SALE_AMT ?? 0) + (o_total_data?.LAST_NOT_SECURED_SALE_AMT ?? 0);//추정 확보+확보추정+미확보
        o_total_data.LAST_FORECAST_MARGIN_AMT = (o_total_data?.LAST_FORECAST_MARGIN_AMT ?? 0) + (o_total_data?.LAST_SECURED_MARGIN_AMT ?? 0) + (o_total_data?.LAST_SECURED_FORECAST_MARGIN_AMT ?? 0) + (o_total_data?.LAST_NOT_SECURED_MARGIN_AMT ?? 0);//추정 확보+확보추정+미확보

        o_total_data.CURR_FORECAST_MARGIN_RATE = (o_total_data?.CURR_FORECAST_SALE_AMT ?? 0) === 0 ? 0 : (o_total_data?.CURR_FORECAST_MARGIN_AMT ?? 0) / o_total_data.CURR_FORECAST_SALE_AMT;//금년 추정 마진율
        o_total_data.LAST_FORECAST_MARGIN_RATE = (o_total_data?.LAST_FORECAST_SALE_AMT ?? 0) === 0 ? 0 : (o_total_data?.LAST_FORECAST_MARGIN_AMT ?? 0) / o_total_data.LAST_FORECAST_SALE_AMT;//작년 추정 마진율

        //합계값의 yoy(전년비) 금년 추정 - 작년 추정
        o_total_data.SALE_YOY = (o_total_data?.CURR_FORECAST_SALE_AMT ?? 0) - (o_total_data?.LAST_FORECAST_SALE_AMT ?? 0);
        o_total_data.MARGIN_YOY = (o_total_data?.CURR_FORECAST_MARGIN_AMT ?? 0) - (o_total_data?.LAST_FORECAST_MARGIN_AMT ?? 0);
        o_total_data.MARGIN_RATE_YOY = (o_total_data?.CURR_FORECAST_MARGIN_RATE ?? 0) - (o_total_data?.LAST_FORECAST_MARGIN_RATE ?? 0);

        // 년도로 구분된 데이터를 ack에 속한 값과 아닌 값을 구분.
        const curr_ack_pl_data = curr_pl_data.filter(data => data.LV3_CCORG_CD === '610000');
        const last_ack_pl_data = last_pl_data.filter(data => data.LV3_CCORG_CD === '610000');
        const curr_pl_data_filter = curr_pl_data.filter(data => data.LV3_CCORG_CD !== '610000');
        const last_pl_data_filter = last_pl_data.filter(data => data.LV3_CCORG_CD !== '610000');

        //하위 조직의 데이터 구성
        if(s_type.includes('detail')){
            //금년 데이터
            curr_pl_data_filter.forEach(data=>{
                //lv1, lv2 delivery 검색시 delivery 조직에 대한 값만 출력되어야 하므로 ORG_TP가 delivery가 아닌 값은 null로 처리하여 제외
                if((org_level === 'lv1' || org_level === 'lv2') && s_type.includes('delivery') && data.ORG_TP !== 'delivery'){
                    data.CCORG_CD = null;
                    data.NAME = null;
                }
                //데이터 구성을 위한 기초 베이스
                if(!o_pl_data[data.CCORG_CD]){
                    o_pl_data[data.CCORG_CD] = {ccorg_cd:data.CCORG_CD, name:data.NAME};
                }
                //데이터 구성
                create_data(o_pl_data[data.CCORG_CD], data, 'CURR');
            })
            //작년 데이터
            last_pl_data_filter.forEach(data=>{
                //lv1, lv2 delivery 검색시 delivery 조직에 대한 값만 출력되어야 하므로 ORG_TP가 delivery가 아닌 값은 null로 처리하여 제외
                if((org_level === 'lv1' || org_level === 'lv2') && s_type.includes('delivery') && data.ORG_TP !== 'delivery'){
                    data.CCORG_CD = null;
                    data.NAME = null;
                }
                //데이터 구성을 위한 기초 베이스
                if(!o_pl_data[data.CCORG_CD]){
                    o_pl_data[data.CCORG_CD] = {ccorg_cd:data.CCORG_CD, name:data.NAME};
                }
                //데이터 구성
                create_data(o_pl_data[data.CCORG_CD], data, 'LAST');
            })
            //금년 ack 데이터
            if(curr_ack_pl_data){
                curr_ack_pl_data.forEach(data=>{
                    if(org_level === 'lv1' || org_level === 'lv2'){
                        data.CCORG_CD = '610000';
                        data.NAME = 'ack';
                    }
                    if(!o_pl_data[data.CCORG_CD]){
                        o_pl_data[data.CCORG_CD] = {ccorg_cd:data.CCORG_CD, name:data.NAME};
                    }
                    create_data(o_pl_data[data.CCORG_CD], data, 'CURR');
                })
            }
            //작년 ack 데이터
            if(last_ack_pl_data){
                last_ack_pl_data.forEach(data=>{
                    if(org_level === 'lv1' || org_level === 'lv2'){
                        data.CCORG_CD = '610000';
                        data.NAME = 'ack';
                    }
                    if(!o_pl_data[data.CCORG_CD]){
                        o_pl_data[data.CCORG_CD] = {ccorg_cd:data.CCORG_CD, name:data.NAME};
                    }
                    create_data(o_pl_data[data.CCORG_CD], data, 'LAST');
                })
            }
        }
        // 객체 데이터를 배열로 변경
        const a_result = Object.values(o_pl_data);

        //개별 조직의 마진률, 추정 및 yoy 구하기
        if((a_result?.length ?? 0) > 0){
            a_result.forEach(data=>{
                //개별 조직의 마진률
                data.CURR_SECURED_MARGIN_RATE = (data?.CURR_SECURED_SALE_AMT ?? 0) === 0 ? 0 : (data?.CURR_SECURED_MARGIN_AMT ?? 0) / data.CURR_SECURED_SALE_AMT;//금년 확보 마진율
                data.LAST_SECURED_MARGIN_RATE = (data?.LAST_SECURED_SALE_AMT ?? 0) === 0 ? 0 : (data?.LAST_SECURED_MARGIN_AMT ?? 0) / data.LAST_SECURED_SALE_AMT;//작년 확보 마진율
                data.LAST_SECURED_TOTAL_MARGIN_RATE = (data?.LAST_SECURED_SALE_TOTAL_AMT ?? 0) === 0 ? 0 : (data?.LAST_SECURED_MARGIN_TOTAL_AMT ?? 0) / data.LAST_SECURED_SALE_TOTAL_AMT;//작년 전체확보 마진율

                data.CURR_SECURED_FORECAST_MARGIN_RATE = (data?.CURR_SECURED_FORECAST_SALE_AMT ?? 0) === 0 ? 0 : (data?.CURR_SECURED_FORECAST_MARGIN_AMT ?? 0) / data.CURR_SECURED_FORECAST_SALE_AMT;//금년 확보추정 마진율
                data.LAST_SECURED_FORECAST_MARGIN_RATE = (data?.LAST_SECURED_FORECAST_SALE_AMT ?? 0) === 0 ? 0 : (data?.LAST_SECURED_FORECAST_MARGIN_AMT ?? 0) / data.LAST_SECURED_FORECAST_SALE_AMT;//작년 확보추정 마진율

                data.CURR_NOT_SECURED_MARGIN_RATE = (data?.CURR_NOT_SECURED_SALE_AMT ?? 0) === 0 ? 0 : (data?.CURR_NOT_SECURED_MARGIN_AMT ?? 0) / data.CURR_NOT_SECURED_SALE_AMT;
                data.LAST_NOT_SECURED_MARGIN_RATE = (data?.LAST_NOT_SECURED_SALE_AMT ?? 0) === 0 ? 0 : (data?.LAST_NOT_SECURED_MARGIN_AMT ?? 0) / data.LAST_NOT_SECURED_SALE_AMT;
                //개별 조직의 추정
                data.CURR_FORECAST_SALE_AMT = (data?.CURR_FORECAST_SALE_AMT ?? 0) + (data?.CURR_SECURED_SALE_AMT ?? 0) + (data?.CURR_SECURED_FORECAST_SALE_AMT ?? 0) + (data?.CURR_NOT_SECURED_SALE_AMT ?? 0);//추정 확보+확보추정+미확보
                data.CURR_FORECAST_MARGIN_AMT = (data?.CURR_FORECAST_MARGIN_AMT ?? 0) + (data?.CURR_SECURED_MARGIN_AMT ?? 0) + (data?.CURR_SECURED_FORECAST_MARGIN_AMT ?? 0) + (data?.CURR_NOT_SECURED_MARGIN_AMT ?? 0);//추정 확보+확보추정+미확보
                data.LAST_FORECAST_SALE_AMT = (data?.LAST_FORECAST_SALE_AMT ?? 0) + (data?.LAST_SECURED_SALE_AMT ?? 0) + (data?.LAST_SECURED_FORECAST_SALE_AMT ?? 0) + (data?.LAST_NOT_SECURED_SALE_AMT ?? 0);//추정 확보+확보추정+미확보
                data.LAST_FORECAST_MARGIN_AMT = (data?.LAST_FORECAST_MARGIN_AMT ?? 0) + (data?.LAST_SECURED_MARGIN_AMT ?? 0) + (data?.LAST_SECURED_FORECAST_MARGIN_AMT ?? 0) + (data?.LAST_NOT_SECURED_MARGIN_AMT ?? 0);//추정 확보+확보추정+미확보

                data.CURR_FORECAST_MARGIN_RATE = (data?.CURR_FORECAST_SALE_AMT ?? 0) === 0 ? 0 : (data?.CURR_FORECAST_MARGIN_AMT ?? 0) / data.CURR_FORECAST_SALE_AMT;
                data.LAST_FORECAST_MARGIN_RATE = (data?.LAST_FORECAST_SALE_AMT ?? 0) === 0 ? 0 : (data?.LAST_FORECAST_MARGIN_AMT ?? 0) / data.LAST_FORECAST_SALE_AMT;
                //개별 조직의 yoy
                data.SALE_YOY = (data?.CURR_FORECAST_SALE_AMT ?? 0) - (data?.LAST_FORECAST_SALE_AMT ?? 0);
                data.MARGIN_YOY = (data?.CURR_FORECAST_MARGIN_AMT ?? 0) - (data?.LAST_FORECAST_MARGIN_AMT ?? 0);
                data.MARGIN_RATE_YOY = (data?.CURR_FORECAST_MARGIN_RATE ?? 0) - (data?.LAST_FORECAST_MARGIN_RATE ?? 0);
            })
        }

        // 값이 없다면 빈배열 반환
        if(s_type.includes('actual')){
            if(!o_total_data.CURR_SECURED_SALE_AMT && !o_total_data.CURR_SECURED_MARGIN_AMT && !o_total_data.LAST_SECURED_SALE_AMT && !o_total_data.LAST_SECURED_MARGIN_AMT){
                return [];
            };
        }else if(s_type.includes('forecast')){
            if(!o_total_data.CURR_FORECAST_SALE_AMT && !o_total_data.CURR_SECURED_SALE_AMT && !o_total_data.CURR_SECURED_FORECAST_SALE_AMT && !o_total_data.LAST_SECURED_SALE_AMT
                && !o_total_data.CURR_FORECAST_MARGIN_AMT && !o_total_data.CURR_SECURED_MARGIN_AMT && !o_total_data.CURR_SECURED_FORECAST_MARGIN_AMT && !o_total_data.LAST_SECURED_MARGIN_AMT
            ){
                return [];
            };
        }

        // 반환 값 설정
        if(!s_type.includes('detail')){
            aResult.push(o_total_data);
        }else{
            aResult.push({total:o_total_data, pl:a_result});
        }
    // 대내/대외 로직
    }else if(s_type.includes('relsco')){
        //데이터 정리 function
        function create_data(object, data, year, type, sub_total, total){
            if(type === 'service'){
                if(((org_level === 'lv1'|| org_level === 'lv2') && data.ORG_TP === 'delivery') || (org_level !== 'lv1' && org_level !== 'lv2')){
                    object[`${year}_SECURED_SALE_AMT`] += data?.SECURED_SALE_AMT ?? 0;
                    object[`${year}_NOT_SECURED_SALE_AMT`] += data?.NOT_SECURED_SALE_AMT ?? 0;
                    object[`${year}_FORECAST_AMT`] += data?.FORECAST_AMT ?? 0;

                    sub_total[`${year}_SECURED_SALE_AMT`] += data?.SECURED_SALE_AMT ?? 0;
                    sub_total[`${year}_NOT_SECURED_SALE_AMT`] += data?.NOT_SECURED_SALE_AMT ?? 0;
                    sub_total[`${year}_FORECAST_AMT`] += data?.FORECAST_AMT ?? 0;
                }
                total[`${year}_SECURED_SALE_AMT`] += data?.SECURED_SALE_AMT ?? 0;
                total[`${year}_NOT_SECURED_SALE_AMT`] += data?.NOT_SECURED_SALE_AMT ?? 0;
                total[`${year}_FORECAST_AMT`] += data?.FORECAST_AMT ?? 0;
            }else if(type === 'biz'){
                object[`${year}_SECURED_SALE_AMT`] += data?.SECURED_SALE_AMT ?? 0;
                object[`${year}_NOT_SECURED_SALE_AMT`] += data?.NOT_SECURED_SALE_AMT ?? 0;
                object[`${year}_FORECAST_AMT`] += data?.FORECAST_AMT ?? 0;

                sub_total[`${year}_SECURED_SALE_AMT`] += data?.SECURED_SALE_AMT ?? 0;
                sub_total[`${year}_NOT_SECURED_SALE_AMT`] += data?.NOT_SECURED_SALE_AMT ?? 0;
                sub_total[`${year}_FORECAST_AMT`] += data?.FORECAST_AMT ?? 0;
            }
        }

        // 컬럼추가
        s_column += `, relsco_yn`;
        s_group_by += `, relsco_yn`;
        if(s_type.includes('forecast')){
            s_secured_forecast_sale_column = Number(month) === 12 ? 0 : s_secured_forecast_sale_column;
            s_column += `, to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_sale_column} else 0 end),0)) as NOT_SECURED_SALE_AMT`;//마감월~12 미확보 데이터
            s_column += `, to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_sale_column} else sale_year_amt end),0)) as FORECAST_AMT`;//추정 데이터
            s_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else sale_year_amt end),0)) as SECURED_SALE_AMT`;//확보 데이터
            s_where += ` and src_type not in('WA')`;
        }else if(s_type.includes('actual')){
            s_column += `, to_double(ifnull(sum(${s_secured_sale_column}),0)) as SECURED_SALE_AMT`;//실적 데이터
            s_where += ` and src_type not in('WA', 'D')`;
        }
        
        // sql 생성 및 실행
        let a_pl_data
        //lv1, lv2일 때 실행. 하위에서는 lv3_ccorg_cd가 '237100'이 아닐 경우 실행
        if((org_level === 'lv1' || org_level === 'lv2') || lv3_ccorg_cd !== '237100'){
            const s_view1 = 'pl_wideview_view';
            const sql1 = `select ${s_column} from ${s_view1} where ${s_where} group by ${s_group_by}`;
            a_pl_data = await db.run(sql1);
        }

        // sql 생성 및 실행
        let a_account_data;
        //lv1, lv2일 때 실행. 하위에서는 lv3_ccorg_cd가 '237100'일 경우 실행
        if((org_level === 'lv1' || org_level === 'lv2') || lv3_ccorg_cd === '237100'){
            const s_view2 = 'pl_wideview_account_view';
            const sql2 = `select ${s_column} from ${s_view2} where ${s_where} group by ${s_group_by}`;
            a_account_data = await db.run(sql2); 
        }

        // ackerton 데이터 분리
        let ack_pl_data, pl_data;
        //a_pl_data 데이터가 있을 경우 분리
        if((a_pl_data?.length ?? 0) > 0){
            ack_pl_data = a_pl_data.filter(data => data.LV3_CCORG_CD === '610000');
            pl_data = a_pl_data.filter(data => data.LV3_CCORG_CD !== '610000');
        }
        
        // 합계 및 조직 데이터 담을 변수 준비. 전체 합계, 대내 및 대외 소계, biz 및 delivery 하위 조직 값.
        // 전체 합계 대내
        const o_total_rel_true_data = {ccorg_cd : 'total', name : 'total', relsco_yn : true, 
            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
        // 전체 합계 대외
        const o_total_rel_false_data = {ccorg_cd : 'total', name : 'total', relsco_yn : false, 
            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
        // biz 합계 대내
        const o_biz_total_rel_true_data = {ccorg_cd : 'biz_total', name : 'biz_total', relsco_yn : true, 
            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
        // biz 합계 대외
        const o_biz_total_rel_false_data = {ccorg_cd : 'biz_total', name : 'biz_total', relsco_yn : false, 
            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
        // service 합계 대내
        const o_service_total_rel_true_data = {ccorg_cd : 'service_total', name : 'service_total', relsco_yn : true, 
            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
        // service 합계 대외
        const o_service_total_rel_false_data = {ccorg_cd : 'service_total', name : 'service_total', relsco_yn : false, 
            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
        // service 조직 대내
        const o_pl_data_rel_true_data = {};
        // service 조직 대외
        const o_pl_data_rel_false_data = {};
        // biz 조직 대내
        const o_account_data_rel_true_data = {};
        // biz 조직 대외
        const o_account_data_rel_false_data = {};

        // pl data 정리
        if((pl_data?.length ?? 0) > 0){
            pl_data.forEach(data=>{
                // RELSCO_YN 값이 숫자로 들어와서 boolean 값으로 변경
                if(data.RELSCO_YN === 0){ data.RELSCO_YN = false }
                else{ data.RELSCO_YN = true }
                // else if(data.RELSCO_YN === 1){ data.RELSCO_YN = true }

                //대내
                if(data.RELSCO_YN === true){
                    //lv1, lv2에서는 delivery 테이블은 delivery 조직값만 보여줘야 하므로 ORG_TP가 delivery가 아닐 경우 조직값을 null 처리하여 제외시킴.
                    if((org_level === 'lv1' || org_level === 'lv2') && data.ORG_TP !== 'delivery'){
                        data.CCORG_CD = null;
                        data.NAME = null;
                    }
                    // 조직데이터를 담기 위한 베이스
                    if(!o_pl_data_rel_true_data[data.CCORG_CD]){
                        o_pl_data_rel_true_data[data.CCORG_CD]={ccorg_cd: data.CCORG_CD, name:data.NAME, relsco_yn:true, 
                            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
                    }

                    //년도별 조직 데이터 구성
                    if(data.YEAR === year){
                        create_data(o_pl_data_rel_true_data[data.CCORG_CD], data, 'CURR', 'service', o_service_total_rel_true_data, o_total_rel_true_data);
                    }else if(data.YEAR === last_year){
                        create_data(o_pl_data_rel_true_data[data.CCORG_CD], data, 'LAST', 'service', o_service_total_rel_true_data, o_total_rel_true_data);
                    }
                //대외
                }else if(data.RELSCO_YN === false){
                    //lv1, lv2에서는 delivery 테이블은 delivery 조직값만 보여줘야 하므로 ORG_TP가 delivery가 아닐 경우 조직값을 null 처리하여 제외시킴.
                    if((org_level === 'lv1' || org_level === 'lv2') && data.ORG_TP !== 'delivery'){
                        data.CCORG_CD = null;
                        data.NAME = null;
                    }
                    // 조직데이터를 담기 위한 베이스
                    if(!o_pl_data_rel_false_data[data.CCORG_CD]){
                        o_pl_data_rel_false_data[data.CCORG_CD]={ccorg_cd: data.CCORG_CD, name:data.NAME, relsco_yn:false, 
                            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
                    }

                    //년도별 조직 데이터 구성
                    if(data.YEAR === year){
                        create_data(o_pl_data_rel_false_data[data.CCORG_CD], data, 'CURR', 'service', o_service_total_rel_false_data, o_total_rel_false_data);
                    }else if(data.YEAR === last_year){
                        create_data(o_pl_data_rel_false_data[data.CCORG_CD], data, 'LAST', 'service', o_service_total_rel_false_data, o_total_rel_false_data);
                    }
                }
            })
        }

        // ack data 정리
        if((ack_pl_data?.length ?? 0) > 0){
            ack_pl_data.forEach(data=>{
                // RELSCO_YN 값이 숫자로 들어와서 boolean 값으로 변경
                if(data.RELSCO_YN === 0){ data.RELSCO_YN = false }
                else{ data.RELSCO_YN = true }
                // else if(data.RELSCO_YN === 1){ data.RELSCO_YN = true }

                // lv1, lv2에서는 ack데이터 합쳐서 삽입 하기 위해 조직값 설정
                if(data.RELSCO_YN === true){
                    if(org_level === 'lv1' || org_level === 'lv2'){
                        data.CCORG_CD = '610000';
                        data.NAME = 'ack';
                    }
                    //기존 데이터 베이스에 ack 데이터 추가
                    if(!o_pl_data_rel_true_data[data.CCORG_CD]){
                        o_pl_data_rel_true_data[data.CCORG_CD]={ccorg_cd: data.CCORG_CD, name:data.NAME, relsco_yn:true, 
                            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
                    }

                    //데이터 추가
                    if(data.YEAR === year){
                        create_data(o_pl_data_rel_true_data[data.CCORG_CD], data, 'CURR', 'service', o_service_total_rel_true_data, o_total_rel_true_data);
                    }else if(data.YEAR === last_year){
                        create_data(o_pl_data_rel_true_data[data.CCORG_CD], data, 'LAST', 'service', o_service_total_rel_true_data, o_total_rel_true_data);
                    }
                }else if(data.RELSCO_YN === false){
                    if(org_level === 'lv1' || org_level === 'lv2'){
                        data.CCORG_CD = '610000';
                        data.NAME = 'ack';
                    }
                    if(!o_pl_data_rel_false_data[data.CCORG_CD]){
                        o_pl_data_rel_false_data[data.CCORG_CD]={ccorg_cd: data.CCORG_CD, name:data.NAME, relsco_yn:false, 
                            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
                    }

                    if(data.YEAR === year){
                        create_data(o_pl_data_rel_false_data[data.CCORG_CD], data, 'CURR', 'service', o_service_total_rel_false_data, o_total_rel_false_data);
                    }else if(data.YEAR === last_year){
                        create_data(o_pl_data_rel_false_data[data.CCORG_CD], data, 'LAST', 'service', o_service_total_rel_false_data, o_total_rel_false_data);
                    }
                }
            })
        }

        // biz data 정리
        if((a_account_data?.length ?? 0) > 0){
            a_account_data.forEach(data=>{
                // RELSCO_YN 값이 숫자로 들어와서 boolean 값으로 변경
                if(data.RELSCO_YN === 0){ data.RELSCO_YN = false }
                else{ data.RELSCO_YN = true }
                // else if(data.RELSCO_YN === 1){ data.RELSCO_YN = true }

                if(data.RELSCO_YN === true){
                    if(!o_account_data_rel_true_data[data.CCORG_CD]){
                        o_account_data_rel_true_data[data.CCORG_CD]={ccorg_cd: data.CCORG_CD, name:data.NAME, relsco_yn:true, 
                            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
                    }

                    if(data.YEAR === year){
                        create_data(o_account_data_rel_true_data[data.CCORG_CD], data, 'CURR', 'biz', o_biz_total_rel_true_data);
                    }else if(data.YEAR === last_year){
                        create_data(o_account_data_rel_true_data[data.CCORG_CD], data, 'LAST', 'biz', o_biz_total_rel_true_data);
                    }
                }else if(data.RELSCO_YN === false){
                    if(!o_account_data_rel_false_data[data.CCORG_CD]){
                        o_account_data_rel_false_data[data.CCORG_CD]={ccorg_cd: data.CCORG_CD, name:data.NAME, relsco_yn:false, 
                            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
                    }

                    if(data.YEAR === year){
                        create_data(o_account_data_rel_false_data[data.CCORG_CD], data, 'CURR', 'biz', o_biz_total_rel_false_data);
                    }else if(data.YEAR === last_year){
                        create_data(o_account_data_rel_false_data[data.CCORG_CD], data, 'LAST', 'biz', o_biz_total_rel_false_data);
                    }
                }
            })
        }

        // 객체 데이터를 배열로 변경
        const a_pl_data_rel_true_data = Object.values(o_pl_data_rel_true_data);
        const a_pl_data_rel_false_data = Object.values(o_pl_data_rel_false_data);
        const a_account_data_rel_true_data = Object.values(o_account_data_rel_true_data);
        const a_account_data_rel_false_data = Object.values(o_account_data_rel_false_data);

        // 전년비
        o_total_rel_true_data.YOY = (o_total_rel_true_data?.CURR_FORECAST_AMT ?? 0) - (o_total_rel_true_data?.LAST_FORECAST_AMT ?? 0);
        o_total_rel_false_data.YOY = (o_total_rel_false_data?.CURR_FORECAST_AMT ?? 0) - (o_total_rel_false_data?.LAST_FORECAST_AMT ?? 0);
        o_biz_total_rel_true_data.YOY = (o_biz_total_rel_true_data?.CURR_FORECAST_AMT ?? 0) - (o_biz_total_rel_true_data?.LAST_FORECAST_AMT ?? 0);
        o_biz_total_rel_false_data.YOY = (o_biz_total_rel_false_data?.CURR_FORECAST_AMT ?? 0) - (o_biz_total_rel_false_data?.LAST_FORECAST_AMT ?? 0);
        o_service_total_rel_true_data.YOY = (o_service_total_rel_true_data?.CURR_FORECAST_AMT ?? 0) - (o_service_total_rel_true_data?.LAST_FORECAST_AMT ?? 0);
        o_service_total_rel_false_data.YOY = (o_service_total_rel_false_data?.CURR_FORECAST_AMT ?? 0) - (o_service_total_rel_false_data?.LAST_FORECAST_AMT ?? 0);
        if((a_pl_data_rel_true_data?.length ?? 0) > 0){
            a_pl_data_rel_true_data.forEach(data=>{
                data.YOY = (data?.CURR_FORECAST_AMT ?? 0) - (data?.LAST_FORECAST_AMT ?? 0);
            })
        }
        if((a_pl_data_rel_false_data?.length ?? 0) > 0){
            a_pl_data_rel_false_data.forEach(data=>{
                data.YOY = (data?.CURR_FORECAST_AMT ?? 0) - (data?.LAST_FORECAST_AMT ?? 0);
            })
        }
        if((a_account_data_rel_true_data?.length ?? 0) > 0){
            a_account_data_rel_true_data.forEach(data=>{
                data.YOY = (data?.CURR_FORECAST_AMT ?? 0) - (data?.LAST_FORECAST_AMT ?? 0);
            })
        }
        if((a_account_data_rel_false_data?.length ?? 0) > 0){
            a_account_data_rel_false_data.forEach(data=>{
                data.YOY = (data?.CURR_FORECAST_AMT ?? 0) - (data?.LAST_FORECAST_AMT ?? 0);
            })
        }

        // 빈배열 반환
        if(s_type.includes('actual')){
            if(!o_total_rel_true_data.CURR_SECURED_SALE_AMT && !o_total_rel_true_data.LAST_SECURED_SALE_AMT &&
                !o_total_rel_false_data.CURR_SECURED_SALE_AMT && !o_total_rel_false_data.LAST_SECURED_SALE_AMT &&
                !o_biz_total_rel_true_data.CURR_SECURED_SALE_AMT && !o_biz_total_rel_true_data.LAST_SECURED_SALE_AMT &&
                !o_biz_total_rel_false_data.CURR_SECURED_SALE_AMT && !o_biz_total_rel_false_data.LAST_SECURED_SALE_AMT &&
                !o_service_total_rel_true_data.CURR_SECURED_SALE_AMT && !o_service_total_rel_true_data.LAST_SECURED_SALE_AMT &&
                !o_service_total_rel_false_data.CURR_SECURED_SALE_AMT && !o_service_total_rel_false_data.LAST_SECURED_SALE_AMT){
                return [];
            };
        }else if(s_type.includes('forecast')){
            if(!o_total_rel_true_data.CURR_FORECAST_AMT && !o_total_rel_false_data.CURR_FORECAST_AMT &&
                !o_biz_total_rel_true_data.CURR_FORECAST_AMT && !o_biz_total_rel_false_data.CURR_FORECAST_AMT &&
                !o_service_total_rel_true_data.CURR_FORECAST_AMT &&!o_service_total_rel_false_data.CURR_FORECAST_AMT){
                return [];
            };
        }
        
        //반환 데이터 설정
        aResult.push({total:[o_total_rel_true_data, o_total_rel_false_data, o_biz_total_rel_true_data, o_biz_total_rel_false_data, o_service_total_rel_true_data, o_service_total_rel_false_data],
            biz:[...a_account_data_rel_true_data, ...a_account_data_rel_false_data], service:[...a_pl_data_rel_true_data, ...a_pl_data_rel_false_data]});
    // account 로직
    }else if(s_type.includes('acc_sale')){
        //데이터 정리 function
        function create_data(object, data, year){
            object[`${year}_SECURED_SALE_AMT`] += (data?.SECURED_SALE_AMT ?? 0);//확보
            object[`${year}_SECURED_SALE_TOTAL_AMT`] += (data?.SECURED_SALE_TOTAL_AMT ?? 0);//확보 1~12
            object[`${year}_NOT_SECURED_SALE_AMT`] += (data?.NOT_SECURED_SALE_AMT ?? 0);//미확보
            object[`${year}_FORECAST_AMT`] += (data?.FORECAST_AMT ?? 0);//추정

            o_total_data[`${year}_SECURED_SALE_AMT`] += (data?.SECURED_SALE_AMT ?? 0);//확보
            o_total_data[`${year}_SECURED_SALE_TOTAL_AMT`] += (data?.SECURED_SALE_TOTAL_AMT ?? 0);//확보 1~12
            o_total_data[`${year}_NOT_SECURED_SALE_AMT`] += (data?.NOT_SECURED_SALE_AMT ?? 0);//미확보
            o_total_data[`${year}_FORECAST_AMT`] += (data?.FORECAST_AMT ?? 0);//추정
        }

        // 컬럼추가
        s_column = `year, biz_tp_account_cd, biz_tp_account_nm`;
        s_group_by = `year, biz_tp_account_cd, biz_tp_account_nm`;
        s_where += ` and biz_tp_account_cd is not null`;
        if(s_type.includes('forecast')){
            s_secured_forecast_sale_column = Number(month) === 12 ? 0 : s_secured_forecast_sale_column;
            s_column += `, to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_sale_column} else 0 end),0)) as NOT_SECURED_SALE_AMT`;//마감월~12 미확보 데이터
            s_column += `, to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_sale_column} else sale_year_amt end),0)) as FORECAST_AMT`;//추정 데이터
            s_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else sale_year_amt end),0)) as SECURED_SALE_TOTAL_AMT`;//확보 1~12
            s_where += ` and src_type not in('WO')`;
        }else if(s_type.includes('actual')){
            s_column += `, to_double(ifnull(sum(${s_secured_sale_column}),0)) as SECURED_SALE_AMT`;//실적 데이터
            s_column += `, to_double(ifnull(sum(sale_year_amt),0)) as SECURED_SALE_TOTAL_AMT`;//확보 1~12
            s_where += ` and src_type not in('WO', 'D')`;
        }

        // sql 생성 및 실행
        let s_view1 = 'pl_wideview_view';
        // lv1, lv2가 아닐 때 lv3_ccorg_cd가 237100일 경우(CCO) view 변경
        if((org_level !== 'lv1' || org_level !== 'lv2') && lv3_ccorg_cd === '237100'){
            s_view1 = 'pl_wideview_account_view';
        }
        const sql1 = `select ${s_column} from ${s_view1} where ${s_where} group by ${s_group_by}`;
        const a_pl_data = await db.run(sql1);
        //lv1, lv2 및 cloud부문 검색시 데이터 추가 합산
//         const b_bd_n6 = ['lv1','lv2'].includes(org_level) || org_ccorg_cd === '195200';
//         if(b_bd_n6){
//             //bd_n6_cd에 값이 있는 row의 합을 EX_CLOUD에 합침.
//             const sql2 = `select ${s_column.replace('biz_tp_account_cd, biz_tp_account_nm, ', '')} from ${s_view1} where ${s_where + ' and length(bd_n6_cd) > 0'} group by year`;
//             const a_pl_etc_data = await db.run(sql2);

//             if(a_pl_etc_data?.length){
//                 if(s_type.includes('forecast')){
//                     const o_temp = {
//                         YEAR: a_pl_etc_data[0].YEAR !== '2024' ? a_pl_etc_data[0].YEAR : null,
//                         BIZ_TP_ACCOUNT_CD: 'EX_CLOUD',
//                         BIZ_TP_ACCOUNT_NM: '14. 대외Cloud',
//                         NOT_SECURED_SALE_AMT: a_pl_etc_data[0]?.NOT_SECURED_SALE_AMT ?? 0,
//                         FORECAST_AMT: a_pl_etc_data[0]?.FORECAST_AMT ?? 0,
//                         SECURED_SALE_TOTAL_AMT: a_pl_etc_data[0]?.SECURED_SALE_TOTAL_AMT ?? 0
//                     }
//                     a_pl_data.push(o_temp);
//                 }else if(s_type.includes('actual')){
//                     const o_temp = {
//                         YEAR: a_pl_etc_data[0].YEAR !== '2024' ? a_pl_etc_data[0].YEAR : null,
//                         BIZ_TP_ACCOUNT_CD: 'EX_CLOUD',
//                         BIZ_TP_ACCOUNT_NM: '14. 대외Cloud',
//                         SECURED_SALE_AMT: a_pl_etc_data[0]?.SECURED_SALE_AMT ?? 0,
//                         SECURED_SALE_TOTAL_AMT: a_pl_etc_data[0]?.SECURED_SALE_TOTAL_AMT ?? 0
//                     }
//                     a_pl_data.push(o_temp);
//                 }
//             }
//         }

        // sql 생성 및 실행(2024년도 값을 pl_account_convert_view에서 가져옴)
        let a_account_data;
        if(year === '2025' || year === '2024'){
            const s_view2 = 'pl_account_convert_view';
            let s_where2 = `year = '2024'`;
            //lv1, lv2 이거나, lv3가 cco(237100)일 경우 rodr_ccorg_cd에서 조직 값을, 이외의 경우 sale_ccorg_cd에서 조직 값을 가져옴
            if((org_level === 'lv1' || org_level === 'lv2') || lv3_ccorg_cd === '237100'){
                s_where2 += `and rodr_ccorg_cd <> ''`;
            }else{
                s_where2 += `and sale_ccorg_cd <> ''`;
            }
            s_where2 += org_level === 'lv1' ? '' : ` and ${org_col_nm} = '${org_ccorg_cd}'`;

            s_column = `year, biz_tp_account_cd`;
            if(s_type.includes('forecast')){
                s_column += `, to_double(ifnull(sum(${s_sc_sale}),0)) as SECURED_SALE_TOTAL_AMT`;//확보 1~12
                s_column += `, to_double(ifnull(sum(${s_sc_sale}),0)) as FORECAST_AMT`;//추정 데이터. 사실상 확보 1~12
            }else if(s_type.includes('actual')){
                s_column += `, to_double(ifnull(sum(${s_secured_sale_column}),0)) as SECURED_SALE_AMT`;//실적 데이터
                s_column += `, to_double(ifnull(sum(${s_sc_sale}),0)) as SECURED_SALE_TOTAL_AMT`;//확보 1~12
            }

            const sql2 = `select ${s_column} from ${s_view2} where ${s_where2} group by ${s_group_by}`;
            a_account_data = await db.run(sql2); 
        }

        // 합계 및 account 데이터 담을 변수 준비
        const o_total_data = {BIZ_TP_ACCOUNT_CD : 'total', BIZ_TP_ACCOUNT_NM : 'total',
            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_SECURED_SALE_TOTAL_AMT:0, LAST_SECURED_SALE_TOTAL_AMT:0, 
            CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
        const o_pl_data = {};

        // 데이터 작성을 위한 순환
        if((a_pl_data?.length ?? 0) > 0){
            a_pl_data.forEach(data=>{
                if(!o_pl_data[data.BIZ_TP_ACCOUNT_CD]){
                    o_pl_data[data.BIZ_TP_ACCOUNT_CD]={BIZ_TP_ACCOUNT_CD: data.BIZ_TP_ACCOUNT_CD, BIZ_TP_ACCOUNT_NM:data.BIZ_TP_ACCOUNT_NM,
                        CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_SECURED_SALE_TOTAL_AMT:0, LAST_SECURED_SALE_TOTAL_AMT:0, 
                        CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
                }

                if(Number(data.YEAR) >= 2025){
                    //선택한 년도와 데이터의 년도가 같을 경우
                    if(data.YEAR === year){
                        create_data(o_pl_data[data.BIZ_TP_ACCOUNT_CD], data, 'CURR');
                    //선택한 작년과 데이터의 년도가 같을 경우
                    }else if(data.YEAR === last_year){
                        create_data(o_pl_data[data.BIZ_TP_ACCOUNT_CD], data, 'LAST');
                    }
                }
            })
        }

        //2024년 따로 작성된 일부 데이터 합산 로직
        if(year === '2025' || year === '2024'){
            if((a_account_data?.length ?? 0) > 0){
                a_account_data.forEach(data=>{
                    if(!o_pl_data[data.BIZ_TP_ACCOUNT_CD]){
                        o_pl_data[data.BIZ_TP_ACCOUNT_CD]={BIZ_TP_ACCOUNT_CD: data.BIZ_TP_ACCOUNT_CD, BIZ_TP_ACCOUNT_NM:data.BIZ_TP_ACCOUNT_NM,
                            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_SECURED_SALE_TOTAL_AMT:0, LAST_SECURED_SALE_TOTAL_AMT:0, 
                            CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
                    }
                    //선택한 년도가 2024일 경우 금년 데이터로 사용.
                    if(year === '2024'){
                        create_data(o_pl_data[data.BIZ_TP_ACCOUNT_CD], data, 'CURR');
                    //선택한 년도가 2025일 경우 작년 데이터로 사용.
                    }else if(year === '2025'){
                        create_data(o_pl_data[data.BIZ_TP_ACCOUNT_CD], data, 'LAST');
                    }
                })
            }
        }

        //1,2 레벨 검색시 자회사 데이터 추가 로직
        if(org_level === 'lv1' || org_level === 'lv2'){
            let sc_where = date_where + ' and biz_tp_account_cd is not null';
            let sc_column = 'year, biz_tp_account_cd, biz_tp_account_nm';
            if(s_type.includes('forecast')){
                s_secured_forecast_sale_column = Number(month) === 12 ? 0 : s_secured_forecast_sale_column;
                sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_sale_column} else 0 end),0)) as NOT_SECURED_SALE_AMT`;//마감월~12 미확보 데이터
                sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_sale_column} else ${s_sc_sale} end),0)) as FORECAST_AMT`;//추정 데이터
                sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_sc_sale} end),0)) as SECURED_SALE_TOTAL_AMT`;//확보 1~12
                sc_where += ` and src_type not in('WO')`
            }else if(s_type.includes('actual')){
                sc_column += `, to_double(ifnull(sum(${s_secured_sale_column}),0)) as SECURED_SALE_AMT`;//실적 데이터
                sc_column += `, to_double(ifnull(sum(${s_sc_sale}),0)) as SECURED_SALE_TOTAL_AMT`;//확보 1~12
                sc_where += ` and src_type not in('WO', 'D')`
            }

            //데이터 호출
            const sc_add_query = `select ${sc_column} from sc_pl_wideview_view where ${sc_where} group by year, biz_tp_account_cd, biz_tp_account_nm`;
            const sc_add_data = await db.run(sc_add_query);

            //데이터 삽입
            if((sc_add_data?.length ?? 0) > 0){
                sc_add_data.forEach(data=>{
                    if(!o_pl_data[data.BIZ_TP_ACCOUNT_CD]){
                        o_pl_data[data.BIZ_TP_ACCOUNT_CD]={BIZ_TP_ACCOUNT_CD: data.BIZ_TP_ACCOUNT_CD, BIZ_TP_ACCOUNT_NM:data.BIZ_TP_ACCOUNT_NM,
                            CURR_SECURED_SALE_AMT:0, LAST_SECURED_SALE_AMT:0, CURR_SECURED_SALE_TOTAL_AMT:0, LAST_SECURED_SALE_TOTAL_AMT:0, 
                            CURR_NOT_SECURED_SALE_AMT:0, LAST_NOT_SECURED_SALE_AMT:0, CURR_FORECAST_AMT:0, LAST_FORECAST_AMT:0};
                    }

                    if(data.YEAR === year){
                        create_data(o_pl_data[data.BIZ_TP_ACCOUNT_CD], data, 'CURR');
                    }else if(data.YEAR === last_year){
                        create_data(o_pl_data[data.BIZ_TP_ACCOUNT_CD], data, 'LAST');
                    }
                })
            }
        }
        
        // 객체 데이터를 배열로 변경
        const a_result = Object.values(o_pl_data);
        
        // yoy 구하기
        if((a_result?.length ?? 0) > 0){
            a_result.forEach(data=>{
                //개별 account의의 yoy
                data.YOY = (data?.CURR_FORECAST_AMT ?? 0) - (data?.LAST_FORECAST_AMT ?? 0);
            })
        }
        o_total_data.YOY = (o_total_data?.CURR_FORECAST_AMT ?? 0) - (o_total_data?.LAST_FORECAST_AMT ?? 0);

        // 빈배열 반환
        if(s_type.includes('actual')){
            if(!o_total_data.CURR_SECURED_SALE_AMT && !o_total_data.LAST_SECURED_SALE_AMT){
                return [];
            };
        }else if(s_type.includes('forecast')){
            if(!o_total_data.CURR_FORECAST_AMT){
                return [];
            };
        }
        
        //반환을 위한 구성
        aResult.push({total:o_total_data, pl:a_result});
    // 고객사일 경우
    }else if(s_type.includes('cstco')){
        //입력받은 account_cd
        const s_account_cd = req?.data?.account_cd;
        //account_cd 값이 없다면 리턴.
        if(!s_account_cd){
            return [];
        }

        //금년만 검색하므로 날짜 조건 변경
        date_where = `year = '${year}' and month = '${s_version_month}'`;
        if(month === '12'){
            date_where = `year = '${year}' and month >= '${s_version_month}'`;
        }

        let cstco_view = 'pl_wideview_view';
        // lv1, lv2가 아닐 때 lv3_ccorg_cd가 237100일 경우(CCO) view 변경
        if((org_level !== 'lv1' || org_level !== 'lv2') && lv3_ccorg_cd === '237100'){
            cstco_view = 'pl_wideview_account_view';
        }

        //고객사 검색 조건
        let cstco_column = `cstco_cd, cstco_nm`;
        let cstco_where = date_where + ` and biz_tp_account_cd = '${s_account_cd}' and src_type <> 'WO'`;
        cstco_where += org_level === 'lv1' ? '' : ` and ${org_col_nm} = '${org_ccorg_cd}'`;
        let cstco_group_by = `cstco_cd, cstco_nm`;

        // 확보 추정은 12월 검색시 값은 0
        s_secured_forecast_sale_column = Number(month) === 12 ? 0 : s_secured_forecast_sale_column;
        // 실적은 확보, 추정은 확보 전체, 미확보, 추정
        if(s_type.includes('actual')){
            cstco_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_secured_sale_column} end),0)) as SECURED_SALE_AMT`;
        }else if(s_type.includes('forecast')){
            cstco_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else sale_year_amt end),0)) as SECURED_SALE_TOTAL_AMT`;
            cstco_column += `, to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_sale_column} else 0 end),0)) as NOT_SECURED_SALE_AMT`;
            cstco_column += `, to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_sale_column} else sale_year_amt end),0)) as FORECAST_SALE_AMT`;
        }
        //sql 작성
        const cstco_query = `select ${cstco_column} from ${cstco_view} where ${cstco_where} group by ${cstco_group_by}`;
        //데이터 호출
        const cstco_data = await db.run(cstco_query);

        // 데이터 기타값 분리
        const cstco_curr_data = cstco_data.filter(oData => oData.CSTCO_CD !== '1111111111');
        const cstco_curr_etc_data = cstco_data.filter(oData => oData.CSTCO_CD === '1111111111');

        // 매출 기준 상위 5개의 항목 slice. 나머지는 etc
        let a_cstco_curr_sale_data, a_cstco_curr_etc_sale_data;
        if(s_type.includes('actual')){
            a_cstco_curr_sale_data = cstco_curr_data.sort((oItem1, oItem2) => oItem2.SECURED_SALE_AMT - oItem1.SECURED_SALE_AMT).slice(0, 5);
            a_cstco_curr_etc_sale_data = cstco_curr_data.sort((oItem1, oItem2) => oItem2.SECURED_SALE_AMT - oItem1.SECURED_SALE_AMT).slice(5);
        }else if(s_type.includes('forecast')){
            a_cstco_curr_sale_data = cstco_curr_data.sort((oItem1, oItem2) => oItem2.FORECAST_SALE_AMT - oItem1.FORECAST_SALE_AMT).slice(0, 5);
            a_cstco_curr_etc_sale_data = cstco_curr_data.sort((oItem1, oItem2) => oItem2.FORECAST_SALE_AMT - oItem1.FORECAST_SALE_AMT).slice(5);
        }
        // 상위 5개를 제외한 값을 기존에 분리한 기타값에 추가
        cstco_curr_etc_data.push(...a_cstco_curr_etc_sale_data);

        // 상위 5개 항목 데이터 정리
        const a_result = [];
        a_cstco_curr_sale_data.forEach((o_curr_data, i) => {
            // 전년 동기 고객 데이터
            a_result.push({
                CSTCO_NM: (o_curr_data.CSTCO_NM?.length ?? 0 ) > 0 ? o_curr_data.CSTCO_NM : `기타(${o_curr_data.CSTCO_CD})`, // 고객명이 있을 경우 고객명, 없을 경우 기타(고객코드)
                SORT_ORDER: ++i,
                SECURED_SALE_AMT: o_curr_data?.SECURED_SALE_AMT ?? 0,
                SECURED_SALE_TOTAL_AMT: o_curr_data?.SECURED_SALE_TOTAL_AMT ?? 0,
                NOT_SECURED_SALE_AMT: o_curr_data?.NOT_SECURED_SALE_AMT ?? 0,
                FORECAST_SALE_AMT: o_curr_data?.FORECAST_SALE_AMT ?? 0
            });
        })

        //기타 항목 합계
        const etc_data = {
            CSTCO_NM: '기타',
            SORT_ORDER: 999,
            SECURED_SALE_AMT: cstco_curr_etc_data.reduce((iSum, oData)=>iSum += oData?.SECURED_SALE_AMT ?? 0 ,0),
            SECURED_SALE_TOTAL_AMT: cstco_curr_etc_data.reduce((iSum, oData)=>iSum += oData?.SECURED_SALE_TOTAL_AMT ?? 0 ,0),
            NOT_SECURED_SALE_AMT: cstco_curr_etc_data.reduce((iSum, oData)=>iSum += oData?.NOT_SECURED_SALE_AMT ?? 0 ,0),
            FORECAST_SALE_AMT: cstco_curr_etc_data.reduce((iSum, oData)=>iSum += oData?.FORECAST_SALE_AMT ?? 0 ,0)
        }

        //기타 값이 있다면 push
        if((s_type.includes('actual') && etc_data?.SECURED_SALE_AMT) || (s_type.includes('forecast') && etc_data?.FORECAST_SALE_AMT)){
            a_result.push(etc_data);
        }
        
        //1,2 레벨 검색시 자회사 데이터 추가 로직
        if(org_level === 'lv1' || org_level === 'lv2'){
            let sc_where = date_where + ` and biz_tp_account_cd = '${s_account_cd}' and src_type <> 'WO'`;
            let sc_column = 'biz_tp_account_cd, biz_tp_account_nm';
            if(s_type.includes('forecast')){
                sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_sc_sale} end),0)) as SECURED_SALE_TOTAL_AMT`;
                sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_sale_column} else 0 end),0)) as NOT_SECURED_SALE_AMT`;
                sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then ${s_secured_forecast_sale_column} else ${s_sc_sale} end),0)) as FORECAST_SALE_AMT`;
            }else if(s_type.includes('actual')){
                sc_column += `, to_double(ifnull(sum(case when src_type = 'D' then 0 else ${s_secured_sale_column} end),0)) as SECURED_SALE_AMT`;
            }

            //데이터 호출
            const sc_add_query = `select ${sc_column} from sc_pl_wideview_view where ${sc_where} group by biz_tp_account_cd, biz_tp_account_nm`;
            const sc_add_data = await db.run(sc_add_query);

            //데이터 삽입
            if((sc_add_data?.length ?? 0) > 0){
                const sc_data = {
                    CSTCO_NM: '자회사',
                    SORT_ORDER: 998,
                    SECURED_SALE_AMT: sc_add_data.reduce((iSum, oData)=>iSum += oData?.SECURED_SALE_AMT ?? 0 ,0),
                    SECURED_SALE_TOTAL_AMT: sc_add_data.reduce((iSum, oData)=>iSum += oData?.SECURED_SALE_TOTAL_AMT ?? 0 ,0),
                    NOT_SECURED_SALE_AMT: sc_add_data.reduce((iSum, oData)=>iSum += oData?.NOT_SECURED_SALE_AMT ?? 0 ,0),
                    FORECAST_SALE_AMT: sc_add_data.reduce((iSum, oData)=>iSum += oData?.FORECAST_SALE_AMT ?? 0 ,0)
                }
                a_result.push(sc_data);
                cstco_data.push(sc_data);
            }
        }

        //전체 데이터 + lv1, lv2일 경우 자회사 데이터까지 합친 값을 합계로 구함
        const total_data = {
            CSTCO_NM: '합계',
            SORT_ORDER: 0,
            SECURED_SALE_AMT: cstco_data.reduce((iSum, oData)=>iSum += oData?.SECURED_SALE_AMT ?? 0 ,0),
            SECURED_SALE_TOTAL_AMT: cstco_data.reduce((iSum, oData)=>iSum += oData?.SECURED_SALE_TOTAL_AMT ?? 0 ,0),
            NOT_SECURED_SALE_AMT: cstco_data.reduce((iSum, oData)=>iSum += oData?.NOT_SECURED_SALE_AMT ?? 0 ,0),
            FORECAST_SALE_AMT: cstco_data.reduce((iSum, oData)=>iSum += oData?.FORECAST_SALE_AMT ?? 0 ,0),
        }
        //값이 없다면 빈배열 리턴
        if((s_type.includes('actual') && !total_data?.SECURED_SALE_AMT) || (s_type.includes('forecast') && !total_data?.FORECAST_SALE_AMT)){
            return [];
        }

        a_result.unshift(total_data);
        return a_result;
    }
    
    return aResult;
}