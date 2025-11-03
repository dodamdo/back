const { odata } = require("@sap/cds");
const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_br = require('../../function/get_br');

module.exports = (srv) => {
    srv.on('get_actual_m_br_org_detail', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);
            /**
             * API 리턴값 담을 배열 선언
             */
            let result_data = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            // entities('<cds namespace 명>').<cds entity 명>
            // srv .cds 에 using from 구문에 엔티티가 속한 db .cds 파일이 최소 한 번이라도 걸려있어야 db.entities 로 엔티티 인식가능
            // (서비스에 등록할 필요는 없음)
            /*
             * common.org_full_level_view [조직정보]
             * 조직구조 테이블
             */
            const org_full_level = db.entities('common').org_full_level_view;
            
            const { year, month, org_id, org_tp } = req.data;

            /*
             * org_id 파라미터값으로 조직정보 조회 및 버전 확인
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) {return '조직 조회 실패';}

            //조직 정보
            const org_level = orgInfo.org_level+'_ccorg_cd';
            const org_name = orgInfo.org_name;

            // 선택한 조직에 따른 조직 호출 (부문보다 높을 시 부문 단위, 부문일 때 본부 단위, 본부일 때 팀 단위)
            let org_where = { [org_level]: orgInfo.org_ccorg_cd, 'org_tag' : req.data?.tag };
            if (org_level.includes("lv")) {    // 부문보다 높은 조직은 부문 목록 반환
                org_where["org_level"] = "div";
            } else if (org_level.includes("div") || org_level.includes("hdqt")) {    // 부문은 부문 하위의 본부 목록 반환
                org_where["org_level"] = "hdqt";
            } 

            // DB 쿼리 실행 (병렬)
            const [br_data, org_full_level_data] = await Promise.all([
                get_br(req, orgInfo, 'actual_detail'),
                SELECT.from(org_full_level).where(org_where)
            ]);

            //값이 없으면 빈배열 리턴
            if((br_data?.length ?? 0) === 0){ return []; }

            // 선택한 조직의 하위 조직들을 기반으로 반복문 실행
            if(br_data[0].br.length > 0){
                br_data[0].br.forEach(data => {
                    if(!data.CCORG_CD){ return; }

                    //org 정보
                    const org = org_full_level_data.find(data2=>data2.org_ccorg_cd === data.CCORG_CD);

                    // BR(MM)
                    const oMM = {
                        org_id: org.org_id,
                        org_name: org.org_name,
                        display_order: org.org_order,
                        br_mm: data?.MM_M_SECURED ?? 0
                        //br_cost: data?.COST_M_SECURED ?? 0
                    }

                    if(org_level === "lv1_ccorg_cd" || org_level === "lv2_ccorg_cd"){
                        if(org.org_tp === 'delivery'){
                            result_data.push(oMM);
                        }
                    }else{
                        result_data.push(oMM);
                    }
                });
            }

            //합계 로직
            if(org_level.includes("div")){
                const total = {
                    org_id: org_id,
                    org_name: org_name,
                    display_order: 0,
                    br_mm: br_data[0].total?.MM_M_SECURED ?? 0
                    //br_cost: br_data[0].total?.COST_M_SECURED ?? 0
                };
                
                result_data.unshift(total);
            }
            
            // org_name, type 순으로 정렬
            const a_sort_field = [
                { field: "display_order", order: "asc" },
                { field: "item_order", order: "asc" }
            ];
            result_data = sort_array(result_data, a_sort_field);

            return result_data;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}