const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_org_target = require('../../function/get_org_target');
const get_bau = require('../../function/get_bau');

module.exports = (srv) => {
    srv.on('get_forecast_bau_account_detail', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            const oResult = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            // entities('<cds namespace 명>').<cds entity 명>
            // srv .cds 에 using from 구문에 엔티티가 속한 db .cds 파일이 최소 한 번이라도 걸려있어야 db.entities 로 엔티티 인식가능
            // (서비스에 등록할 필요는 없음)
            /**
             * common.org_full_level_view [조직정보]
             * 조직구조 view
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;
            /**
             * +++++ TBD +++++
             * 권한 체크하여 사용자가 조회 가능한 조직인지 판별 후 코드 진행
             */

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'lv3_ccorg_cd', 'org_ccorg_cd','org_tp'])
                .where({ 'org_id': org_id, 'org_tag' : req.data?.tag });

            if (!orgInfo) return '조직 조회 실패';

            // DB 쿼리 실행 (병렬)
            const [pl_data, target_data] = await Promise.all([
                get_bau(req,orgInfo,'forecast_account'),
                get_org_target(req, year, ['B05'],'account_bau')
            ]);

            // pl 데이터가 없을 경우 빈배열 return 
            if(!pl_data.length){
                return []
            }

            const o_target = target_data.find(data2 => data2.org_id === org_id);
            
            let o_total = pl_data.find(pl => pl.account_cd === 'total')
            let a_result = pl_data.filter(pl => pl.account_cd !== 'total')
            let i_total_target = 0

            a_result.forEach(data => {
                data.plan_ratio = (data?.forecast_value ?? 0) - (o_target?.[`${data.account_cd}`] ?? 0)*100000000
                i_total_target += (o_target?.[`${data.account_cd}`] ?? 0)*100000000
            })
            
            o_total.plan_ratio = (o_total?.forecast_value ?? 0) - i_total_target

            /**
            * display_order기준 오름차순으로 정렬
            */
            let a_sort_field = [
                { field: "display_order", order: "asc" },
            ];
            a_result = sort_array(a_result,a_sort_field)

            oResult.push(o_total,...a_result)

            return oResult
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}