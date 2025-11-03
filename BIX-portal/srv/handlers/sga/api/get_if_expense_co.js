const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');

module.exports = (srv) => {
    srv.on('get_if_expense_co', async (req) => {
        try {
            /**
             * 핸들러 초기에 권한체크
             */
            // await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            let aResult = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            /**
             * 코드 헤더 테이블
             */
            const code_header = db.entities('common').code_header;
            /**
             * SG&A 위임 경비 월추정 I/F 테이블
             */
            const if_expense_co = db.entities('sga').if_expense_co
            /**
             * 월 배치 version 정보 테이블
             */
            const version = db.entities('common').version;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;

            // year 파라미터 의 전, 후 연도 설정
            const last_year = (Number(year) - 1).toString();
            const next_year = (Number(year) + 1).toString();
            
            // 1월부터 month 파라미터+1 까지의 배열 정의
            const i_month = Number(month);
            const a_month = []
            const i_index = month === '12' ? 12 : i_month + 1
            for (let i = 1; i <= i_index; i++) {
                a_month.push(i.toString().padStart(2, '0'))
            }

            const [gl_account_data, current_version] = await Promise.all([
                SELECT.from(code_header).where({ category: 'exp_co_gl_account' }).columns(header => { header.items(item => { item.name }) }),
                SELECT.one.from(version).one.where({ tag: 'C' }),
            ])

            // 계정코드 데이터
            let a_gl_account = gl_account_data[0].items.map(gl => gl.name)

            // SG&A 위임 경비 월추정 I/F 테이블 조회 컬럼
            let sga_col_list = [
                'flag',
                'seq',
                'year',
                'month',
                'ccorg_cd',
                'gl_account',
                'commitment_item',
                'co_m1_amt',
                'co_m2_amt',
                'co_m3_amt',
                'co_m4_amt',
                'co_m5_amt',
                'co_m6_amt',
                'co_m7_amt',
                'co_m8_amt',
                'co_m9_amt',
                'co_m10_amt',
                'co_m11_amt',
                'co_m12_amt'
            ]

            // 계정코드, 연도, 월
            let sga_where_conditions = { gl_account: { in: a_gl_account }, year: year, month: { in: a_month } }

            // 계정코드, 연도
            let last_sga_where_conditions = { gl_account: { in: a_gl_account }, year: last_year }

            // 계정코드, 연도, 월
            let next_sga_where_conditions = { gl_account: { in: a_gl_account }, year:next_year, month: '01' }

            // DB 쿼리 실행 (병렬)
            const [sga_data, last_sga_data, next_sga_data] = await Promise.all([
                SELECT.from(if_expense_co).where(sga_where_conditions).columns(sga_col_list),
                SELECT.from(if_expense_co).where(last_sga_where_conditions).columns(sga_col_list),
                SELECT.from(if_expense_co).where(next_sga_where_conditions).columns(sga_col_list)
            ])

            /**
             * gl_account, ccorg_cd 오름차순으로 정렬
             */
            let a_sort_field = [
                { field: "gl_account", order: "asc" },
                { field: "ccorg_cd", order: "asc" },
            ];

            // year 파라미터 -1에 해당하는 데이터 정리
            for (let i = 1; i <= 12; i++) {
                let s_month = i.toString().padStart(2, '0')
                let a_sga = last_sga_data.filter(sga => sga.month === s_month)
                a_sga = sort_array(a_sga, a_sort_field)
                aResult.push({ name: `${last_year}년 ${i}월`, count: a_sga.length, value: a_sga, year: last_year, month: i })
            }

            // year 파라미터에 해당하는 데이터 정리
            a_month.forEach(m => {
                let a_sga = sga_data.filter(sga => sga.month === m)
                a_sga = sort_array(a_sga, a_sort_field)
                aResult.push({ name: `${year}년 ${Number(m)}월`, count: a_sga.length, value: a_sga, year: year, month: Number(m) })
            })
            
            // month 파라미터가 12일 경우 year 파라미터 +1에 해당하는 데이터 정리
            if (month === '12') {
                aResult.push({ name: `${next_year}년 1월`, count: next_sga_data.length, value: next_sga_data, year: next_year, month: 1 })
            }

            // 데이터 없으면 제거
            aResult = aResult.filter(oResult => oResult.count > 0);

            // 최신 버전의 데이터에는 highlight = true 설정
            aResult.forEach(oResult => {
                if (oResult.year == current_version.year && oResult.month == current_version.month) {
                    oResult.highlight = true;
                }
            });

            return aResult;
        } catch (error) {
            console.error(error);
            return { code: error.code, message: error.message, isError: true }
        }
    })
}