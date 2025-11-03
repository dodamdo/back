/**
 * offshoring 데이터 function 화
 * @param {String} year 검색연도
 * @param {String} month 검색월
 * @param {Object} orgInfo 조직데이터
 * @param {String} s_type 조직정보가 사용되는 유형 (실적PL actual, 실적PLDetail actual_detail, 추정PL forecast, 추정PLDetail forecast_detail)
 * @returns {Array}
 */
module.exports = async function (req, orgInfo, s_type) {
    // 결과값
    const aResult = []
    // cds 모듈을 통한 DB 커넥트
    const db = await cds.connect.to('db');

    // function 입력 파라미터
    const { year, month, org_tp } = req.data;
    const s_version_month = req.data.version_month;

    // 조직 데이터
    const org_level = orgInfo.org_level;
    const org_col_nm = org_level + "_ccorg_cd";
    const rodr_org_col_nm = "rodr_" + org_level + "_ccorg_cd";
    const org_ccorg_cd = orgInfo.org_ccorg_cd;
    const lv3_ccorg_cd = orgInfo.lv3_ccorg_cd;
    
    const last_year = (Number(year) - 1).toString();

    // 공통 조회 조건
    let s_child_level = ['div','hdqt'].includes(org_level) ? 'hdqt' : 'div';
    let s_rodr_child_level = ['div','hdqt'].includes(org_level) ? 'rodr_hdqt' : 'rodr_div';

    // 컬럼 설정(매출, 수주 용 나눠서 진행. rodr = 수주)
    let s_column = `year, division`;

    // 추가할 컬럼 작성
    const a_secured_oi_column = [];
    const a_secured_mm_column = [];
    const a_secured_forecast_oi_column = [];
    const a_secured_forecast_mm_column = [];
    for (let i = 1; i <= 12; i++) {
        if (i <= Number(month)) {
            a_secured_oi_column.push(`oi_m${i}_amt`);
            a_secured_mm_column.push(`mm_m${i}_amt`);
        }else{
            a_secured_forecast_oi_column.push(`oi_m${i}_amt`);
            a_secured_forecast_mm_column.push(`mm_m${i}_amt`);
        };
    };
    const s_secured_oi_column = a_secured_oi_column.join('+');
    const s_secured_mm_columns = a_secured_mm_column.join('+');
    const s_secured_forecast_oi_column = Number(month) === 12 ? 0 : a_secured_forecast_oi_column.join('+');
    const s_secured_forecast_mm_column = Number(month) === 12 ? 0 : a_secured_forecast_mm_column.join('+');

    //column 설정
    //좌측 oi 테이블에 표시되는 값은 oi 효과
    s_column += `, to_double(ifnull(sum(case when division = 1 then oi_year_amt else 0 end),0)) as SECURED_OI_TOTAL_AMT`;
    s_column += `, to_double(ifnull(sum(case when division = 1 then ${s_secured_oi_column} else 0 end),0)) as SECURED_OI_AMT`;
    s_column += `, to_double(ifnull(sum(case when division = 1 then ${s_secured_forecast_oi_column} else 0 end),0)) as SECURED_FORECAST_OI_AMT`;
    s_column += `, to_double(ifnull(sum(case when division = 2 then ${s_secured_forecast_oi_column} else 0 end),0)) as NOT_SECURED_OI_AMT`;

    // where 설정
    let s_where = '';
    // month에 따라서 year, month조건 변경
    let date_where = `(year = '${last_year}' or (year = '${year}' and month = '${s_version_month}'))`;
    if(month === '12'){
        date_where = `(year = '${last_year}' or (year = '${year}' and month >= '${s_version_month}'))`;
    }
    s_where = date_where;

    // group by 설정
    let s_group_by = `year, division`;

    // 조건에 따른 column, where, group by 설정
    // 디테일 페이지가 아닐 경우
    if(!s_type.includes('detail')){
        //lv1일 경우(좌측 oi 테이블에는 service 조직의 데이터를 보여주므로 sale_ccorg_cd에 입력된 조직의 값으로 데이터를 가져 온다)
        if(org_level === 'lv1'){
            s_where += ` and sale_ccorg_cd <> 'deselect'`;
        //lv2일 경우(조직 lv2 ccorg_cd로 검색)
        }else if(org_level === 'lv2'){
            s_where += ` and sale_ccorg_cd <> 'deselect' and ${org_col_nm} = '${org_ccorg_cd}'`;
        //lv1, lv2가 아닐 경우
        }else{
            //lv3가 cco(237100)하위 조직의 경우 rodr_ccorg_cd에 입력된 조직의 데이터를 가져 온다.
            if(lv3_ccorg_cd === '237100'){
                s_where += ` and rodr_ccorg_cd <> 'deselect' and ${rodr_org_col_nm} = '${org_ccorg_cd}'`;
            //이외의 조직은 sale_ccorg_cd에 입력된 조직의 데이터를 가져 온다.
            }else{
                s_where += ` and sale_ccorg_cd <> 'deselect' and ${org_col_nm} = '${org_ccorg_cd}'`;
            }
        }
    // 디테일 페이지
    }else{
        //디테일 페이지에서는 oi효과와 mm 값을 표시해야 하므로 mm 컬럼 추가
        s_column += `, to_double(ifnull(sum(case when division = 1 then mm_year_amt else 0 end),0)) as SECURED_MM_TOTAL_AMT`;
        s_column += `, to_double(ifnull(sum(case when division = 1 then ${s_secured_mm_columns} else 0 end),0)) as SECURED_MM_AMT`;
        s_column += `, to_double(ifnull(sum(case when division = 1 then ${s_secured_forecast_mm_column} else 0 end),0)) as SECURED_FORECAST_MM_AMT`;
        s_column += `, to_double(ifnull(sum(case when division = 2 then ${s_secured_forecast_mm_column} else 0 end),0)) as NOT_SECURED_MM_AMT`;

        //lv1, lv2일 경우
        if(org_level === 'lv1' || org_level === 'lv2'){
            //biz일 경우(lv1, lv2는 biz와 service 탭이 나뉘어 org_tp 값을 보내고 있으므로 그 값에 따라 검색 컬럼 선택)
            if(org_tp === 'account'){
                s_column += `, rodr_lv3_ccorg_cd as lv3_ccorg_cd, ${s_rodr_child_level}_ccorg_cd as org_ccorg_cd, ${s_rodr_child_level}_name as name`;
                s_group_by += `, rodr_lv3_ccorg_cd, ${s_rodr_child_level}_ccorg_cd, ${s_rodr_child_level}_name`;
                //lv1일 경우
                if(org_level === 'lv1'){
                    s_where += ` and rodr_ccorg_cd <> 'deselect'`;
                //lv2일 경우
                }else{
                    s_where += ` and rodr_ccorg_cd <> 'deselect' and ${rodr_org_col_nm} = '${org_ccorg_cd}'`;
                }
            //service일 경우
            }else{
                s_column += `, lv3_ccorg_cd as lv3_ccorg_cd, ${s_child_level}_ccorg_cd as org_ccorg_cd, ${s_child_level}_name as name`;
                s_group_by += `, lv3_ccorg_cd, ${s_child_level}_ccorg_cd, ${s_child_level}_name`;
                //lv1일 경우
                if(org_level === 'lv1'){
                    s_where += ` and sale_ccorg_cd <> 'deselect'`;
                //lv2일 경우
                }else{
                    s_where += ` and sale_ccorg_cd <> 'deselect' and ${org_col_nm} = '${org_ccorg_cd}'`;
                }
            }
        //lv1, lv2가 아닐 경우
        //lv3 이하는 디테일 페이지 탭이 없어지므로 lv3 조직이 cco(237100)일 경우 rodr 컬럼에서 데이터를 가져오고, 이외의 경우는 sale 컬럼에서 가져온다.
        }else{
            if(lv3_ccorg_cd === '237100'){
                s_column += `, rodr_lv3_ccorg_cd as lv3_ccorg_cd, ${s_rodr_child_level}_ccorg_cd as org_ccorg_cd, ${s_rodr_child_level}_name as name`;
                s_group_by += `, rodr_lv3_ccorg_cd, ${s_rodr_child_level}_ccorg_cd, ${s_rodr_child_level}_name`;
                s_where += ` and rodr_ccorg_cd <> 'deselect' and ${rodr_org_col_nm} = '${org_ccorg_cd}'`;
            }else{
                s_column += `, lv3_ccorg_cd as lv3_ccorg_cd, ${s_child_level}_ccorg_cd as org_ccorg_cd, ${s_child_level}_name as name`;
                s_group_by += `, lv3_ccorg_cd, ${s_child_level}_ccorg_cd, ${s_child_level}_name`;
                s_where += ` and sale_ccorg_cd <> 'deselect' and ${org_col_nm} = '${org_ccorg_cd}'`;
            }
        }
    }

    // sql 생성
    const sql = `select ${s_column} from pl_offshoring_view where ${s_where} group by ${s_group_by}`;
    
    // sql 실행
    const a_offshoring_data = await db.run(sql);

    // detail이 아닐 경우
    if(!s_type.includes('detail')){
        // 데이터 가공 function
        function create_data(object, data, year){
            object[`${year}_SECURED_OI_AMT`] += data?.SECURED_OI_AMT ?? 0;
            object[`${year}_SECURED_OI_TOTAL_AMT`] += data?.SECURED_OI_TOTAL_AMT ?? 0;
            object[`${year}_SECURED_FORECAST_OI_AMT`] += data?.SECURED_FORECAST_OI_AMT ?? 0;
            object[`${year}_NOT_SECURED_OI_AMT`] += data?.NOT_SECURED_OI_AMT ?? 0;
        }

        // total 베이스 데이터
        const o_total_data = {ccorg_cd:'total', name:'total',
            CURR_SECURED_OI_AMT:0, LAST_SECURED_OI_AMT:0, CURR_SECURED_OI_TOTAL_AMT:0, LAST_SECURED_OI_TOTAL_AMT:0, 
            CURR_SECURED_FORECAST_OI_AMT:0, LAST_SECURED_FORECAST_OI_AMT:0, CURR_NOT_SECURED_OI_AMT:0, LAST_NOT_SECURED_OI_AMT:0};

        if((a_offshoring_data?.length ?? 0) > 0){
            a_offshoring_data.forEach(data=>{
                if(data.YEAR === year){
                    create_data(o_total_data, data, 'CURR');
                }else if(data.YEAR === last_year){
                    create_data(o_total_data, data, 'LAST');
                }
            })
        }

        aResult.push(o_total_data);
    //detail 일 경우
    }else{
        // 데이터가 없을 경우 빈배열 반환
        if((a_offshoring_data?.length ?? 0) === 0){
            return [];
        }

        // 데이터 가공 function
        function create_data(object, data, year){
            object[`${year}_SECURED_OI_AMT`] += data?.SECURED_OI_AMT ?? 0;
            object[`${year}_SECURED_FORECAST_OI_AMT`] += data?.SECURED_FORECAST_OI_AMT ?? 0;
            object[`${year}_SECURED_OI_TOTAL_AMT`] += data?.SECURED_OI_TOTAL_AMT ?? 0;
            object[`${year}_NOT_SECURED_OI_AMT`] += data?.NOT_SECURED_OI_AMT ?? 0;

            object[`${year}_SECURED_MM_AMT`] += data?.SECURED_MM_AMT ?? 0;
            object[`${year}_SECURED_FORECAST_MM_AMT`] += data?.SECURED_FORECAST_MM_AMT ?? 0;
            object[`${year}_SECURED_MM_TOTAL_AMT`] += data?.SECURED_MM_TOTAL_AMT ?? 0;
            object[`${year}_NOT_SECURED_MM_AMT`] += data?.NOT_SECURED_MM_AMT ?? 0;
        }

        // 합계 값 object 준비
        const o_total_data={ccorg_cd:'total', name:'total',
            CURR_SECURED_OI_AMT:0, LAST_SECURED_OI_AMT:0, CURR_SECURED_FORECAST_OI_AMT:0, LAST_SECURED_FORECAST_OI_AMT:0, CURR_SECURED_OI_TOTAL_AMT:0, LAST_SECURED_OI_TOTAL_AMT:0,
            CURR_SECURED_FORECAST_OI_AMT:0, LAST_SECURED_FORECAST_OI_AMT:0, CURR_NOT_SECURED_OI_AMT:0, LAST_NOT_SECURED_OI_AMT:0,
            CURR_SECURED_MM_AMT:0, LAST_SECURED_MM_AMT:0, CURR_SECURED_FORECAST_MM_AMT:0, LAST_SECURED_FORECAST_MM_AMT:0, CURR_SECURED_MM_TOTAL_AMT:0, LAST_SECURED_MM_TOTAL_AMT:0,
            CURR_SECURED_FORECAST_MM_AMT:0, LAST_SECURED_FORECAST_MM_AMT:0, CURR_NOT_SECURED_MM_AMT:0, LAST_NOT_SECURED_MM_AMT:0};

        //  데이터 순환 및 정리
        const o_offshoring_data={};
        a_offshoring_data.forEach(data=>{
            //lv1, lv2 일 경우 ackerton 하위 조직은 ackerton으로 묶어 준다.
            if((org_level === 'lv1' || org_level === 'lv2') && org_tp === 'delivery' && data.LV3_CCORG_CD === '610000'){
                data.ORG_CCORG_CD = '610000';
                data.NAME = 'ack';
            }

            //object 세부 생성
            if(!o_offshoring_data[data.ORG_CCORG_CD]){
                o_offshoring_data[data.ORG_CCORG_CD] = {ccorg_cd:data.ORG_CCORG_CD, name:data.NAME,
                    CURR_SECURED_OI_AMT:0, LAST_SECURED_OI_AMT:0, CURR_SECURED_FORECAST_OI_AMT:0, LAST_SECURED_FORECAST_OI_AMT:0, CURR_SECURED_OI_TOTAL_AMT:0, LAST_SECURED_OI_TOTAL_AMT:0,
                    CURR_SECURED_FORECAST_OI_AMT:0, LAST_SECURED_FORECAST_OI_AMT:0, CURR_NOT_SECURED_OI_AMT:0, LAST_NOT_SECURED_OI_AMT:0,
                    CURR_SECURED_MM_AMT:0, LAST_SECURED_MM_AMT:0, CURR_SECURED_FORECAST_MM_AMT:0, LAST_SECURED_FORECAST_MM_AMT:0, CURR_SECURED_MM_TOTAL_AMT:0, LAST_SECURED_MM_TOTAL_AMT:0,
                    CURR_SECURED_FORECAST_MM_AMT:0, LAST_SECURED_FORECAST_MM_AMT:0, CURR_NOT_SECURED_MM_AMT:0, LAST_NOT_SECURED_MM_AMT:0};
            }

            //년도별 호출
            if(data.YEAR === year){
                //조직
                create_data(o_offshoring_data[data.ORG_CCORG_CD], data, 'CURR');
                //합계
                create_data(o_total_data, data, 'CURR');
            }else if(data.YEAR === last_year){
                create_data(o_offshoring_data[data.ORG_CCORG_CD], data, 'LAST');
                create_data(o_total_data, data, 'LAST');
            }
        })

        // 객체 데이터를 배열로 변경
        const a_result = Object.values(o_offshoring_data);

        // 반환 데이터
        aResult.push({total:o_total_data, offshoring:a_result});
    }
    return aResult;
}