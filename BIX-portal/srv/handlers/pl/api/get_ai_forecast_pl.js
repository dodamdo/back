const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const get_sale_margin = require('../../function/get_sale_margin');
const get_dt = require('../../function/get_dt');

module.exports = (srv) => {
    srv.on('get_ai_forecast_pl', async (req) => {
        try{

            req.data.month = new Date().getMonth() + 1

            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            await check_user_auth(req);

            // function 호출 리턴 객체
            const aRes = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');

            /**
             * common.org_full_level_view [조직정보]
             * 조직구조 테이블
             */
            const org_full_level = db.entities('common').org_full_level_view;

            // function 입력 파라미터
            //const { year, month, org_id, org_tp } = req.data;
            const { year, month, org_id, org_tp, version_month } = req.data;
            
            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd','org_name']).where({'org_id': org_id, 'org_tag' : req.data?.tag});

            if (!orgInfo) return '조직 조회 실패';

            // DB 쿼리 실행 (병렬)
            const [pl_data, dt_data]=await Promise.all([
                get_sale_margin(req,orgInfo,'forecast_org'),
                get_dt(req,orgInfo,'forecast_org')
            ])
            
            // 데이터가 없을 경우 빈배열 return
            if(!pl_data.length && !dt_data.length){
                return []
            }

            // 퍼센트 포맷 (소수 2자리, 반올림)
            const formatPercent = (n) => Number(((n ?? 0) * 100).toFixed(2)); 
            
            const curr_dt = dt_data.data.filter(data => data.YEAR === year)

            let o_sale = {
                type : '매출',
                forecast_value : (pl_data[0]?.CURR_FORECAST_SALE_AMT??0)/100000000,
                not_secured_value : (pl_data[0]?.CURR_NOT_SECURED_SALE_AMT??0)/100000000,
            }
            let o_margin = {
                type : '마진',
                forecast_value : (pl_data[0]?.CURR_FORECAST_MARGIN_AMT??0)/100000000,
                not_secured_value : (pl_data[0]?.CURR_NOT_SECURED_MARGIN_AMT??0)/100000000,
            }
            let o_margin_rate = {
                type : '마진율',
                forecast_value : formatPercent(pl_data[0]?.CURR_FORECAST_MARGIN_RATE??0),
                not_secured_value : formatPercent(pl_data[0]?.CURR_NOT_SECURED_MARGIN_RATE??0),
            }
            let o_dt_sale = {
                type : 'DT 매출',
                forecast_value : curr_dt.reduce((sum,data) => sum += (data?.FORECAST ?? 0), 0)/100000000,
                not_secured_value : curr_dt.reduce((sum,data) => sum += (data?.NOT_SECURED ?? 0), 0)/100000000,
            }
            aRes.push(o_sale,o_margin,o_margin_rate,o_dt_sale)

            return aRes;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}