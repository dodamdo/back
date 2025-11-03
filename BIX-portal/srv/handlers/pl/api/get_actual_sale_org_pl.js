const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_sale_margin = require('../../function/get_sale_margin');

module.exports = (srv) => {
    srv.on('get_actual_sale_org_pl', async (req) => {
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
            const { year, month, org_id, org_tp, display_type } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name', 'org_tp', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) {return '조직 조회 실패';}

            //조직 정보
            const org_col_nm = orgInfo.org_level + '_ccorg_cd';
            
            let search_org, search_org_name, search_org_ccorg, child_level;
            if (orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2' || orgInfo.org_level === 'lv3') {
                search_org = 'div_id';
                search_org_name = 'div_name';
                search_org_ccorg = 'div_ccorg_cd';
                child_level = 'div';
            } else if (orgInfo.org_level === 'div' || orgInfo.org_level === 'hdqt') {
                search_org = 'hdqt_id';
                search_org_name = 'hdqt_name';
                search_org_ccorg = 'hdqt_ccorg_cd';
                child_level = 'hdqt';
            } else { return []; }

            let s_sale_margin_type = 'actual_org_delivery_detail';
            if(org_tp === 'account' || orgInfo.lv3_ccorg_cd === '237100'){
                s_sale_margin_type = 'actual_org_account_detail';
            }
            // DB 쿼리 실행 (병렬)
            const [pl_data, target_data, org_query] = await Promise.all([
                get_sale_margin(req, orgInfo, s_sale_margin_type),
                get_org_target(req, year, ['A01', 'A02', 'A03'], 'org'),
                SELECT.from(org_full_level).where({ 'org_tag' : req.data?.tag })
            ])
            
            if(display_type !== 'chart' && (pl_data?.length ?? 0) === 0 ){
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

            //최종 데이터를 만들기 위한 function
            function createFinalData(org_data, select_data, array, target_data){
                const target = target_data;

                const sale_actual_curr_ym_value = select_data?.CURR_SECURED_SALE_AMT ?? 0;
                const sale_actual_last_ym_value = select_data?.LAST_SECURED_SALE_AMT ?? 0;
                const sale_actual_last_y_total_value = select_data?.LAST_SECURED_SALE_TOTAL_AMT ?? 0;

                const sale_data =
                    {
                        "display_order": 1,
                        "org_order": org_data.org_order,
                        "org_id": org_data.id,
                        "org_name": org_data.name,
                        "type": "매출",
                        "target_curr_y_value": target?.A01??0,
                        "actual_curr_ym_value": sale_actual_curr_ym_value,
                        "actual_last_ym_value": sale_actual_last_ym_value,
                        "actual_curr_ym_rate": (target?.A01??0) === 0 ? 0 : sale_actual_curr_ym_value / ((target?.A01??0)*100000000),
                        "actual_last_ym_rate": sale_actual_last_y_total_value === 0 ? 0 : sale_actual_last_ym_value / sale_actual_last_y_total_value,
                    };

                const margin_actual_curr_ym_value = select_data?.CURR_SECURED_MARGIN_AMT ?? 0;
                const margin_actual_last_ym_value = select_data?.LAST_SECURED_MARGIN_AMT ?? 0;
                const margin_actual_last_y_total_value = select_data?.LAST_SECURED_MARGIN_TOTAL_AMT ?? 0;
                const margin_data =
                    {
                        "display_order": 2,
                        "org_order": org_data.org_order,
                        "org_id": org_data.id,
                        "org_name": org_data.name,
                        "type": "마진",
                        "target_curr_y_value": target?.A03??0,
                        "actual_curr_ym_value": margin_actual_curr_ym_value,
                        "actual_last_ym_value": margin_actual_last_ym_value,
                        "actual_curr_ym_rate": (target?.A03??0) === 0 ? 0 : margin_actual_curr_ym_value / ((target?.A03??0) * 100000000),
                        "actual_last_ym_rate": margin_actual_last_y_total_value === 0 ? 0 : margin_actual_last_ym_value / margin_actual_last_y_total_value,
                    };
                array.push(sale_data, margin_data);
                
                if(org_data.name !== '기타' && org_data.name !== '자회사'){
                    const margin_rate_curr = sale_actual_curr_ym_value === 0 ? 0 : margin_actual_curr_ym_value / sale_actual_curr_ym_value;
                    const margin_rate_last = sale_actual_last_ym_value === 0 ? 0 : margin_actual_last_ym_value / sale_actual_last_ym_value;
                    const margin_rate_data =
                        {
                            "display_order": 3,
                            "org_order": org_data.org_order,
                            "org_id": org_data.id,
                            "org_name": org_data.name,
                            "type": "마진율",
                            "target_curr_y_value": (target?.A02??0)/100,
                            "actual_curr_ym_value": margin_rate_curr,
                            "actual_last_ym_value": margin_rate_last,
                            "actual_curr_ym_rate": 0,
                            "actual_last_ym_rate": 0,
                        };
                    array.push(margin_rate_data);
                }
            }

            //합계용 데이터
            const total_data = [];
            if(pl_data[0]?.total){
                let s_total = orgInfo.org_name;
                if(orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2'){
                    if(org_tp === 'account'){
                        s_total = 'Biz 합계';
                    }else{
                        s_total = 'Service 합계';
                    }
                }else if(orgInfo.org_level === 'lv3' || orgInfo.org_level === 'div'){
                    s_total = '합계';
                }
                const total_target = target_data.find(data=>data.org_ccorg_cd === orgInfo.org_ccorg_cd);
                const org_total = {
                                    id: org_id,
                                    name: s_total,
                                    ccorg: 'total',
                                    org_order: '001',
                                    org_tp: 'total'
                                };
                createFinalData(org_total, pl_data[0]?.total, total_data, total_target);// 데이터 구성을 위한 function 호출
            }

            //하위 조직 데이터 만들기
            const a_data =[];
            org_list.forEach(data=>{
                if((pl_data[0].pl?.length ?? 0)>0){
                    const select_data = pl_data[0].pl.find(data2=>data2.ccorg_cd === data.ccorg);
                    const select_target = target_data.find(data2=>data2.org_ccorg_cd === data.ccorg);
                    createFinalData(data, select_data, a_data, select_target);// 데이터 구성을 위한 function 호출
                }
            })

            //자회사 및 기타 추가 로직
            if(orgInfo.org_level !== 'hdqt'){
                if((pl_data[0].pl?.length ?? 0)>0){
                    pl_data[0].pl.forEach(data=>{
                        //자회사
                        if(data.ccorg_cd === 'sc'){
                            const org_temp = {
                                id: 'sc',
                                name: '자회사',
                                ccorg: 'sc',
                                org_order: '9999999999999998',
                                org_tp: 'sc'
                            };
                            createFinalData(org_temp, data, a_data);// 데이터 구성을 위한 function 호출
                        }
                        //기타
                        if(!data.ccorg_cd){
                            const org_temp = {
                                id: '기타',
                                name: '기타',
                                ccorg: '기타',
                                org_order: '9999999999999999',
                                org_tp: '기타'
                            };
                            createFinalData(org_temp, data, a_data);// 데이터 구성을 위한 function 호출
                        }
                    })
                }
            }

            //반환 데이터
            oResult.push(...total_data);
            if (orgInfo.org_level !== 'hdqt') {
                oResult.push(...a_data);
            }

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