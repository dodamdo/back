const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const get_bau = require('../../function/get_bau');
const sort_array = require('../../function/sort_array');

module.exports = (srv) => {
    srv.on('get_actual_bau_account_detail', async (req) => {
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
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_tp', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) return '조직 조회 실패'; // 화면 조회 시 유효하지 않은 조직코드 입력시 예외처리 추가 필요 throw error

            // DB 쿼리 실행 (병렬)
            const [target_data, pl_data] = await Promise.all([
                get_org_target(req, year, ['B05'],'account_bau'),
                get_bau(req, orgInfo, 'actual_account')
            ]);

            if((pl_data?.length ?? 0) === 0 ){
                return [];
            }

            //목표값
            const o_target = target_data.find(data => data.org_id === org_id);
            //목표 합계
            let total_curr_target = 0;
            //데이터 구성
            pl_data.forEach(data=>{
                let o_temp = {
                    "display_order": data.display_order,
                    "account_cd": data.account_cd,
                    "account_nm": data.account_nm,
                    "target_curr_y_value": o_target?.[`${data.account_cd}`] ?? 0,
                    "actual_curr_ym_value": data?.m_secured ?? 0, 
                    "actual_last_ym_value": data?.last_m_secured ?? 0, 
                    "actual_curr_ym_rate": (o_target?.[`${data.account_cd}`] ?? 0) === 0 ? 0 : (data?.m_secured ?? 0) / (o_target[`${data.account_cd}`] * 100000000),
                    "actual_last_ym_rate": (data?.last_secured ?? 0) === 0 ? 0 : (data?.last_m_secured ?? 0) / (data?.last_secured ?? 0)
                };
                total_curr_target += (o_target?.[`${data.account_cd}`] ?? 0);
                oResult.push(o_temp);
            });

            //합계의 금년 목표와 금년 진척률 계산
            const o_total = oResult.find(data => data.account_cd === 'total');
            if(o_total){
                o_total.target_curr_y_value = total_curr_target;
                o_total.actual_curr_ym_rate = (o_total.target_curr_y_value ?? 0) === 0 ? 0 : (o_total.actual_curr_ym_value ?? 0) / (o_total.target_curr_y_value * 100000000);
            }

            //정렬
            const a_sort_field = [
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