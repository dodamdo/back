const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_rohc = require('../../function/get_rohc');

module.exports = (srv) => {
    srv.on('get_actual_rohc_org_oi', async (req) => {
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

            // 조직 정보
            const org_level = orgInfo.org_level;
            const org_col_nm = orgInfo.org_level+'_ccorg_cd';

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

            // DB 쿼리 실행 (병렬)
            const [target_query, org_query, rohc_data] = await Promise.all([
                get_org_target(req,year, ['A04','A06','C04'],'org'),
                SELECT.from(org_full_level).where({ 'org_tag' : req.data?.tag }),
                get_rohc(req, orgInfo, 'actual_detail')
            ]);

            // 데이터가 없을 때 빈 배열 반환
            if((rohc_data?.length ?? 0) === 0 ){
                return [];
            }
            
            if(!['lv1','lv2'].includes(org_level)){
                // 합계 및 하위 조직을 구성하기 위한 베이스 설정
                let total_select = 'service_total';
                if(orgInfo.lv3_ccorg_cd === '237100'){
                    total_select = 'biz_total';
                }
    
                // 합계값 구성
                const o_total_target = target_query.find(o_target => o_target.org_ccorg_cd === orgInfo.org_ccorg_cd);
                const i_total_target = o_total_target?.A06 ?? 0;
                let total_data
                if((rohc_data[0].total?.length ?? 0)>0){
                    total_data = rohc_data[0].total.find(data2=>data2.name === total_select);
                }else{
                    total_data = rohc_data[0].total;
                }
                // 합계 명칭 설정
                let s_total = orgInfo.org_level === 'hdqt' ? orgInfo.org_name : '합계';

                // 합계값 구성
                const o_total = {
                    "display_order": 0,
                    "sub_order": 0,
                    "org_id":org_id,
                    "org_name":s_total,
                    "target_curr_y_value": i_total_target,
                    "actual_curr_ym_value": total_data?.CURR_SECURED_ROHC_AMT ?? 0,
                    "actual_last_ym_value": total_data?.LAST_SECURED_ROHC_AMT ?? 0,
                    "actual_curr_ym_profit": total_data?.CURR_SECURED_CONTRIBUTION_AMT ?? 0,
                    "actual_last_ym_profit": total_data?.LAST_SECURED_CONTRIBUTION_AMT ?? 0,
                    "actual_curr_ym_labor": total_data?.CURR_SECURED_RSP_AMT ?? 0,
                    "actual_last_ym_labor": total_data?.LAST_SECURED_RSP_AMT ?? 0,
                };
                
                oResult.push(o_total);
            }

            // 하위 org 정리
            const org_list = [];
            org_query.forEach(data=>{
                if(data[org_col_nm] === orgInfo.org_ccorg_cd && data['org_level'] !== 'team' && data['org_level'] === child_level && data.lv3_ccorg_cd !== '610000'){
                    const oTemp = {
                        id: data[search_org],
                        name: data[search_org_name],
                        ccorg: data[search_org_ccorg],
                        org_order: data['org_order'],
                        org_tp: data['org_tp']
                    };

                    if(orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2'){
                        if(data.org_tp === 'delivery' || data.org_tp === 'account'){
                            org_list.push(oTemp);
                        }
                    }else{
                        org_list.push(oTemp);
                    }
                }
            });
            
            //최종 데이터 정리
            const org_data = [];
            org_list.forEach(data => {
                let display_order = 2;
                if(data.org_tp !== 'delivery'){
                    display_order = 1;
                }
                const o_rohc_data = rohc_data[0].rohc.find(o_data => o_data.ccorg_cd === data.ccorg);
                const o_org_target = target_query.find(o_target => o_target.org_ccorg_cd === data.ccorg);

                org_data.push({
                    "display_order": display_order,
                    "sub_order": data.org_order,
                    "org_id": data.id,
                    "org_name": data.name,
                    "target_curr_y_value": o_org_target?.A06 ?? 0,
                    "actual_curr_ym_value": o_rohc_data?.CURR_SECURED_ROHC_AMT ?? 0,
                    "actual_last_ym_value": o_rohc_data?.LAST_SECURED_ROHC_AMT ?? 0,
                    "actual_curr_ym_profit": o_rohc_data?.CURR_SECURED_CONTRIBUTION_AMT ?? 0,
                    "actual_last_ym_profit": o_rohc_data?.LAST_SECURED_CONTRIBUTION_AMT ?? 0,
                    "actual_curr_ym_labor": o_rohc_data?.CURR_SECURED_RSP_AMT ?? 0,
                    "actual_last_ym_labor": o_rohc_data?.LAST_SECURED_RSP_AMT ?? 0,
                });
            });

            if(orgInfo.org_level !== 'hdqt'){
                oResult.push(...org_data);
            }

            // 정렬
            const aSortFields = [
                { field: "display_order", order: "asc" },
                { field: "sub_order", order: "asc" }
            ];
            oResult = sort_array(oResult, aSortFields);

            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}