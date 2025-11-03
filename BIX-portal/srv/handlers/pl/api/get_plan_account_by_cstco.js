const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_pipeline = require('../../function/get_pipeline');

module.exports = (srv) => {
    srv.on('get_plan_account_by_cstco', async (req) => {
        try {
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            let a_result = [];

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

            // function 입력 파라미터
            const { year, month, org_id, account_cd, type } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회 및 버전 확인
             */
            const [orgInfo] = await Promise.all([
                SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name']).where({'org_id': org_id, 'org_tag': req.data?.tag})
            ]);

            if (!orgInfo) return '조직 조회 실패';
            const data = await get_pipeline(req,orgInfo,'cstco')
            
            // 데이터를 타입별로 분류하기 위한 객체 선언
            let o_filter_data = {}

            // 타입을 모아둘 배열
            let a_type = []

            // 데이터를 타입별로 분류
            data[type].forEach(o_data => {
                if(!o_filter_data[`${o_data.type}`]){
                    o_filter_data[`${o_data.type}`] = [o_data]

                    a_type.push(o_data.type)
                }else{
                    o_filter_data[`${o_data.type}`].push(o_data)
                }
            })

            // 타입별 데이터를 합계 기준 내림차순 정렬 후 상위 5개와 나머지의 합계를 기타로 추가
            a_type.forEach(s_type => {
                if(!!o_filter_data[`${s_type}`].length){
                    o_filter_data[`${s_type}`].sort((a,b) => b.total_data - a.total_data)
    
                    // deal stage별, 월별, 수주금액별 데이터 컬럼이 다르기 때문에 데이터 key로 이루어진 배열 생성
                    let a_key  = Object.keys(o_filter_data[`${s_type}`][0])

                    let o_total = {
                        item_order : o_filter_data[`${s_type}`][0].item_order,
                        name : '합계',
                        code : 'total',
                        type : s_type,
                    }

                    a_key.forEach(key => {
                        if(!['item_order','name','code','type'].includes(key)){
                            o_total[`${key}`] = o_filter_data[`${s_type}`].reduce((sum,data) => sum += (data?.[`${key}`] ?? 0), 0)
                        }
                    })

                    // 데이터가 5개 이상일 경우
                    if(o_filter_data[`${s_type}`].length > 5){
                        // 상위 데이터와 기타데이터 분리
                        let a_top = o_filter_data[`${s_type}`].slice(0,5)
                        let a_etc = o_filter_data[`${s_type}`].slice(5)
    
                        let o_temp = {}
                        a_etc.forEach(etc => {
                            if(!o_temp.code){
                                o_temp.item_order = etc.item_order
                                o_temp.name = '기타'
                                o_temp.code = 'etc'
                                o_temp.type = s_type
                            }
                            a_key.forEach(key => {
                                if(!['item_order','name','code','type'].includes(key)){
                                    o_temp[`${key}`] = (o_temp[`${key}`] || 0) + (etc?.[`${key}`] ?? 0)
                                }
                            })
                        })
                        a_result.push(o_total, ...a_top, o_temp)
                    }else{
                        a_result.push(o_total, ...o_filter_data[`${s_type}`])
                    }
                }
            })

            return a_result;
        } catch (error) {
            console.error(error);
            return { code: error.code, message: error.message, isError: true }
        }
    });
}