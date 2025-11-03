const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_dt = require('../../function/get_dt');
const sort_array = require('../../function/sort_array');

module.exports = (srv) => {
    srv.on('get_plan_cstco_by_biz_account_dt', async (req) => {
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
            const { year, month, org_id, account_cd } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회 및 버전 확인
             */
            const [orgInfo] = await Promise.all([
                SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name','lv3_ccorg_cd','org_tp']).where({'org_id': org_id, 'org_tag': req.data?.tag})
            ]);

            if (!orgInfo) return '조직 조회 실패';

            let org_level = orgInfo.org_level

            // const b_bd_n6 = account_cd === 'EX_CLOUD' && (['lv1','lv2'].includes(org_level) || orgInfo.org_ccorg_cd === '195200')

            // Function을 통해 데이터 호출
            const data = await get_dt(req,orgInfo,'forecast_cstco');

            // 데이터가 없을 경우 빈배열 return
            if(!data.data.length){
                return []
            }

            const dt_data = data.data.map(obj => {
                return Object.fromEntries(
                    Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
                )
            })
            // const bd_n6_data = data.etc.map(obj => {
            //     return Object.fromEntries(
            //         Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
            //     )
            // })

            // 연간 추정을 기준으로 상위 5개의 항목 slice. 나머지는 etc
            const a_curr_sale_data = dt_data.sort((oItem1, oItem2) => oItem2.forecast - oItem1.forecast).slice(0, 5);
            const a_curr_etc_sale_data = dt_data.sort((oItem1, oItem2) => oItem2.forecast - oItem1.forecast).slice(5);
            
            // if(b_bd_n6){
            //     a_curr_etc_sale_data.push(...bd_n6_data);
            // }

            let o_total = {cstco_nm:'합계', type:'매출', display_order:0, secured:0, not_secured:0, forecast:0}

            // 데이터 가공
            a_curr_sale_data.forEach((o_curr_data,idx) => {
                a_result.push({
                    display_order: idx+1,
                    secured: o_curr_data?.secured??0,
                    not_secured: o_curr_data?.not_secured??0,
                    forecast: o_curr_data?.forecast??0,
                    cstco_nm: !!o_curr_data.cstco_nm ? o_curr_data.cstco_nm : `기타(${o_curr_data.cstco_cd})`, // 고객명이 없을 경우 기타(고객 코드)로 변경
                    type: "매출"
                });
                o_total.secured += (o_curr_data?.secured??0)
                o_total.not_secured += (o_curr_data?.not_secured??0)
                o_total.forecast += (o_curr_data?.forecast??0)
            })

            //기타 항목
            let etc_data;
            if((a_curr_etc_sale_data?.length??0)>0){
                etc_data = {
                    display_order: 6,
                    secured: a_curr_etc_sale_data.reduce((iSum, oData)=>iSum += oData?.secured ?? 0 ,0),
                    not_secured: a_curr_etc_sale_data.reduce((iSum, oData)=>iSum += oData?.not_secured ?? 0 ,0),
                    forecast: a_curr_etc_sale_data.reduce((iSum, oData)=>iSum += oData?.forecast ?? 0 ,0),
                    cstco_nm: '기타',
                    type: "매출"
                }
                o_total.secured += etc_data.secured
                o_total.not_secured += etc_data.not_secured
                o_total.forecast += etc_data.forecast
            }

            //기타 값이 있다면 push
            if(etc_data?.secured || etc_data?.not_secured || etc_data?.forecast){
                a_result.push(etc_data);
            }

            if(!!dt_data.length){
                a_result.push(o_total);
            }
            
            /**
            * display_order, item_order기준 오름차순으로 정렬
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