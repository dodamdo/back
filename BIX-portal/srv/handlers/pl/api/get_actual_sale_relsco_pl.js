const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_sale_margin = require('../../function/get_sale_margin');

module.exports = (srv) => {
    srv.on('get_actual_sale_relsco_pl', async (req) => {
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

            //조직 정보
            const org_col_nm = orgInfo.org_level+'_ccorg_cd';
            const org_col_nm_name = orgInfo['org_name'];

            // 하위 조직 관련 변수 설정
            let search_org, search_org_name, search_org_ccorg, child_level;
            if(org_col_nm === 'lv1_ccorg_cd' || org_col_nm === 'lv2_ccorg_cd' || org_col_nm === 'lv3_ccorg_cd'){
                search_org = 'div_id';
                search_org_name = 'div_name';
                search_org_ccorg = 'div_ccorg_cd';
                child_level = 'div';
            }else if(org_col_nm === 'div_ccorg_cd' || org_col_nm === 'hdqt_ccorg_cd'){
                search_org = 'hdqt_id';
                search_org_name = 'hdqt_name';
                search_org_ccorg = 'hdqt_ccorg_cd';
                child_level = 'hdqt';
            }else{return [];}

            // DB 쿼리 실행 (병렬)
            const [org_query, pl_data] = await Promise.all([
                SELECT.from(org_full_level).where({ 'org_tag' : req.data?.tag }),
                get_sale_margin(req, orgInfo, 'actual_relsco')
            ]);

            // 데이터가 없을 때 빈 배열 반환
            if((pl_data?.length ?? 0) === 0 ){
                return [];
            }

            // 합계 및 하위 조직을 구성하기 위한 베이스 설정
            const total_select = [];
            const org_select = [];
            if(orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2'){
                total_select.push('total');
                total_select.push('biz_total');
                total_select.push('service_total');
                org_select.push('biz');
                org_select.push('service');
            }else if(orgInfo.lv3_ccorg_cd === '237100'){
                total_select.push('biz_total');
                org_select.push('biz');
            }else{
                total_select.push('service_total');
                org_select.push('service');
            }

            // 합계값 구성
            const o_total = {};
            const o_org_relsco_true = {};
            const o_org_relsco_false = {};
            let i_display_order;
            total_select.forEach(data=>{
                // 합계 명칭 설정
                let s_total = org_col_nm_name;
                if(data === 'total'){ 
                    i_display_order = 0; 
                    s_total = '합계';
                }else if(data === 'biz_total'){ 
                    i_display_order = 1;
                    if(orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2'){
                        s_total = 'Biz 소계';
                    }else if(orgInfo.org_level === 'lv3' || orgInfo.org_level === 'div'){
                        s_total = '합계';
                    }
                }else if(data === 'service_total'){ 
                    i_display_order = 2; 
                    if(orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2'){
                        s_total = 'Service 소계';
                    }else if(orgInfo.org_level === 'lv3' || orgInfo.org_level === 'div'){
                        s_total = '합계';
                    }
                }

                // 대내/대외 데이터 분리
                const relsco_true = pl_data[0].total.find(data2 => data2.ccorg_cd === data && data2.relsco_yn);
                const relsco_false = pl_data[0].total.find(data2 => data2.ccorg_cd === data && !data2.relsco_yn);

                // 합계값 구성
                o_total[`${data}_rel_true`] = {
                    "display_order": i_display_order,
                    "org_order":"001",
                    "relsco_order":0,
                    "org_id":org_id,
                    "org_name":s_total,
                    "relsco_type": "대내",
                    "type": "매출", 
                    "actual_curr_ym_value": relsco_true?.CURR_SECURED_SALE_AMT ?? 0,
                    "actual_last_ym_value": relsco_true?.LAST_SECURED_SALE_AMT ?? 0
                };
                o_total[`${data}_rel_false`] = {
                    "display_order": i_display_order,
                    "org_order":"002",
                    "relsco_order":1,
                    "org_id":org_id,
                    "org_name":s_total,
                    "relsco_type": "대외",
                    "type": "매출", 
                    "actual_curr_ym_value": relsco_false?.CURR_SECURED_SALE_AMT ?? 0,
                    "actual_last_ym_value": relsco_false?.LAST_SECURED_SALE_AMT ?? 0
                };
            })

            // 하위 org 정리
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

                    if(orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2'){
                        if(data.lv3_ccorg_cd !== '610000' && (data.org_tp === 'delivery' || data.org_tp === 'account')){
                            org_list.push(oTemp);
                        }
                    }else{
                        org_list.push(oTemp);
                    }
                }
            });

            // lv1, lv2에서 org_tp가 delivery일 경우 ackerton 조직 추가.
            if((orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2')){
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

            // 전체 하위 조직을 순환하며 데이터 구성
            org_list.forEach(data=>{
                // 데이터 정렬을 위한 구성
                if((orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2')){
                    if(data.org_tp === 'account'){
                        i_display_order = 1;
                    }else{
                        i_display_order = 2;
                    }
                }else if(orgInfo.lv3_ccorg_cd === '237100'){
                    i_display_order = 1;
                }else{
                    i_display_order = 2;
                }
                
                //조직별 대내 및 대외 베이스 데이터 작성
                o_org_relsco_true[data.ccorg] = {
                    "display_order": i_display_order,
                    "org_order": data.org_order,
                    "relsco_order":0,
                    "org_id":data.id,
                    "org_name":data.name,
                    "relsco_type": "대내",
                    "type": "매출", 
                    "actual_curr_ym_value": 0,
                    "actual_last_ym_value": 0}

                o_org_relsco_false[data.ccorg] = {
                    "display_order": i_display_order,
                    "org_order": data.org_order,
                    "relsco_order":1,
                    "org_id":data.id,
                    "org_name":data.name,
                    "relsco_type": "대외",
                    "type": "매출", 
                    "actual_curr_ym_value": 0,
                    "actual_last_ym_value": 0}

                // 조직별 데이터 구성
                org_select.forEach(data2=>{
                    //해당 조직의 대내 / 대외 데이터 구분
                    const o_pl_relsco_true = pl_data[0][data2].find(data3=>data3.ccorg_cd === data.ccorg && data3.relsco_yn);
                    const o_pl_relsco_false = pl_data[0][data2].find(data3=>data3.ccorg_cd === data.ccorg && !data3.relsco_yn);

                    o_org_relsco_true[data.ccorg].actual_curr_ym_value += o_pl_relsco_true?.CURR_SECURED_SALE_AMT ?? 0;
                    o_org_relsco_true[data.ccorg].actual_last_ym_value += o_pl_relsco_true?.LAST_SECURED_SALE_AMT ?? 0;

                    o_org_relsco_false[data.ccorg].actual_curr_ym_value += o_pl_relsco_false?.CURR_SECURED_SALE_AMT ?? 0;
                    o_org_relsco_false[data.ccorg].actual_last_ym_value += o_pl_relsco_false?.LAST_SECURED_SALE_AMT ?? 0;
                })
            })
            // 합계 및 조직 데이터 배열화
            const a_total = Object.values(o_total);
            const a_org_relsco_true = Object.values(o_org_relsco_true);
            const a_org_relsco_false = Object.values(o_org_relsco_false);

            // 출력 데이터 구성

            oResult.push(...a_total);
            if(org_col_nm !== 'hdqt_ccorg_cd'){
                oResult.push(...a_org_relsco_true);
                oResult.push(...a_org_relsco_false);
            }

            //정렬
            const a_sort_field = [
                { field: "display_order", order: "asc" },
                { field: "org_order", order: "asc" },
                { field: "relsco_order", order: "asc" }
            ];
            oResult = sort_array(oResult, a_sort_field);

            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}