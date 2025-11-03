const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_dt = require('../../function/get_dt');

module.exports = (srv) => {
    srv.on('get_actual_dt_org_oi', async (req) => {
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
            const { year, month, org_id, org_tp } = req.data;
            const last_year = (Number(year) - 1).toString();
           
            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name', 'org_tp', 'lv3_ccorg_cd']).where({ 'org_id': org_id, 'org_tag' : req.data?.tag });
            if (!orgInfo) return '조직 조회 실패';

            //조직 정보를 where 조건에 추가
            let org_col_nm = orgInfo.org_level + '_ccorg_cd';
            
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
            } else { return; }

            // DB 쿼리 실행 (병렬)
            const [target_data, org_query, dt_data] = await Promise.all([
                get_org_target(req, year, ['B02'], 'org'),
                SELECT.from(org_full_level).where({ 'org_tag' : req.data?.tag }),
                get_dt(req, orgInfo, 'actual_org')
            ]);

            //데이터가 없을 경우 빈배열 반환
            if((dt_data.data?.length ?? 0) === 0 ){
                return [];
            }

            // org 리스트 정리
            const org_list = [];
            const ackerton_list = [];
            org_query.forEach(data=>{
                if(data[org_col_nm] === orgInfo.org_ccorg_cd && data['org_level'] !== 'team' && data['org_level'] === child_level){
                    const oTemp = {
                        id: data[search_org],
                        name: data[search_org_name],
                        ccorg: data[search_org_ccorg],
                        org_order: data['org_order'],
                        org_tp: data['org_tp']
                    };

                    //lv1, lv2일 경우
                    if(orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2'){
                        //ackerton partners(610000) 하위 조직은 제외. org_tp와 동일한 타입의 조직만 출력
                        if(data.lv3_ccorg_cd !== '610000' && data.org_tp === org_tp){
                            org_list.push(oTemp);
                        }
                    //lv1, lv2가 아닐 경우
                    }else{
                        org_list.push(oTemp);
                    }
                }

                //lv1, lv2에서 org_tp가 delivery일 경우 ackerton_list 작성
                if((orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2') && org_tp === 'delivery'){
                    //ackerton 하위 리스트를 작성하여 나중에 ackerton 조직 데이터 합산시 사용
                    if (!ackerton_list.find(data2 => data2 === data[search_org]) && data[search_org] && data['lv3_ccorg_cd'] === '610000') {
                        ackerton_list.push(data[search_org]);
                    }
                }
            });

            //lv1, lv2에서 org_tp가 delivery일 경우 ackerton값 베이스 작성
            let ack_data;
            if((orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2') && org_tp === 'delivery'){
                // ack 조직값
                const ackerton_org = org_query.find(data=>data.org_ccorg_cd === '610000');
                // ack 목표값
                const ack_target = target_data.find(data=>data.org_ccorg_cd === '610000');
                // 푸시할 ack 조직값
                const ack_org_data = {
                    id: ackerton_org['org_id'],
                    name: ackerton_org['org_name'],
                    ccorg: ackerton_org['org_ccorg_cd'],
                    org_order: ackerton_org['org_order'],
                    org_tp: ackerton_org['org_tp']
                };
                org_list.push(ack_org_data);

                // ack 데이터를 모을 베이스
                ack_data = { 
                    "org_order": ackerton_org['org_order'],
                    "org_id": ackerton_org['org_id'],
                    "org_name": ackerton_org['org_name'],
                    "target_curr_y_value": ack_target?.['B02'] ?? 0,
                    "target_last_y_value": 0,
                    "actual_curr_ym_value": 0,
                    "actual_last_ym_value": 0,
                    "actual_curr_ym_rate": 0,
                    "actual_last_ym_rate": 0
                };
            }

            //합계용 데이터 베이스 준비
            //부문 미만일 경우 조직명으로 합계 문구를 설정
            let s_total = orgInfo.org_name;
            //lv1, lv2일 경우 biz 테이블과 service테이블의 합계 문구를 설정.
            if(orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2'){
                if(org_tp === 'account'){
                    s_total = 'Biz 합계';
                }else{
                    s_total = 'Service 합계';
                }
            //lv3, 부문일 경우 합계 문구를 설정.
            }else if(orgInfo.org_level === 'lv3' || orgInfo.org_level === 'div'){
                s_total = '합계';
            };

            //합계 목표값
            const total_target = target_data.find(data2=>data2.org_ccorg_cd === orgInfo.org_ccorg_cd);
            //합계 베이스
            const total_data = {
                    "org_order": 0,
                    "org_id": org_id,
                    "org_name": s_total,
                    "target_curr_y_value": total_target?.['B02'] ?? 0,
                    "target_last_y_value": 0,
                    "actual_curr_ym_value": 0,
                    "actual_last_ym_value": 0,
                    "actual_curr_ym_rate": 0,
                    "actual_last_ym_rate": 0
                };

            //기타값 베이스
            const etc_data = { 
                "org_order": '9999999999999999',
                "org_id": '기타',
                "org_name": '기타',
                "target_curr_y_value": 0,
                "target_last_y_value": 0,
                "actual_curr_ym_value": 0,
                "actual_last_ym_value": 0,
                "actual_curr_ym_rate": 0,
                "actual_last_ym_rate": 0,
            };

            //전체 데이터 순환하며 id가 null인 값을 기타값으로 합산. ackerton_list에 포함될 경우 작성. 합계 값 합산.
            dt_data.data.forEach(data=>{
                // id가 null인 값 기타에 넣기
                if(!data.ID){
                    if(data.YEAR === year){
                        etc_data.actual_curr_ym_value += data?.SALE ?? 0;
                    }else if(data.YEAR === last_year){
                        etc_data.actual_last_ym_value += data?.SALE ?? 0;
                        etc_data.target_last_y_value += data?.SALE_YEAR_AMT ?? 0;
                    }
                }

                //ackerton_list가 작성되어 있을 경우. 해당 조직의 값은 ack_data에 합산
                if(ackerton_list.includes(data.ID)){
                    if(data.YEAR === year){
                        ack_data.actual_curr_ym_value += data?.SALE ?? 0;
                    }else if(data.YEAR === last_year){
                        ack_data.actual_last_ym_value += data?.SALE ?? 0;
                        ack_data.target_last_y_value += data?.SALE_YEAR_AMT ?? 0;
                    }
                }

                // 전체 데이터 순환하며 합계값 모으기
                if(data.YEAR === year){
                    total_data.actual_curr_ym_value += data?.SALE ?? 0;
                }else if(data.YEAR === last_year){
                    total_data.actual_last_ym_value += data?.SALE ?? 0;
                    total_data.target_last_y_value += data?.SALE_YEAR_AMT ?? 0;
                }
            })

            // 기타 값으로 따로 받은 데이터가 있고, 
            // lv1, lv2의 경우 org_tp가 account일 경우. lv1, lv2 하위의 경우 lv3_ccorg_cd가 237100일 때 기타값으로 따로 받은 값을 사용.
            // 기타 값을 사용할 경우 etc_data 및 total_data에 합산.
            if((dt_data.etc?.length ?? 0) > 0 && 
                (((orgInfo.org_level === 'lv1' || orgInfo.org_level === 'lv2') && org_tp === 'account') || orgInfo.lv3_ccorg_cd === '237100')){
                dt_data.etc.forEach(data=>{
                    if(data.YEAR === year){
                        //기타에 합산
                        etc_data.actual_curr_ym_value += data?.SALE ?? 0;

                        //합계에 합산
                        total_data.actual_curr_ym_value += data?.SALE ?? 0;
                    }else if(data.YEAR === last_year){
                        //기타에 합산
                        etc_data.actual_last_ym_value += data?.SALE ?? 0;
                        etc_data.target_last_y_value += data?.SALE_YEAR_AMT ?? 0;

                        //합계에 합산
                        total_data.actual_last_ym_value += data?.SALE ?? 0;
                        total_data.target_last_y_value += data?.SALE_YEAR_AMT ?? 0;
                    }
                })
            }

            //null값 및 기타값에 0값이 들어오는 경우가 있으므로, 기타값을 모은 데이터에 금년 실적이나 작년 실적이 있는 경우 기타 org정보를 org_list에 삽입하여 사용.
            if(etc_data.actual_curr_ym_value || etc_data.actual_last_ym_value){
                const org_temp = {
                    id: '기타',
                    name: '기타',
                    ccorg: '기타',
                    org_order: '9999999999999999',
                    org_tp: '기타'
                };
                org_list.push(org_temp);
            }

            //최종 데이터 만들기
            const a_data =[];
            org_list.forEach(data=>{
                // 금년 및 작년 데이터
                const curr_org_data = dt_data.data.find(data2=>data2.ID === data.id && data2.YEAR === year);
                const last_org_data = dt_data.data.find(data2=>data2.ID === data.id && data2.YEAR === last_year);
                // 목표값
                const select_target = target_data.find(data2=>data2.org_ccorg_cd === data.ccorg);

                //데이터 구성
                const o_org = {
                    "org_order": data.org_order,
                    "org_id": data.id,
                    "org_name": data.name,
                    "target_curr_y_value": select_target?.['B02'] ?? 0,
                    "target_last_y_value": last_org_data?.SALE_YEAR_AMT ?? 0,
                    "actual_curr_ym_value": curr_org_data?.SALE ?? 0,
                    "actual_last_ym_value": last_org_data?.SALE ?? 0,
                    "actual_curr_ym_rate": (select_target?.['B02'] ?? 0) === 0 ? 0 : (curr_org_data?.SALE ?? 0) / (select_target['B02'] * 100000000),
                    "actual_last_ym_rate": (last_org_data?.SALE_YEAR_AMT ?? 0) === 0 ? 0 : (last_org_data?.SALE ?? 0) / last_org_data.SALE_YEAR_AMT
                };
                //org_list의 id가 기타일 경우 모은 기타값을 사용.
                if(data.id === '기타'){
                    a_data.push(etc_data);
                //org_list의 ccorg가 61000일 경우 모은 akc 데이터를 사용.
                }else if(data.ccorg === '610000'){
                    a_data.push(ack_data);
                //나머지는 상단에서 구성한 o_org를 사용
                }else{
                    a_data.push(o_org);
                }
            })

            //합계 진척도
            total_data.actual_curr_ym_rate = (total_data?.target_curr_y_value ?? 0) === 0 ? 0 : (total_data?.actual_curr_ym_value ?? 0) / (total_data.target_curr_y_value * 100000000);
            total_data.actual_last_ym_rate = (total_data?.target_last_y_value ?? 0) === 0 ? 0 : (total_data?.actual_last_ym_value ?? 0) / total_data.target_last_y_value;

            //최종 return 값 구성
            oResult.push(total_data);
            if(!orgInfo.org_level.includes("hdqt")) {
                oResult.push(...a_data);
            }

            // 값이 없을 경우 빈배열 반환
            if(!total_data.actual_curr_ym_value && !total_data.actual_last_ym_value){
                return [];
            }

            //정렬
            const a_sort_field = [
                { field: "org_order", order: "asc" }
            ];
            oResult = sort_array(oResult, a_sort_field);
            
            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}