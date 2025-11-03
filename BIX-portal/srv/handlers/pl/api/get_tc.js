const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');

module.exports = (srv) => {
    srv.on('get_tc', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            // await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            let oResult = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            /**
             * TC I/F 테이블
             */
            const if_tc = db.entities('pl').tc_view
            // =================================================================================

            // function 입력 파라미터
            const { year, month } = req.data;

            // year 파라미터 의 전, 후 연도 설정
            const last_year = (Number(year) - 1).toString();
            const next_year = (Number(year) + 1).toString();

            // 1월부터 month 파라미터+1 까지의 배열 정의
            const i_month = Number(month);
            const a_month = []
            const i_index = month === '12' ? 12 : i_month+1
            for(let i = 1; i<=i_index; i++){
                a_month.push(i.toString().padStart(2,'0'))
            }
            
            //Working Group(WG) I/F 테이블 조회 컬럼
            let tc_col_list = [
                'ver',
                'year',
                'month',
                'prj_no',
                'prj_nm',
                'rodr_ccorg_cd',
                'sale_ccorg_cd',
                'is_delivery',
                'is_total_cc',
                'org_tp',
                'org_level',
                'org_id',
                'org_ccorg_cd',
                'org_order',
                'org_parent',
                'org_name',
                'lv1_id',
                'lv1_name',
                'lv1_ccorg_cd',
                'lv2_id',
                'lv2_name',
                'lv2_ccorg_cd',
                'lv3_id',
                'lv3_name',
                'lv3_ccorg_cd',
                'div_id',
                'div_name',
                'div_ccorg_cd',
                'hdqt_id',
                'hdqt_name',
                'hdqt_ccorg_cd',
                'team_id',
                'team_name',
                'team_ccorg_cd',
                'rodr_is_delivery',
                'rodr_is_total_cc',
                'rodr_org_tp',
                'rodr_org_level',
                'rodr_org_id',
                'rodr_org_ccorg_cd',
                'rodr_org_order',
                'rodr_org_parent',
                'rodr_org_name',
                'rodr_lv1_id',
                'rodr_lv1_name',
                'rodr_lv1_ccorg_cd',
                'rodr_lv2_id',
                'rodr_lv2_name',
                'rodr_lv2_ccorg_cd',
                'rodr_lv3_id',
                'rodr_lv3_name',
                'rodr_lv3_ccorg_cd',
                'rodr_div_id',
                'rodr_div_name',
                'rodr_div_ccorg_cd',
                'rodr_hdqt_id',
                'rodr_hdqt_name',
                'rodr_hdqt_ccorg_cd',
                'rodr_team_id',
                'rodr_team_name',
                'rodr_team_ccorg_cd',
                'sale_m1_amt',
                'sale_m2_amt',
                'sale_m3_amt',
                'sale_m4_amt',
                'sale_m5_amt',
                'sale_m6_amt',
                'sale_m7_amt',
                'sale_m8_amt',
                'sale_m9_amt',
                'sale_m10_amt',
                'sale_m11_amt',
                'sale_m12_amt',
                'prj_prfm_m1_amt',
                'prj_prfm_m2_amt',
                'prj_prfm_m3_amt',
                'prj_prfm_m4_amt',
                'prj_prfm_m5_amt',
                'prj_prfm_m6_amt',
                'prj_prfm_m7_amt',
                'prj_prfm_m8_amt',
                'prj_prfm_m9_amt',
                'prj_prfm_m10_amt',
                'prj_prfm_m11_amt',
                'prj_prfm_m12_amt',
                'margin_m1_amt',
                'margin_m2_amt',
                'margin_m3_amt',
                'margin_m4_amt',
                'margin_m5_amt',
                'margin_m6_amt',
                'margin_m7_amt',
                'margin_m8_amt',
                'margin_m9_amt',
                'margin_m10_amt',
                'margin_m11_amt',
                'margin_m12_amt'
            ]

            // 조건 - 연도, 월 배열
            let tc_where_conditions = {year:year,month:{in:a_month}}

            // 조건 - 연도
            let last_tc_where_conditions = {year:last_year}

            // 조건 - 연도, 월
            let next_tc_where_conditions = {year:next_year,month:'01'}
            
            // DB 쿼리 실행 (병렬)
            const [tc_data,last_tc_data,next_tc_data] = await Promise.all([
                SELECT.from(if_tc).where(tc_where_conditions).columns(tc_col_list),
                SELECT.from(if_tc).where(last_tc_where_conditions).columns(tc_col_list),
                SELECT.from(if_tc).where(next_tc_where_conditions).columns(tc_col_list)
            ])

            /**
             * rodr_ccorg_cd, sale_ccorg_cd 오름차순으로 정렬
             */
            let a_sort_field = [
                { field: "rodr_ccorg_cd", order: "asc" },
                { field: "sale_ccorg_cd", order: "asc" }
            ];

            // year 파라미터 -1에 해당하는 데이터 정리
            for (let i = 1; i <= 12; i++) {
                let s_month = i.toString().padStart(2, '0')
                let a_tc = last_tc_data.filter(tc => tc.month === s_month)
                if(a_tc.length>0){
                    a_tc = sort_array(a_tc,a_sort_field)
                    oResult.push({ name: `${last_year}년 ${i}월`, count: a_tc.length, value: a_tc, year: last_year, month: i })
                }
            }

            // year 파라미터에 해당하는 데이터 정리
            a_month.forEach(m => {
                let a_tc = tc_data.filter(tc => tc.month === m)
                if(a_tc.length>0){
                    a_tc = sort_array(a_tc,a_sort_field)
                    oResult.push({name:`${year}년 ${Number(m)}월`, count:a_tc.length, value:a_tc, year: year, month: Number(m), highlight : month === m })
                }
            })
            
            // month 파라미터가 12일 경우 year 파라미터 +1에 해당하는 데이터 정리
            if(month === '12'){
                if(next_tc_data.length>0){
                    oResult.push({name:`${next_year}년 1월`, count:next_tc_data.length, value:next_tc_data, year: next_year, month: 1 })
                }
            }

            return oResult
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}