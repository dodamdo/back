const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const get_dt = require('../../function/get_dt');

module.exports = (srv) => {
    srv.on('get_actual_dt_account_oi', async (req) => {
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
             * 조직구조 테이블
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;
            const last_year = (Number(year) - 1).toString();
         
            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_tp', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) return '조직 조회 실패'; // 화면 조회 시 유효하지 않은 조직코드 입력시 예외처리 추가 필요 throw error

            // DB 쿼리 실행 (병렬)
            const [target_data, dt_data] = await Promise.all([
                get_org_target(req, year, ['B02'], 'account_dt'),
                get_dt(req, orgInfo, 'actual_account')
            ]);

            //데이터가 없을 경우 빈배열 반환
            if((dt_data.data?.length ?? 0) === 0){
                return [];
            }

            // 금년 목표값
            const org_target_data = target_data.find(data=>data.org_id === org_id);

            // 합계값 베이스
            const o_total = { "display_order": 0, "account_cd": 'total', "account_nm": '합계', 
                "target_curr_y_value": 0, "target_last_y_value": 0, "actual_curr_ym_value":0, "actual_last_ym_value":0, "actual_curr_ym_rate":0, "actual_last_ym_rate":0};

            //데이터 구성
            dt_data.base.forEach(data=>{
                //account별 데이터 년도별 수집
                const curr_dt_acc_data = dt_data.data.find(data2=>data2.BIZ_TP_ACCOUNT_CD === data.BIZ_TP_ACCOUNT_CD && data2.YEAR === year);
                const last_dt_acc_data = dt_data.data.find(data2=>data2.BIZ_TP_ACCOUNT_CD === data.BIZ_TP_ACCOUNT_CD && data2.YEAR === last_year);

                const curr_target = org_target_data?.[data.BIZ_TP_ACCOUNT_CD] ?? 0;
                const last_target = last_dt_acc_data?.SALE_YEAR_AMT ?? 0;
                const curr_sale_amt = curr_dt_acc_data?.SALE ?? 0;
                const last_sale_amt = last_dt_acc_data?.SALE ?? 0;

                //수집된 데이터 합계에 넣기 위한 합산
                o_total.target_curr_y_value += curr_target;
                o_total.target_last_y_value += last_target;
                o_total.actual_curr_ym_value += curr_sale_amt;
                o_total.actual_last_ym_value += last_sale_amt;

                //데이터 구성
                const o_temp = {
                    "display_order": data.SORT_ORDER,
                    "account_cd": data.BIZ_TP_ACCOUNT_CD,
                    "account_nm": data.BIZ_TP_ACCOUNT_NM,
                    "target_curr_y_value": curr_target,
                    "actual_curr_ym_value": curr_sale_amt,
                    "actual_last_ym_value": last_sale_amt,
                    "actual_curr_ym_rate": curr_target === 0 ? 0 : curr_sale_amt / (curr_target * 100000000),
                    "actual_last_ym_rate": last_target === 0 ? 0 : last_sale_amt / last_target,
                };
                oResult.push(o_temp);
            });

            //합계값 진척도
            o_total['actual_curr_ym_rate'] = (o_total?.target_curr_y_value ?? 0) === 0 ? 0 : (o_total?.actual_curr_ym_value ?? 0) / (o_total.target_curr_y_value * 100000000);
            o_total['actual_last_ym_rate'] = (o_total?.target_last_y_value ?? 0) === 0 ? 0 : (o_total?.actual_last_ym_value ?? 0) / (o_total.target_last_y_value);
            oResult.push(o_total);

            // 값이 없을 경우 빈배열 반환
            if(!o_total.actual_curr_ym_value && !o_total.actual_last_ym_value){
                return [];
            }

            //정렬
            oResult.sort((a,b)=>a.display_order - b.display_order);

            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}