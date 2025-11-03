const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_dt = require('../../function/get_dt');
const sort_array = require('../../function/sort_array');

module.exports = (srv) => {
    srv.on('get_cstco_by_biz_account_dt', async (req) => {
        try{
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
            const { org_id } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회 및 버전 확인
             */
            const orgInfo = await  SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name','lv3_ccorg_cd','org_tp']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) {return '조직 조회 실패';}

            //데이터 호출
            const cstco_data = await get_dt(req,orgInfo,'actual_cstco');

            // 데이터가 없을 경우 빈배열 return
            if(!cstco_data.data.length){
                return []
            }
        
            // 기타 데이터와 상위 5개 고객사 데이터 나누기
            const a_curr_sale_data = cstco_data.data.sort((oItem1, oItem2) => oItem2.SALE - oItem1.SALE).slice(0, 5);
            const a_curr_etc_sale_data = cstco_data.data.sort((oItem1, oItem2) => oItem2.SALE - oItem1.SALE).slice(5);

            //합계값 담을 객체
            let o_total = {cstco_nm:'합계', type:'매출', display_order:0, curr_value:0};

            // 데이터 가공
            a_curr_sale_data.forEach((o_curr_data,idx) => {
                a_result.push({
                    display_order: ++idx,
                    curr_value: o_curr_data?.SALE??0,
                    cstco_nm: !!o_curr_data.CSTCO_NM ? o_curr_data.CSTCO_NM : `기타(${o_curr_data.CSTCO_CD})`, // 고객명이 없을 경우 기타(고객 코드)로 변경
                    type: "매출"
                });
                o_total.curr_value += o_curr_data?.SALE ?? 0;
            })

            //기타 항목
            let etc_data;
            if((a_curr_etc_sale_data?.length??0)>0){
                etc_data = {
                    display_order: 6,
                    curr_value: a_curr_etc_sale_data.reduce((iSum, oData)=>iSum += oData?.SALE ?? 0 ,0),
                    cstco_nm: '기타',
                    type: "매출"
                }
                o_total.curr_value += etc_data?.curr_value ?? 0;
            }

            //기타 값이 있다면 push
            if(etc_data?.curr_value){
                a_result.push(etc_data);
            }

            //값이 있다면 합계값 추가
            if(!!cstco_data.data.length){
                a_result.push(o_total);
            }

            /**
            * display_order기준 오름차순으로 정렬
            */
            let a_sort_field = [
                { field: "display_order", order: "asc" },
            ];
            a_result = sort_array(a_result,a_sort_field)

            return a_result;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}