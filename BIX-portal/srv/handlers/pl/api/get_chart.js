const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_pipeline = require('../../function/get_pipeline');

module.exports = (srv) => {
    srv.on('get_chart', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            
            // year, month 파라미터가 없을 경우 start_date파라미터 기준으로 year, month 데이터 생성
            req.data.year = new Date(req.data.start_date).getFullYear().toString()
            req.data.month = (new Date(req.data.start_date).getMonth()+1).toString().padStart(2,'0')

            await check_ver_by_date(req);
            await check_user_auth(req);

            // function 호출 리턴 객체
            const aRes = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            /**
             * common.org_full_level_view [조직정보]
             * 조직구조 테이블
             */
            const org_full_level = db.entities('common').org_full_level_view;

            // function 입력 파라미터 date_type = monthly(월기준), weekly(주기준)
            const { start_date, end_date, date_type, org_id } = req.data;
            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name']).where({'org_id': org_id, 'org_tag' : 'C'});

            if (!orgInfo) return '조직 조회 실패';

            // 신규(Lead), 확보(Contracted), 실주(Deal Lost), 포기(Deselected)에 해당하는 Deal Stage 코드
            let a_deal_stage_cd = ['Deal Lost','Deselected','Contracted','Lead']

            const data = await get_pipeline(req, orgInfo, 'chart', true)

            let o_result = {}

            a_deal_stage_cd.forEach(code => {
                let a_curr_data = data.filter(o_data => o_data.deal_stage_cd === code && o_data.deal_stage_chg_dt >= start_date)
                let a_last_data = data.filter(o_data => o_data.deal_stage_cd === code && o_data.deal_stage_chg_dt < start_date)

                let i_curr_rodr = a_curr_data.reduce((sum,pl) => sum += pl.rodr_year_amt,0),
                    i_last_rodr = a_last_data.reduce((sum,pl) => sum += pl.rodr_year_amt,0),
                    i_curr_cnt = a_curr_data.length,
                    i_last_cnt = a_last_data.length


                o_result[`${code}`] = {
                    deal_stage_cd : code,
                    curr_rodr_amt : i_curr_rodr,
                    last_rodr_amt : i_last_rodr,
                    rodr_amt_rate : (i_curr_rodr) - (i_last_rodr),
                    curr_rodr_cnt : i_curr_cnt,
                    last_rodr_cnt : i_last_cnt,
                    rodr_cnt_rate : (i_curr_cnt) - (i_last_cnt)

                }
            })

            aRes.push(o_result)

            return aRes
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}