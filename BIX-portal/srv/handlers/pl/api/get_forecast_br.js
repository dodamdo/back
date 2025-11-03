const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_br = require('../../function/get_br');

module.exports = (srv) => {
    srv.on('get_forecast_br', async (req) => {
        try {
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            const aResult = [];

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
            const org_full_level_view = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level_view).columns(['org_level', 'org_ccorg_cd'])
                .where({ 'org_id': org_id, 'org_tag' : req.data?.tag });

            if (!orgInfo) return '조직 조회 실패';
            
            // DB 쿼리 실행 (병렬)
            const [rsp_data, target_data] = await Promise.all([
                get_br(req,orgInfo,'sys'),
                get_org_target(req,year, ['A05'], 'org'),// function에 정의되어있는 핸들러를 통하여 필요한 목표값을 불러옴 [ex) A05 = 'BR (MM)']
            ]);
            // rsp 데이터가 없을 경우 빈배열 return 
            if (!rsp_data.length) {
                return []
            }

            let a_result = []

            // 조직별로 목표값 추가
            rsp_data.forEach(rsp => {
                let i_target = target_data.find(oData => oData.org_ccorg_cd === rsp.ccorg_cd)?.A05 ?? 0;

                rsp['target'] = i_target

                a_result.push(rsp);
            });

            // org_order 기준으로 오름차순 정렬
            let a_sort_field = [
                { field: "org_order", order: "asc" },
            ];

            a_result = sort_array(a_result,a_sort_field)

            aResult.push(...a_result)

            return aResult;
        } catch (error) {
            console.error(error);
            return { code: error.code, message: error.message, isError: true }
        }
    });
}