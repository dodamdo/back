const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_pipeline = require('../../function/get_pipeline');

module.exports = (srv) => {
    srv.on('get_ai_total_rodr', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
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

            // function 입력 파라미터
            // type = dt or bau
            const { org_id, start_date, end_date, type } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd','org_name']).where({'org_id': org_id, 'org_tag' : 'C'});

            if (!orgInfo) return '조직 조회 실패';

            const data = await get_pipeline(req, orgInfo, `ai_total_${type}`, true)
            const curr_data = data.find(o_data => o_data.type === 'curr'),
                  last_data = data.find(o_data => o_data.type === 'last')
                  
            const o_temp = {
                rodr_amt : curr_data?.rodr_amt ?? 0,
                rodr_cnt : curr_data?.rodr_cnt ?? 0,
                curr_last_rodr_amt : (curr_data?.rodr_amt ?? 0) - (last_data?.rodr_amt ?? 0),
                curr_last_rodr_cnt : (curr_data?.rodr_cnt ?? 0) - (last_data?.rodr_cnt ?? 0)
            }
            
            aRes.push(o_temp)

            return aRes;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}