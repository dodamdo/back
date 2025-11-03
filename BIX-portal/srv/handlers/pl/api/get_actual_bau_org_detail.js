const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_bau = require('../../function/get_bau');

module.exports = (srv) => {
    srv.on('get_actual_bau_org_detail', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            let oResult = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            // entities('<cds namespace 명>').<cds entity 명>
            // srv .cds 에 using from 구문에 엔티티가 속한 db .cds 파일이 최소 한 번이라도 걸려있어야 db.entities 로 엔티티 인식가능
            // (서비스에 등록할 필요는 없음)
            /**
             * common.org_full_level_view [조직정보]
             * 조직구조 테이블
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name', 'org_tp', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) {return '조직 조회 실패';}

            // DB 쿼리 실행 (병렬)
            const [target_data, pl_data] = await Promise.all([
                get_org_target(req,year, ['B05', 'B06'],'org'),
                get_bau(req,orgInfo,'actual_org')
            ]);

            if((pl_data?.length ?? 0) === 0 ){
                return [];
            }
            
            //최종 데이터를 만들기 위한 function
            function createFinalData(select_data, target_data){
                let target;
                if(select_data.type === '매출'){
                    target = target_data?.['B05'] ?? 0;
                }else if(select_data.type === '마진'){
                    target = target_data?.['B06'] ?? 0;
                }else if(select_data.type === '마진율'){
                    target = (target_data?.['B05']??0) === 0 ? 0 : ((target_data?.['B06'] ?? 0) / target_data['B05']);
                }

                const org_data =
                    {
                        "display_order": select_data.item_order,
                        "org_order": select_data.display_order,
                        "org_id": select_data.org_id,
                        "org_name": select_data.org_name,
                        "type": select_data.type,
                        "target_curr_y_value": target,
                        "actual_curr_ym_value": select_data.m_secured,
                        "actual_last_ym_value": select_data.last_m_secured,
                        "actual_curr_ym_rate": (target === 0 || select_data.type === '마진율') ? 0 : (select_data.m_secured / (target*100000000)),
                        "actual_last_ym_rate": ((select_data?.last_secured ?? 0) === 0 || select_data.type === '마진율') ? 0 : (select_data.last_m_secured / select_data.last_secured),
                    };
                oResult.push(org_data);
            }

            pl_data.forEach(data=>{
                let select_target;
                if(data.org_id === 'total'){
                    select_target = target_data.find(data2=>data2.org_ccorg_cd === orgInfo.org_ccorg_cd);
                }else{
                    select_target = target_data.find(data2=>data2.org_id === data.org_id);
                }

                createFinalData(data, select_target);// 데이터 구성을 위한 function 호출
            })

            //정렬
            const a_sort_field = [
                { field: "org_order", order: "asc" },
                { field: "display_order", order: "asc" }
            ];
            oResult = sort_array(oResult, a_sort_field);
            
            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}