const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_offshoring = require('../../function/get_offshoring');

module.exports = (srv) => {
    srv.on('get_actual_offshoring', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            // function 호출 리턴 객체
            let aRes = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            // entities('<cds namespace 명>').<cds entity 명>
            /**
             * common.org_full_level_view [조직정보]
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id, org_tp } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_ccorg_cd', "org_name", 'org_level', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) {return '조직 조회 실패';}

            //조직 정보
            const org_level = orgInfo.org_level;
            const org_col_nm = org_level + '_ccorg_cd';
            const org_col_nm_name = orgInfo.org_name;

            // 조회 조건 별 하위 집계대상 (전사~ 부문 상위 - 부문 / 부문 - 본부 / 본부 - 팀)
            let search_org, search_org_name, search_org_ccorg, child_level;
            if (org_level.includes('lv')) {
                search_org = 'div_id';
                search_org_name = 'div_name';
                search_org_ccorg = 'div_ccorg_cd';
                child_level = 'div';
            } else if (org_level === 'div' || org_level === 'hdqt') {
                search_org = 'hdqt_id';
                search_org_name = 'hdqt_name';
                search_org_ccorg = 'hdqt_ccorg_cd';
                child_level = 'hdqt';
            } 

            // DB 쿼리 실행 (병렬)
            const [query, org_query, target_query] = await Promise.all([
                get_offshoring(req, orgInfo, 'actual_detail'),
                SELECT.from(org_full_level).where({ 'org_tag' : req.data?.tag }),
                get_org_target(req, year, ['B01', 'B07'], 'org')
            ]);

            // 데이터가 없을 때 빈 배열 반환
            if((query?.length ?? 0) === 0 ){
                return [];
            }

            // org 정리
            const org_list = [];
            org_query.forEach(data=>{
                if(data[org_col_nm] === orgInfo.org_ccorg_cd && data['org_level'] !== 'team' && data['org_level'] === child_level){
                    const oTemp = {
                        id: data[search_org],
                        name: data[search_org_name],
                        ccorg: data[search_org_ccorg],
                        org_order: data['org_order'],
                        org_tp: data['org_tp']
                    };

                    //lv1, lv2 일 경우 ackerton partnes 하위 조직은 제외. 입력받은 org_tp값과 동일한 org_tp값만 필터링.
                    if(orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2'){
                        if(data.lv3_ccorg_cd !== '610000' && data.org_tp === org_tp){
                            org_list.push(oTemp);
                        }
                    }else{
                        org_list.push(oTemp);
                    }
                }
            });

            //lv1, lv2에서 org_tp가 delivery일 경우 ackerton 조직 추가.
            if((orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2') && org_tp === 'delivery'){
                const ackerton_org = org_query.find(data=>data.org_ccorg_cd === '610000');
                const ack_org_data = {
                    id: ackerton_org['org_id'],
                    name: ackerton_org['org_name'],
                    ccorg: ackerton_org['org_ccorg_cd'],
                    org_order: ackerton_org['org_order'],
                    org_tp: ackerton_org['org_tp']
                };
                org_list.push(ack_org_data);
            }

            // 기타값이 있을 경우 org_list에 기타 조직 추가.
            const etc_data = query[0].offshoring.find(data=>!data.ccorg_cd);
            if(etc_data?.CURR_SECURED_OI_AMT || etc_data?.LAST_SECURED_OI_AMT){
                const etc_org = {
                    id: null,
                    name: '기타',
                    ccorg: null,
                    org_order: '999999999999999999'
                };
                org_list.push(etc_org);
            }

            // 데이터 구성을 위한 function
            function create_data(object, data, type, target, total){
                let s_name, s_org_id, s_org_order, s_type, curr_target, i_sub_order, curr_rate;

                let actual_curr_ym_value = data?.[`CURR_SECURED_${type}_AMT`] ?? 0;
                let actual_last_ym_value = data?.[`LAST_SECURED_${type}_AMT`] ?? 0;
                let last_target = data?.[`LAST_SECURED_${type}_TOTAL_AMT`] ?? 0;

                // total값. 합계일 경우
                if(total){
                    s_org_id = org_id;
                    s_name = org_col_nm_name;
                    if(org_level !== 'hdqt'){
                        s_name = '합계';
                    }
                    s_org_order = '000';
                //합계가 아닐 경우
                }else{
                    s_org_id = data.id;
                    s_name = data.name;
                    s_org_order = data.org_order;
                }

                // type에 따른 분류
                if(type === 'OI'){
                    curr_target = target?.['B01'] ?? 0; 
                    i_sub_order = 1;
                    s_type = 'OI효과';
                    curr_rate = curr_target === 0 ? 0 : actual_curr_ym_value / (curr_target * 100000000);
                }else if(type === 'MM'){ 
                    curr_target = target?.['B07'] ?? 0; 
                    i_sub_order = 2;
                    s_type = 'MM';
                    curr_rate = curr_target === 0 ? 0 : actual_curr_ym_value / curr_target;
                }

                // 데이터 구성
                object.div_id = s_org_id;
                object.org_name = s_name;
                object.type = s_type;
                object.org_order = s_org_order;
                object.sub_order = i_sub_order;
                object.curr_target_value = curr_target;
                object.last_target_value = last_target;
                object.actual_curr_ym_value = actual_curr_ym_value;
                object.actual_last_ym_value = actual_last_ym_value;
                object.curr_rate = curr_rate;
                object.last_rate = last_target === 0 ? 0 : actual_last_ym_value / last_target;
            }

            //합계값 구하기 위한 로직
            const total_target = target_query.find(data=>data.org_ccorg_cd === orgInfo.org_ccorg_cd);
            const offshoring_oi_total = {};
            create_data(offshoring_oi_total, query[0]?.total, 'OI', total_target, 'total');

            const offshoring_mm_total = {};
            create_data(offshoring_mm_total, query[0]?.total, 'MM', total_target, 'total');

            // 하위 조직 값을 구하기 위한 로직
            const a_result = [];
            org_list.forEach(data => {
                // 해당 조직의 목표 데이터
                const target = target_query.find(data2=>data2.org_ccorg_cd === data.ccorg);

                // 해당 조직의 sga 데이터
                let o_offshoring_org = query[0].offshoring.find(data2=>data2.ccorg_cd === data.ccorg);

                // offshoring 데이터에 조직 정보도 넣음
                if(!o_offshoring_org){
                    o_offshoring_org = { id:'', name:'', org_order:'' };
                }
                o_offshoring_org.id = data.id;
                o_offshoring_org.name = data.name;
                o_offshoring_org.org_order = data.org_order;

                //데이터 구성
                const o_oi = {};
                create_data(o_oi, o_offshoring_org, 'OI', target);

                const o_mm = {};
                create_data(o_mm, o_offshoring_org, 'MM', target);

                a_result.push(o_oi, o_mm);
            });

            // 반환을 위한 데이터 구성
            aRes.push(offshoring_oi_total, offshoring_mm_total);
            if(org_level !== 'hdqt'){
                aRes.push(...a_result);
            }

            //데이터 정렬
            const a_sort_field = [
                { field: "org_order", order: "asc" },
                { field: "sub_order", order: "asc" }
            ];
            aRes = sort_array(aRes, a_sort_field);
           
            return aRes;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}         