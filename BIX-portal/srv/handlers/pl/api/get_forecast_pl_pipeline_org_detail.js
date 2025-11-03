const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_pipeline = require('../../function/get_pipeline');

module.exports = (srv) => {
    srv.on('get_forecast_pl_pipeline_org_detail', async (req) => {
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
            const { year, month, org_id, ai_flag } = req.data;
            
            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'lv1_name', 'lv2_name', 'lv3_name', 'div_name', 'hdqt_name', 'team_name'])
                .where({ 'org_id': org_id, 'org_tag': req.data?.tag });
            if (!orgInfo) return '조직 조회 실패';

            const data = await get_pipeline(req,orgInfo,'org')

            /**
            * display_order, item_order기준 오름차순으로 정렬
            */
            let aSortFields = [
                { field: "display_order", order: "asc" },
                { field: "item_order", order: "asc" },
            ];

            data['base'] = sort_array(data['base'],aSortFields)
            data['month'] = sort_array(data['month'],aSortFields)
            data['deal'] = sort_array(data['deal'],aSortFields)
            data['rodr'] = sort_array(data['rodr'],aSortFields)

            data['month'] = data['month'].filter(data => !!data.total_data)
            data['deal'] = data['deal'].filter(data => !!data.total_data)
            data['rodr'] = data['rodr'].filter(data => !!data.total_data)

            aRes.push({ org: data['base'], month: data['month'], deal: data['deal'], rodr: data['rodr'] });

            if (typeof type !== "undefined"){
                return aRes[0][type];
            }
            else {
                return aRes;
            }
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}