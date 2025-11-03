const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_org_target = require('../../function/get_org_target');
const get_bau = require('../../function/get_bau');

module.exports = (srv) => {
    srv.on('get_forecast_bau_detail', async (req) => {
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
             */
            const org_full_level = db.entities('common').org_full_level_view;

            // function 입력 파라미터
            const { year, month, org_id, org_tp } = req.data;

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'lv3_ccorg_cd', 'org_name', 'org_tp'])
                .where({'org_id': org_id, 'org_tag': req.data?.tag});

            if (!orgInfo) return '조직 조회 실패';

            // DB 쿼리 실행 (병렬)
            const [query, target_data] = await Promise.all([
                get_bau(req,orgInfo,'forecast_org'),
                get_org_target(req,year,['B05','B06'],'org') // function에 있는 핸들러를 통해서 필요한 목표값 불러옴 [ex) A01 = '매출']
            ]);
            
            // display_typr이 chart가 아니고 pl 데이터가 없을경우 빈배열 return 
            if(!query.length){
                return []
            }
            
            let total_target = target_data.find(target => target.org_id === org_id)

            let a_total = query.filter(data => data.org_id === 'total')
            let a_sc = query.filter(data => data.org_id === 'sc')
            let a_etc = query.filter(data => data.org_id === 'etc')
            let a_data = query.filter(data => !['total','sc','etc'].includes(data.org_id))
            
            if(!!a_total.length){
                let o_total_sale = a_total.find(data => data.type === '매출')
                let o_total_margin = a_total.find(data => data.type === '마진')
                let o_total_margin_rate = a_total.find(data => data.type === '마진율')
    
                let i_total_sale_target = (total_target?.B05 ?? 0)*100000000
                let i_total_margin_target = (total_target?.B06 ?? 0)*100000000
    
                o_total_sale.plan_ratio = (o_total_sale?.forecast_value ?? 0) - i_total_sale_target
                o_total_margin.plan_ratio = (o_total_margin?.forecast_value ?? 0) - i_total_margin_target
                o_total_margin_rate.plan_ratio = (o_total_margin_rate?.forecast_value ?? 0) - (i_total_sale_target === 0 ? 0 : i_total_margin_target / i_total_sale_target)

                oResult.push(o_total_sale, o_total_margin, o_total_margin_rate)
            }
            
            a_data.forEach(data => {
                let o_target = target_data.find(target => target.org_id === data.org_id);
                const i_sale_target = (o_target?.B05 ?? 0)*100000000
                const i_margin_target = (o_target?.B06 ?? 0)*100000000
                
                if(data.type === '매출') data.plan_ratio = (data?.forecast_value ?? 0) - i_sale_target
                if(data.type === '마진') data.plan_ratio = (data?.forecast_value ?? 0) - i_margin_target
                if(data.type === '마진율') data.plan_ratio = (data?.forecast_value ?? 0) - (!i_sale_target ? 0 : i_margin_target/i_sale_target)
            })

            /**
            * display_order, item_order기준 오름차순으로 정렬
            */
            let aSortFields = [
                { field: "display_order", order: "asc" },
                { field: "item_order", order: "asc" },
            ];
            a_data = sort_array(a_data, aSortFields)

            /**
            * 본부 레벨이 아닐 경우만 기타 데이터 push
            */
            oResult.push(...a_data)

            if(a_sc.length > 0) oResult.push(...a_sc)
            if(a_etc.length > 0) oResult.push(...a_etc)

            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
};