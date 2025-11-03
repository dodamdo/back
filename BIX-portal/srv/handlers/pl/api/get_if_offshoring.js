const sort_array = require('../../function/sort_array');

module.exports = (srv) => {
    srv.on('get_if_offshoring', async (req) => {
        try{
            /**
             * API 리턴값 담을 배열 선언
             */
            let oResult = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            /**
             * offshoring I/F 테이블
             */
            const if_offshoring = db.entities('pl').if_offshoring
            // =================================================================================

            // function 입력 파라미터
            const { year, month } = req.data;

            // year 파라미터 의 전, 후 연도 설정
            const last_year = (Number(year) - 1).toString();
            const next_year = (Number(year) + 1).toString();

            // 1월부터 month 파라미터+1 까지의 배열 정의
            const i_month = Number(month);
            const a_month = [];
            const i_index = month === '12' ? 12 : i_month+1;
            for(let i = 1; i<=i_index; i++){
                a_month.push(i.toString().padStart(2,'0'));
            }
            
            //offshoring I/F 테이블 조회 컬럼
            let off_col_list = [
                'flag',
                'year',
                'month',
                'rodr_ccorg_cd',
                'sale_ccorg_cd',
                'division',
                'tier',
                'account',
                'mm_m1_amt',
                'mm_m2_amt',
                'mm_m3_amt',
                'mm_m4_amt',
                'mm_m5_amt',
                'mm_m6_amt',
                'mm_m7_amt',
                'mm_m8_amt',
                'mm_m9_amt',
                'mm_m10_amt',
                'mm_m11_amt',
                'mm_m12_amt',
                'oi_m1_amt',
                'oi_m2_amt',
                'oi_m3_amt',
                'oi_m4_amt',
                'oi_m5_amt',
                'oi_m6_amt',
                'oi_m7_amt',
                'oi_m8_amt',
                'oi_m9_amt',
                'oi_m10_amt',
                'oi_m11_amt',
                'oi_m12_amt'
            ]

            // 조건 - 연도, 월 배열
            let off_where_conditions = {year:year,month:{in:a_month}}

            // 조건 - 연도
            let last_off_where_conditions = {year:last_year}

            // 조건 - 연도, 월
            let next_off_where_conditions = {year:next_year,month:'01'}
            
            // DB 쿼리 실행 (병렬)
            const [off_data,last_off_data,next_off_data] = await Promise.all([
                SELECT.from(if_offshoring).where(off_where_conditions).columns(off_col_list),
                SELECT.from(if_offshoring).where(last_off_where_conditions).columns(off_col_list),
                SELECT.from(if_offshoring).where(next_off_where_conditions).columns(off_col_list)
            ])

            /**
             * rodr_ccorg_cd, sale_ccorg_cd 오름차순으로 정렬
             */
            let a_sort_field = [
                { field: "rodr_ccorg_cd", order: "asc" },
                { field: "sale_ccorg_cd", order: "asc" }
            ];

            // division 값 변환
            function change_division(change_data){
                change_data.forEach(data=>{
                    if(data.division === 1){
                        data.division = '확보';
                    }else if(data.division === 2){
                        data.division = '미확보';
                    }
                })
            };

            // year 파라미터 -1에 해당하는 데이터 정리
            for (let i = 1; i <= 12; i++) {
                let s_month = i.toString().padStart(2, '0')
                let a_off = last_off_data.filter(off => off.month === s_month)
                if(a_off.length>0){
                    change_division(a_off);
                    a_off = sort_array(a_off,a_sort_field);
                    oResult.push({ name: `${last_year}년 ${i}월`, count: a_off.length, value: a_off, year: last_year, month: i })
                }
            }

            // year 파라미터에 해당하는 데이터 정리
            a_month.forEach(m => {
                let a_off = off_data.filter(off => off.month === m);
                if(a_off.length>0){
                    change_division(a_off);
                    a_off = sort_array(a_off,a_sort_field)
                    oResult.push({name:`${year}년 ${Number(m)}월`, count:a_off.length, value:a_off, year: year, month: Number(m), highlight : month === m })
                }
            })
            
            // month 파라미터가 12일 경우 year 파라미터 +1에 해당하는 데이터 정리
            if(month === '12'){
                if(next_off_data.length>0){
                    change_division(next_off_data);
                    oResult.push({name:`${next_year}년 1월`, count:next_off_data.length, value:next_off_data, year: next_year, month: 1 })
                }
            }

            return oResult
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}