const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_org_target = require('../../function/get_org_target');
const sort_array = require('../../function/sort_array');
const get_dt = require('../../function/get_dt');

module.exports = (srv) => {
    srv.on('get_forecast_dt_account_oi', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            /**
             * API 리턴값 담을 배열 선언
             */
            const oResult = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            // =========================== 조회 대상 DB 테이블 ===========================
            // entities('<cds namespace 명>').<cds entity 명>
            // srv .cds 에 using from 구문에 엔티티가 속한 db .cds 파일이 최소 한 번이라도 걸려있어야 db.entities 로 엔티티 인식가능
            // (서비스에 등록할 필요는 없음)
            /**
             * common.org_full_level_view [조직정보]
             * 조직구조 view
             */
            const org_full_level = db.entities('common').org_full_level_view;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;
            const last_year = (Number(year) - 1).toString();

            /**
             * +++++ TBD +++++
             * 권한 체크하여 사용자가 조회 가능한 조직인지 판별 후 코드 진행
             */

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'lv3_ccorg_cd', 'org_ccorg_cd','org_tp'])
                .where({ 'org_id': org_id, 'org_tag' : req.data?.tag });

            if (!orgInfo) return '조직 조회 실패';

            let org_level = orgInfo.org_level;
            let org_ccorg_cd = orgInfo.org_ccorg_cd;

            // const b_bd_n6 = ['lv1','lv2'].includes(org_level) || org_ccorg_cd === '195200'

            // DB 쿼리 실행 (병렬)
            const [dt_pl_data, target_query] = await Promise.all([
                get_dt(req,orgInfo,'forecast_account'),
                get_org_target(req,year,['B02'],'account_dt'), // function의 핸들러를 통해서 필요한 목표값 불러옴 [ex) B02 = 'DT매출']
            ]);

            // pl 데이터가 없을 경우 빈배열 return 
            if(!dt_pl_data.data.length){
                return []
            }

            const dt_data = dt_pl_data.data.map(obj => {
                return Object.fromEntries(
                    Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
                )
            })
            // const etc_data = dt_pl_data.etc.map(obj => {
            //     return Object.fromEntries(
            //         Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
            //     )
            // })
            const account_data = dt_pl_data.base.map(obj => {
                return Object.fromEntries(
                    Object.entries(obj).map(([key, value]) => [key.toLowerCase(),value])
                )
            })

            // 데이터를 연도별로 fitler
            const curr_pl = dt_data.filter(o_pl => o_pl.year === year),
                  last_pl = dt_data.filter(o_pl => o_pl.year === last_year);

            // const curr_bd_n6_pl = etc_data.filter(o_pl => o_pl.year === year),
            //       last_bd_n6_pl = etc_data.filter(o_pl => o_pl.year === last_year)
                  
            // const curr_total_pl = b_bd_n6 ? [...curr_pl, ...curr_bd_n6_pl] : curr_pl,
            //       last_total_pl = b_bd_n6 ? [...last_pl, ...last_bd_n6_pl] : last_pl;
                  
            // 합계데이터
            let o_total = {
                'sale':{"display_order": 0, "type": "매출", "account_nm" : '합계', 'account_cd':'total', target:0},
            }
            // 매출
            o_total[`sale`]['secured_value'] = curr_pl.reduce((iSum, oData) => iSum += oData.secured, 0)
            o_total[`sale`]['not_secured_value'] = curr_pl.reduce((iSum, oData) => iSum += oData.not_secured, 0)
            o_total[`sale`]['forecast_value'] = curr_pl.reduce((iSum, oData) => iSum += oData.forecast, 0)
            o_total[`sale`]['last_forecast_value'] = last_pl.reduce((iSum, oData) => iSum += oData.forecast, 0)
            
            const org_target = target_query.find(target => target.org_ccorg_cd === org_ccorg_cd)
            
            // 데이터를 Account 코드 별로 정리
            let o_result = {}
            account_data.forEach(account => {
                let a_pl = curr_pl.filter(pl => pl.biz_tp_account_cd === account.biz_tp_account_cd);
                let a_last_pl = last_pl.filter(pl => pl.biz_tp_account_cd === account.biz_tp_account_cd);
                let o_curr_target = org_target?.[account.biz_tp_account_cd] ?? 0
                
                if(!o_result[`${account.biz_tp_account_cd}`]){
                    o_result[`${account.biz_tp_account_cd}`]={display_order : account.sort_order+1, account_nm : account.biz_tp_account_nm, account_cd : account.biz_tp_account_cd, type: "매출"}
                }

                o_result[`${account.biz_tp_account_cd}`]['secured_value'] = a_pl.reduce((iSum, oData) => iSum += oData.secured, 0)
                o_result[`${account.biz_tp_account_cd}`]['not_secured_value'] = a_pl.reduce((iSum, oData) => iSum += oData.not_secured, 0)
                o_result[`${account.biz_tp_account_cd}`]['forecast_value'] = a_pl.reduce((iSum, oData) => iSum += oData.forecast, 0)
                o_result[`${account.biz_tp_account_cd}`]['last_forecast_value'] = a_last_pl.reduce((iSum, oData) => iSum += oData.forecast, 0)

                // if(b_bd_n6 && account.biz_tp_account_cd === 'EX_CLOUD'){
                //     o_result[`${account.biz_tp_account_cd}`]['secured_value'] += curr_bd_n6_pl.reduce((iSum, oData) => iSum += oData.secured, 0)
                //     o_result[`${account.biz_tp_account_cd}`]['not_secured_value'] += curr_bd_n6_pl.reduce((iSum, oData) => iSum += oData.not_secured, 0)
                //     o_result[`${account.biz_tp_account_cd}`]['forecast_value'] += curr_bd_n6_pl.reduce((iSum, oData) => iSum += oData.forecast, 0)
                //     o_result[`${account.biz_tp_account_cd}`]['last_forecast_value'] += last_bd_n6_pl.reduce((iSum, oData) => iSum += oData.forecast, 0)
                // }

                o_result[`${account.biz_tp_account_cd}`]['plan_ratio'] = (o_result[`${account.biz_tp_account_cd}`]['forecast_value']) - ((o_curr_target)*100000000)
                o_result[`${account.biz_tp_account_cd}`]['yoy'] = (o_result[`${account.biz_tp_account_cd}`]['forecast_value']) - (o_result[`${account.biz_tp_account_cd}`]['last_forecast_value'])
                o_total[`sale`]['target'] += (o_curr_target)
            })
            
            o_total[`sale`]['plan_ratio'] = o_total[`sale`]['forecast_value'] - (o_total[`sale`]['target']*100000000)
            o_total[`sale`]['yoy'] = o_total[`sale`]['forecast_value'] - o_total[`sale`]['last_forecast_value']

            // 객체 데이터를 배열로 변경
            let a_result = Object.values(o_result)
            let a_total = Object.values(o_total);

            /**
            * display_order기준 오름차순으로 정렬
            */
            let a_sort_field = [
                { field: "display_order", order: "asc" },
            ];
            a_result = sort_array(a_result,a_sort_field)

            oResult.push(...a_total,...a_result)

            return oResult
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
}