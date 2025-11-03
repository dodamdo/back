const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');

module.exports = (srv) => {
    srv.on('get_forecast_m_pl', async (req) => {
        try{
            return // 사용안함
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
             * pl.wideview_view [실적]
             * [부문/본부/팀 + 연월,금액] 팀,본부 단위의 프로젝트 실적비용 집계 뷰
             */
            const pl_org_view = db.entities('pl').wideview_view;
            const pl_account_view = db.entities('pl').wideview_account_view;
            /**
             * common.org_full_level_view [조직정보]
             * 조직구조 테이블
             */
            const org_full_level = db.entities('common').org_full_level_view;

            // function 입력 파라미터
            const { year, org_id } = req.data;
            const date_condition = month === '12' ? {'year': year, and: {month: {'>=':month}}} : {'year': year, 'month':month}

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd','lv3_ccorg_cd','org_tp'])
                .where({'org_id' : org_id});

            if (!orgInfo) return '조직 조회 실패';

            let org_level = orgInfo.org_level
            let org_col_nm = org_level + '_id'
            let org_tp = orgInfo.org_tp;
            let lv3_ccorg_cd = orgInfo.lv3_ccorg_cd;

            // 조직정보에 따라 조회 view변경
            let pl_view = pl_org_view
            if(!['lv1','lv2'].includes(org_level) && ((org_tp === 'hybrid' && lv3_ccorg_cd === '237100') || org_tp === 'account')){
                pl_view = pl_account_view
            }

            // 조직 레벨에 따른 동적 컬럼 및 그룹핑 설정
            const { pl_col_list, pl_groupBy_cols } = getDynamicColumns(org_col_nm);
            
            /**
             * 실적 조회용 SELECT 조건 - 연도, 데이터 타입, 
             */
            const pl_where_conditions = {...date_condition, 'src_type':'D', 'src_type': { '!=':'WA'}};
            
            // 전사 (lv1_) 레벨 조회일 경우, 조직 정보가 없는 ccorg_cd 포함하도록, org_id 조건 없이 전체 aggregation
            let pl_column = pl_col_list;
            let pl_where = org_col_nm === 'lv1_id' ? pl_where_conditions : { ...pl_where_conditions, [org_col_nm]: org_id };
            let pl_groupBy = pl_groupBy_cols;

            const pl_data = await SELECT.from(pl_view).columns(pl_column).where(pl_where).groupBy(...pl_groupBy);

            // pl 데이터가 없을 경우 빈배열 return
            if(!pl_data.length){
                return []
            }
            const o_total_order = {
                display_order : 1,
                div_name : '합계',
                type : '수주'
            }
            const o_total_order_count = {
                display_order : 2,
                div_name : '합계',
                type : '수주 건수'
            }
            const o_total_sale = {
                display_order : 3,
                div_name : '합계',
                type : '매출'
            }
            const o_total_sale_count = {
                display_order : 4,
                div_name : '합계',
                type : '매출 건수'
            }

            let a_month_data={}
            
            pl_data.forEach(a=>{
                if(!a_month_data[`a_${a.month_amt}_data`]){
                    a_month_data[`a_${a.month_amt}_data`]=[]
                }
                a_month_data[`a_${a.month_amt}_data`].push(a);
            })

            let a_result_data={}
            
            for(let i=1; i<13; i++){
                const s_month = i.toString().padStart(2,'0');
                
                if (!a_month_data[`a_${s_month}_data`]) {
                    a_month_data[`a_${s_month}_data`] = [];
                }
                
                a_month_data[`a_${s_month}_data`].forEach(a=>{
                    if(!a_result_data[`a_${a.div_id}_order`]){
                        a_result_data[`a_${a.div_id}_order`] = {
                            display_order : 1,
                            div_name : a.div_name,
                            type : '수주'
                        }
                        a_result_data[`a_${a.div_id}_order_count`] = {
                            display_order : 2,
                            div_name : a.div_name,
                            type : '수주 건수'
                        }
                        a_result_data[`a_${a.div_id}_sale`] = {
                            display_order : 3,
                            div_name : a.div_name,
                            type : '매출'
                        }
                        a_result_data[`a_${a.div_id}_sale_count`] = {
                            display_order : 4,
                            div_name : a.div_name,
                            type : '매출 건수'
                        }
                    }
                    
                    o_total_order['total_data'] = (o_total_order['total_data'] || 0) + (a?.rodr_amount ?? 0)
                    o_total_order[`m_${s_month}_data`] = (o_total_order[`m_${s_month}_data`] || 0) + (a?.rodr_amount ?? 0)
                    o_total_sale['total_data'] = (o_total_sale['total_data'] || 0) + (a?.sale_amount ?? 0)
                    o_total_sale[`m_${s_month}_data`] = (o_total_sale[`m_${s_month}_data`] || 0) + (a?.sale_amount ?? 0)
                    o_total_order_count['total_data'] = (o_total_order_count['total_data'] || 0) + (a.rodr_count)
                    o_total_order_count[`m_${s_month}_data`] = (o_total_order_count[`m_${s_month}_data`] || 0) + (a.rodr_count)
                    o_total_sale_count['total_data'] = (o_total_sale_count['total_data'] || 0) + (a.sale_count)
                    o_total_sale_count[`m_${s_month}_data`] = (o_total_sale_count[`m_${s_month}_data`] || 0) + (a.sale_count)

                    a_result_data[`a_${a.div_id}_order`][`m_${s_month}_data`] = (a?.rodr_amount ?? 0)
                    a_result_data[`a_${a.div_id}_sale`][`m_${s_month}_data`] = (a?.sale_amount ?? 0)
                    a_result_data[`a_${a.div_id}_order_count`][`m_${s_month}_data`] = (a.rodr_count)
                    a_result_data[`a_${a.div_id}_sale_count`][`m_${s_month}_data`] = (a.sale_count)
                    a_result_data[`a_${a.div_id}_order_count`][`total_data`] = (a_result_data[`a_${a.div_id}_order_count`][`total_data`] || 0) + (a.rodr_count)
                    a_result_data[`a_${a.div_id}_sale_count`][`total_data`] = (a_result_data[`a_${a.div_id}_sale_count`][`total_data`] || 0) + (a.sale_count)

                    if(i === 12){
                        a_result_data[`a_${a.div_id}_order`]['total_data'] = a?.rodr_amount_sum ?? 0
                        a_result_data[`a_${a.div_id}_sale`]['total_data'] = a?.sale_amount_sum ?? 0
                    }
                })
            }

            const a_result = Object.values(a_result_data)

            aRes.push(o_total_order,o_total_order_count,o_total_sale,o_total_sale_count,...a_result)

            return aRes
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })

    /**
     * 조직 레벨에 따른 동적 컬럼 및 그룹핑 설정
     */
    function getDynamicColumns(org_level) {
        switch (org_level) {
            case 'lv1_id':
                // 전사 레벨: 부문별로 집계
                return {
                    pl_col_list: ['month_amt', 'div_id', 'div_name',
                        'sum(sale_amount) as sale_amount', 'sum(rodr_amount) as rodr_amount',
                        'sum(sale_amount_sum) as sale_amount_sum', 'sum(rodr_amount_sum) as rodr_amount_sum',
                        'sum(case when rodr_amount=0 then 0 else 1 end) as rodr_count', 'sum(case when sale_amount=0 then 0 else 1 end) as sale_count'],
                    pl_groupBy_cols: ['month_amt', 'div_id', 'div_name']
                };
                
            case 'div_id':
                // 부문 레벨: 본부별로 집계 (div_id, div_name을 hdqt로 매핑)
                return {
                    pl_col_list: ['month_amt', 'hdqt_id as div_id', 'hdqt_name as div_name',
                        'sum(sale_amount) as sale_amount', 'sum(rodr_amount) as rodr_amount',
                        'sum(sale_amount_sum) as sale_amount_sum', 'sum(rodr_amount_sum) as rodr_amount_sum',
                        'sum(case when rodr_amount=0 then 0 else 1 end) as rodr_count', 'sum(case when sale_amount=0 then 0 else 1 end) as sale_count'],
                    pl_groupBy_cols: ['month_amt', 'hdqt_id', 'hdqt_name']
                };
                
            case 'hdqt_id':
                // 본부 레벨: 팀별로 집계 (div_id, div_name을 team으로 매핑)
                return {
                    pl_col_list: ['month_amt', 'team_id as div_id', 'team_name as div_name',
                        'sum(sale_amount) as sale_amount', 'sum(rodr_amount) as rodr_amount',
                        'sum(sale_amount_sum) as sale_amount_sum', 'sum(rodr_amount_sum) as rodr_amount_sum',
                        'sum(case when rodr_amount=0 then 0 else 1 end) as rodr_count', 'sum(case when sale_amount=0 then 0 else 1 end) as sale_count'],
                    pl_groupBy_cols: ['month_amt', 'team_id', 'team_name']
                };
                
            default:
                // 기본값 (기존 코드와 동일)
                return {
                    pl_col_list: ['month_amt', 'div_id', 'div_name',
                        'sum(sale_amount) as sale_amount', 'sum(rodr_amount) as rodr_amount',
                        'sum(sale_amount_sum) as sale_amount_sum', 'sum(rodr_amount_sum) as rodr_amount_sum',
                        'sum(case when rodr_amount=0 then 0 else 1 end) as rodr_count', 'sum(case when sale_amount=0 then 0 else 1 end) as sale_count'],
                    pl_groupBy_cols: ['month_amt', 'div_id', 'div_name']
                };
        }
    }
}