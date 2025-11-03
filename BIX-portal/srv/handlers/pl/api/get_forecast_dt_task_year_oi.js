const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_dt = require('../../function/get_dt');

module.exports = (srv) => {
    srv.on('get_forecast_dt_task_year_oi', async (req) => {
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
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_ccorg_cd', 'org_level','lv3_ccorg_cd','org_tp'])
                .where({ 'org_id': org_id, 'org_tag' : req.data?.tag });

            if (!orgInfo) return '조직 조회 실패';

            // DB 쿼리 실행 (병렬)
            const dt_pl_data = await get_dt(req,orgInfo,'year_task');
            
            // dt, sfdc 데이터가 없을 경우 빈배열 return 
            if(!dt_pl_data.data.length){
                return []
            }

            const dt_data = dt_pl_data.data.map(obj => {
                return Object.fromEntries(
                    Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
                )
            })

            const a_year = [...new Set(dt_data.map(data => data.year))]
            
            let o_total= {id:'total', name:'합계', sort_order:0, total_sale: 0},
                o_result = {};
                
            dt_data.forEach(data => {
                if(!o_result[`${data.dgtr_task_cd}`]){
                    o_result[`${data.dgtr_task_cd}`] = {id: data.dgtr_task_cd, name: data.dgtr_task_nm, sort_order: data.sort_order, total_sale: 0}
                }
                o_result[`${data.dgtr_task_cd}`][`${data.year}`] = (o_result[`${data.dgtr_task_cd}`][`${data.year}`] || 0) + (data?.forecast ?? 0)
                o_result[`${data.dgtr_task_cd}`][`total_sale`] += (data?.forecast ?? 0)
                o_total[`${data.year}`] = (o_total[`${data.year}`] || 0) + (data?.forecast ?? 0)
                o_total[`total_sale`] += (data?.forecast ?? 0)
            })
            
            if(!o_total[`total_sale`]) return []

            let a_result = Object.values(o_result).map(data => {
                a_year.forEach(year => {
                    if(!data[`${year}`]){
                        data[`${year}`] = 0
                    }
                })
                return data
            })

            /**
            * display_order기준 오름차순으로 정렬
            */
            let a_sort_field = [
                { field: "sort_order", order: "asc" },
            ];
            a_result = sort_array(a_result,a_sort_field)

            // 최종 배열에 합계 추가
            oResult.push(o_total, ...a_result);

            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}