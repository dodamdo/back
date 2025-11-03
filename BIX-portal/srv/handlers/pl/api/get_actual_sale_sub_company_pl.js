const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_sub_company = require('../../function/get_sub_company');

module.exports = (srv) => {
    srv.on('get_actual_sale_sub_company_pl', async (req) => {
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
             * common_org_full_level_view [조직정보]
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, type} = req.data;

            let s_call_type = 'detail_adj';
            if(type === 'preAdj'){
                s_call_type = 'detail_preadj';
            }

            // DB 쿼리 실행 (병렬)
            const [target_data, org_query, sc_data] = await Promise.all([
                get_org_target(req, year, ['A01','A02','A03'], 'sub'),
                SELECT.from(org_full_level).where({'org_tag' : req.data?.tag}),
                get_sub_company(req, s_call_type)
            ]);

            //조직 정리
            const a_list=[];
            org_query.forEach(data=>{
                let nation;
                switch (data.org_ccorg_cd) {
                    case "321100":
                        {
                            nation = 'USA';
                            break;
                        }
                    case "321200":
                        {
                            nation = 'EUR';
                            break;
                        }
                    case "524500":
                        {
                            nation = 'CHN';
                            break;
                        }
                    case "524900":
                        {
                            nation = 'JPA';
                            break;
                        }
                    case "610000":
                        {
                            nation = 'ACK';
                            break;
                        }
                }

                if(nation){
                    const temp = {
                        name:data.org_name,
                        id:nation,
                        org_ccorg_cd:data.org_ccorg_cd,
                        org_order:nation === 'ACK' ? '9999999999999' : data.org_order
                    }

                    //2024년 조정후에서만 ACK 조직 등장
                    if(nation !== 'ACK'){
                        a_list.push(temp);
                    }else if(nation === 'ACK' && Number(year) <= 2024 && !type){
                        a_list.push(temp);
                    }
                }
            });
            //ATS는 조직리스트에서 잡히지 않으므로 따로 추가
            a_list.push({name:'ATS', id:'ATS', org_order:'9999999999998', org_ccorg_cd:'ATS'});

            //조직별 데이터 베이스
            const org_data=[];
            const a_type_list = ['매출','마진','마진율'];
            a_list.map(list=>{
                for(const type of a_type_list){
                    const o_temp = {
                        "id": list.id,
                        "org_ccorg_cd": list.org_ccorg_cd,
                        "org_name": list.name,
                        "type": type,
                        "org_order":list.org_order,
                        "target_curr_y_value": 0,
                        "actual_curr_ym_value": 0,
                        "actual_last_ym_value": 0,
                        "actual_curr_ym_rate": 0,
                        "actual_last_ym_rate": 0
                    };
                    org_data.push(o_temp);
                }
            })

            //조직별 데이터 정리
            const sum_target_data = {sum_target_sale:0,sum_target_margin:0};
            org_data.forEach(data=>{
                const find_sc_data = sc_data[0].find(data2=>data2.NATION === data.id);
                const find_target_data = target_data.find(data2=>data2.ccorg_cd === data.org_ccorg_cd);

                if(data.type === '매출'){
                    data.target_curr_y_value = find_target_data?.A01 ?? 0;
                    data.actual_curr_ym_value = find_sc_data?.CURR_SECURED_SALE ?? 0;
                    data.actual_last_ym_value = find_sc_data?.LAST_SECURED_SALE ?? 0;
                    data.actual_curr_ym_rate = (find_target_data?.A01 ?? 0) === 0 ? 0 : (find_sc_data?.CURR_SECURED_SALE ?? 0) / ((find_target_data?.A01 ?? 0)*100000000);
                    data.actual_last_ym_rate = (find_sc_data?.LAST_SALE_TARGET ?? 0) === 0 ? 0 : (find_sc_data?.LAST_SECURED_SALE ?? 0) / (find_sc_data?.LAST_SALE_TARGET ?? 0);

                    sum_target_data.sum_target_sale += find_target_data?.A01 ?? 0;
                }else if(data.type === '마진'){
                    data.target_curr_y_value = find_target_data?.A03 ?? 0;
                    data.actual_curr_ym_value = find_sc_data?.CURR_SECURED_MARGIN ?? 0;
                    data.actual_last_ym_value = find_sc_data?.LAST_SECURED_MARGIN ?? 0;
                    data.actual_curr_ym_rate = (find_target_data?.A03 ?? 0) === 0 ? 0 : (find_sc_data?.CURR_SECURED_MARGIN ?? 0) / ((find_target_data?.A03 ?? 0)*100000000);
                    data.actual_last_ym_rate = (find_sc_data?.LAST_MARGIN_TARGET ?? 0) === 0 ? 0 : (find_sc_data?.LAST_SECURED_MARGIN ?? 0) / (find_sc_data?.LAST_MARGIN_TARGET ?? 0);
                    
                    sum_target_data.sum_target_margin += find_target_data?.A03 ?? 0;
                }else if(data.type === '마진율'){
                    data.target_curr_y_value = (find_target_data?.A02 ?? 0)/100;
                    data.actual_curr_ym_value = find_sc_data?.CURR_SECURED_MARGIN_RATE ?? 0;
                    data.actual_last_ym_value = find_sc_data?.LAST_SECURED_MARGIN_RATE ?? 0;
                    data.actual_curr_ym_rate = 0;
                    data.actual_last_ym_rate = 0;
                }
            });

            //합계 데이터 정리
            const total_sc_data = sc_data[0].find(data2=>data2.CCORG_CD === 'total');
            const total_sale_data = {
                "org_ccorg_cd": '합계',
                "id": 'total',
                "org_name": '합계',
                "type": '매출',
                "org_order":'001',
                "target_curr_y_value": sum_target_data?.sum_target_sale ?? 0,
                "actual_curr_ym_value": total_sc_data?.CURR_SECURED_SALE ?? 0,
                "actual_last_ym_value": total_sc_data?.LAST_SECURED_SALE ?? 0,
                "actual_curr_ym_rate": (sum_target_data?.sum_target_sale ?? 0) === 0 ? 0 : (total_sc_data?.CURR_SECURED_SALE ?? 0) / (sum_target_data.sum_target_sale * 100000000),
                "actual_last_ym_rate": (total_sc_data?.LAST_SALE_TARGET ?? 0) === 0 ? 0 : (total_sc_data?.LAST_SECURED_SALE ?? 0) / (total_sc_data.LAST_SALE_TARGET)
            }
            const total_margin_data = {
                "org_ccorg_cd": '합계',
                "id": 'total',
                "org_name": '합계',
                "type": '마진',
                "org_order":'002',
                "target_curr_y_value": sum_target_data?.sum_target_margin ?? 0,
                "actual_curr_ym_value": total_sc_data?.CURR_SECURED_MARGIN ?? 0,
                "actual_last_ym_value": total_sc_data?.LAST_SECURED_MARGIN ?? 0,
                "actual_curr_ym_rate": (sum_target_data?.sum_target_margin ?? 0) === 0 ? 0 : (total_sc_data?.CURR_SECURED_MARGIN ?? 0) / (sum_target_data.sum_target_margin * 100000000),
                "actual_last_ym_rate": (total_sc_data?.LAST_MARGIN_TARGET ?? 0) === 0 ? 0 : (total_sc_data?.LAST_SECURED_MARGIN ?? 0) / (total_sc_data.LAST_MARGIN_TARGET)
            }
            const total_margin_rate_data = {
                "org_ccorg_cd": '합계',
                "id": 'total',
                "org_name": '합계',
                "type": '마진율',
                "org_order":'003',
                "target_curr_y_value": (sum_target_data?.sum_target_sale ?? 0) === 0 ? 0 : (sum_target_data?.sum_target_margin ?? 0)/sum_target_data.sum_target_sale,
                "actual_curr_ym_value": total_sc_data?.CURR_SECURED_MARGIN_RATE ?? 0,
                "actual_last_ym_value": total_sc_data?.LAST_SECURED_MARGIN_RATE ?? 0,
                "actual_curr_ym_rate": 0,
                "actual_last_ym_rate": 0
            };
            oResult.push(total_sale_data, total_margin_data, total_margin_rate_data, ...org_data);

            //정렬
            const a_sort_field = [
                { field: "org_order", order: "asc" }
            ];
            oResult = sort_array(oResult, a_sort_field);
            
            //반환
            return oResult
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}