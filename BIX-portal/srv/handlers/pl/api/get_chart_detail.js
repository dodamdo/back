const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');
const get_pipeline = require('../../function/get_pipeline');

module.exports = (srv) => {
    srv.on('get_chart_detail', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            
            // year, month 파라미터가 없을 경우 start_date파라미터 기준으로 year, month 데이터 생성
            req.data.year = new Date(req.data.end_date).getFullYear().toString()
            req.data.month = (new Date(req.data.end_date).getMonth()+1).toString().padStart(2,'0')

            await check_ver_by_date(req);
            await check_user_auth(req);
            
            // function 호출 리턴 객체
            let aRes = [];

            // cds 모듈을 통한 DB 커넥트
            const db = await cds.connect.to('db');
            
            /**
             * common.org_full_level_view [조직정보]
             * 조직구조 view
             */
            const org_full_level = db.entities('common').org_full_level_view;

            /**
             * function 입력 파라미터
             * deal_stage_cd (신규 = Lead, 확보 = Contracted, 실주 = DealLost, 포기 = Deselected)
             * order_target : biz_opp_nm
             * order_type : asc, desc
             */
            const { start_date, year, month, end_date, org_id, deal_stage_cd, date_type, order_target, order_type } = req.data;
            
            // deal_stage_cd 가 'DealLost' 일 경우 'Deal Lost'로 변경 (oData v4를 사용할때 ' ' 사용못함)
            let s_deal_stage_cd = deal_stage_cd === 'DealLost' ? 'Deal Lost' : deal_stage_cd

            /**
             * org_id 파라미터값으로 조직정보 조회
             */
            let orgInfo = await SELECT.one.from(org_full_level).columns(['org_level', 'org_ccorg_cd', 'org_name']).where({'org_id': org_id, 'org_tag' : 'C'});

            if (!orgInfo) return '조직 조회 실패';
            
            // DB 쿼리 실행 (병렬)
            const [chart_data,table_data] = await Promise.all([
                get_pipeline(req,orgInfo,'chart_chart',true),
                get_pipeline(req,orgInfo,'chart_table',true)
            ])

            // 당월까지 사용되는 데이터
            const type_chart_data = chart_data.filter(data => data.deal_stage_cd === s_deal_stage_cd)

            // deal stage cd가 Contracted일 경우 당월 이후에 사용되는 데이터
            const a_curr_type_chart_data = chart_data.filter(data => ['Lead', 'Identified', 'Negotiated', 'Qualifited', 'Validated', 'Contracted'].includes(data.deal_stage_cd))
            
            let o_chart = {}
            for(let i = 1; i < 13; i++){
                const b_check_type = (s_deal_stage_cd === 'Contracted' && i > Number(month))
                const s_date_type = b_check_type ? 'expected_contract_date' : 'deal_stage_chg_dt'
                const a_data = b_check_type ? a_curr_type_chart_data : type_chart_data

                let a_m_data = a_data.filter(data => (new Date(data[`${s_date_type}`]).getFullYear() === Number(year)) && (new Date(data[`${s_date_type}`]).getMonth()+1) === i)
                
                o_chart[`m${i}`] = {month: i, rodr: a_m_data.reduce((sum,data) => sum += (data?.rodr_year_amt??0),0), count: a_m_data.length}
            }
            
            let o_result = {chart:[],table:[]}   
            let o_temp, o_last_temp;

            // 월간 차트 데이터정리 (규모, 건수, 누적 규모/건수, 전월대비 규모/건수)
            for(let i = 1; i < 13; i++){
                if(i === 1 ){
                    o_temp = {
                        month : o_chart[`m${i}`]['month'],
                        rodr : o_chart[`m${i}`]['rodr'],
                        count : o_chart[`m${i}`]['count'],
                        rodr_rate : 0,
                        count_rate : 0,
                        rodr_sum : o_chart[`m${i}`]['rodr'],
                        cnt_sum : o_chart[`m${i}`]['count'],
                        status_flag : 'actual' 
                    }
                }else{
                    o_temp = {
                        month : o_chart[`m${i}`]['month'],
                        rodr : o_chart[`m${i}`]['rodr'],
                        count : o_chart[`m${i}`]['count'],
                        rodr_rate : o_chart[`m${i}`]['rodr'] - o_last_temp.rodr,
                        count_rate : o_chart[`m${i}`]['count'] - o_last_temp.count,
                        rodr_sum : o_last_temp.rodr_sum + o_chart[`m${i}`]['rodr'],
                        cnt_sum : o_last_temp.cnt_sum + o_chart[`m${i}`]['count'],
                        status_flag : Number(month) < i ? 'plan' : 'actual'  // month 파라미터 이하 월일 경우 actual, 이후는 plan
                    }
                }
                o_last_temp = o_temp
                o_result.chart.push(o_temp)
            }

            let a_table_data = table_data.pipeline
            let a_sfdc_data = table_data.sfdc

            // 테이블 데이터에 수주조직명 추가            
            a_table_data.forEach(data => {
                // Deal Stage코드가 Contracted(확보)일 경우
                if(deal_stage_cd === 'Contracted'){
                    let o_sale_org_temp = {}
                    let a_sale_org = []
                    // 사업기회번호, 사업기회ID, 버전과 같은 SFDC I/F 테이블 데이터 filter
                    let a_sfdc = a_sfdc_data.filter(sfdc => (sfdc.biz_opp_no_sfdc === data.biz_opp_no_sfdc && sfdc.biz_opp_no === data.biz_opp_no) && sfdc.ver === data.ver)
                    
                    // 매출조직 ccorg_cd로만 이루어져있는 배열
                    let a_org = [...new Set(a_sfdc.map(org => ({sale_ccorg_cd:org.sale_ccorg_cd, org_name:org.org_name})))]
                    
                    // 매출조직 ccorg_cd가 있을 경우 매출조직별 상세구성 추가
                    if(a_org.length>0){
                        a_org.forEach(org => {
                            if(!o_sale_org_temp[`${org.sale_ccorg_cd}`]){
                                let a_sfdc_org = a_sfdc.filter(sfdc => sfdc.sale_ccorg_cd === org.sale_ccorg_cd)
                                let i_ratio = a_sfdc_org.reduce((sum,o_sfdc) => sum += Number(o_sfdc.sales_ratio),0)
                                let i_prj_amt = a_sfdc_org.reduce((sum,o_sfdc) => sum += o_sfdc.prj_amt,0)
                                o_sale_org_temp[`${org.sale_ccorg_cd}`] = {sale_org_name:(org?.org_name ?? ''), sales_ratio: i_ratio, prj_amt: i_prj_amt};
                            }
                        })
                        a_sale_org = Object.values(o_sale_org_temp)
                        
                        // 매출조직별 상세 구성 매출금액 별 내림차순 정렬
                        a_sale_org = a_sale_org.sort((a, b) => b["prj_amt"] - a["prj_amt"]);
    
                        // 매출조직이 2개 이상일 경우 매출금액이 높은 매출조직명 외 n개로 수정
                        data['sale_org_name'] = a_sale_org.length > 1 ? `${a_sale_org[0].sale_org_name} 외 ${a_sale_org.length -1}개` : a_sale_org[0].sale_org_name
                    }
                    
                    data['org'] = a_sale_org
                } else {
                    // 메뉴 확장 버튼 ui를 위한 요소
                    data['org'] = [];
                }
            })
            
            /**
            * display_order기준 오름차순으로 정렬
            */
            let a_sort_field = [
                { field: order_target, order: order_type },
            ];
            sort_array(a_table_data,a_sort_field)
            
            // 10개씩 묶어서 보내기 위한 변수
            let a_temp = []

            // 10개 단위 이거나 마지막 데이터일 경우 o_result.table에 추가, a_temp 초기화
            a_table_data.forEach((data,idx) => {
                a_temp.push(data)
                
                if((idx+1)%10 === 0 || idx === a_table_data.length -1){
                    o_result.table.push(a_temp)
                    a_temp = []
                }
            })

            aRes = o_result

            return aRes;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    })
}