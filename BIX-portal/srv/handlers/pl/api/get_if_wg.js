const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');

module.exports = (srv) => {
    srv.on('get_if_wg', async (req) => {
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
             * Working Group(WG) I/F 테이블
             */
            const if_wg = db.entities('pl').if_wg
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
            let wg_col_list = [
                'flag',
                'year',
                'month',
                'prj_no',
                'rodr_ccorg_cd',
                'sale_ccorg_cd',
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
                'margin_m12_amt',
            ]

            // 조건 - 연도, 월 배열
            let wg_where_conditions = {year:year,month:{in:a_month}}

            // 조건 - 연도
            let last_wg_where_conditions = {year:last_year}

            // 조건 - 연도, 월
            let next_wg_where_conditions = {year:next_year,month:'01'}
            
            // DB 쿼리 실행 (병렬)
            const [wg_data,last_wg_data,next_wg_data] = await Promise.all([
                SELECT.from(if_wg).where(wg_where_conditions).columns(wg_col_list),
                SELECT.from(if_wg).where(last_wg_where_conditions).columns(wg_col_list),
                SELECT.from(if_wg).where(next_wg_where_conditions).columns(wg_col_list)
            ])

            /**
             * rodr_ccorg_cd, sale_ccorg_cd 오름차순으로 정렬
             */
            let a_sort_field = [
                { field: "rodr_ccorg_cd", order: "asc" },
                { field: "sale_ccorg_cd", order: "asc" },
            ];

            // year 파라미터 -1에 해당하는 데이터 정리
            for (let i = 1; i <= 12; i++) {
                let s_month = i.toString().padStart(2, '0')
                let a_wg = last_wg_data.filter(wg => wg.month === s_month)
                if(a_wg.length>0){
                    a_wg = sort_array(a_wg,a_sort_field)
                    oResult.push({ name: `${last_year}년 ${i}월`, count: a_wg.length, value: a_wg, year: last_year, month: i })
                }
            }

            // year 파라미터에 해당하는 데이터 정리
            a_month.forEach(m => {
                let a_wg = wg_data.filter(wg => wg.month === m)
                if(a_wg.length>0){
                    a_wg = sort_array(a_wg,a_sort_field)
                    oResult.push({name:`${year}년 ${Number(m)}월`, count:a_wg.length, value:a_wg, year: year, month: Number(m), highlight : month === m })
                }
            })
            
            // month 파라미터가 12일 경우 year 파라미터 +1에 해당하는 데이터 정리
            if(month === '12'){
                if(next_wg_data.length>0){
                    oResult.push({name:`${next_year}년 1월`, count:next_wg_data.length, value:next_wg_data, year: next_year, month: 1 })
                }
            }

            return oResult
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}