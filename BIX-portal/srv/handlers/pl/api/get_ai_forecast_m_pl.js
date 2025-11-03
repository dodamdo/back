const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');

module.exports = (srv) => {
    srv.on('get_ai_forecast_m_pl', async (req) => {
        try{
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
             * pl.wideview_view/pl.wideview_account_view [실적]
             * [부문/본부/팀 + 연월,금액] 팀,본부 단위의 프로젝트 실적비용 집계 뷰
             */
            const pl_org_view = db.entities('pl').wideview_view;
            const pl_account_view = db.entities('pl').wideview_account_view;
            /**
             * common.org_full_level_view [조직정보]
             * 조직구조 view
             */
            const org_full_level = db.entities('common').org_full_level_view;
            /**
             * 자회사 데이터 view
             */
            const sc_pl_view = db.entities('sc').pl_wideview_view

            // function 입력 파라미터
            //org_tp : Delivery(delivery), Account(account), 전사 or 조직 ('')
            const { year, month, org_id, org_tp, version_month } = req.data;
            let date_where = { 'year' : year, 'month' : version_month};
            if(month === '12'){
                date_where = {'year' : year, 'month' : { '>=' : version_month}};
            }
            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd','org_name']).where({'org_id': org_id, 'org_tag' : req.data?.tag});

            if (!orgInfo) return '조직 조회 실패';
            let org_level = orgInfo.org_level;
            let org_col_nm = org_level + '_id';
            
            // org_tp 파라미터에 따른 조회 view변경
            let pl_view = pl_org_view
            if(org_tp === 'account'){
                pl_view = pl_account_view
            }

            /**
             * pl 조회 컬럼
             * month 파라미터에 따른 확보, 미확보 매출, month 파라미터 이전 type = 'actual', 이후 type = 'plan'
             * 조회 조건 - 연도, 데이터 타입
             */
            let pl_col_list = [];
            for(let i=1; i<=12; i++){
                const i_month = Number(month);
                if(i<=i_month){
                    pl_col_list.push(`ifnull(sum(case when src_type = 'D' then 0 else sale_m${i}_amt end), 0)/100000000 as m_${i}_sale`)
                    pl_col_list.push(`'actual' as m_${i}_type`)
                }else{
                    pl_col_list.push(`ifnull(sum(sale_m${i}_amt), 0)/100000000 as m_${i}_sale`)                    
                    pl_col_list.push(`'plan' as m_${i}_type`)
                }
            }
            let pl_where_conditions = {src_type : {'!=':'WA'}, and:{...date_where}}

            // 전사 (lv1) 레벨 조회일 경우, 조직 정보가 없는 ccorg_cd 포함하도록, org_id 조건 없이 전체 aggregation
            let pl_where = org_level === 'lv1' ? pl_where_conditions : {...pl_where_conditions, [org_col_nm]: org_id}
            
            // DB 쿼리 실행 (병렬)
            const [pl_data, sc_pl_data]=await Promise.all([
                SELECT.from(pl_view).columns(pl_col_list).where(pl_where),
                SELECT.from(sc_pl_view).columns(pl_col_list).where(pl_where_conditions)
            ]) 

            // 조직정보가 1,2 레벨일 경우 자회사 데이터 추가. 합계 데이터 계산
            let o_result = {target:0}
            for(let i=1; i<=12; i++){
                let i_sale = pl_data[0][`m_${i}_sale`]
                let s_type = pl_data[0][`m_${i}_type`]
                // 1,2 레벨일 경우자회사 데이터 추가
                if(['lv1','lv2'].includes(org_level)){
                    i_sale += (sc_pl_data[0][`m_${i}_sale`])
                }
                o_result[`m_${i}_sale`] = i_sale
                o_result[`m_${i}_type`] = s_type
                o_result.target += i_sale
            }
            aRes.push(o_result);

            return aRes;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}