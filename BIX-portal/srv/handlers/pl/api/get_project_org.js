const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');
const sort_array = require('../../function/sort_array');

module.exports = (srv) => {
    srv.on('get_project_org', async (req) => {
        try{
            /**
             * 핸들러 초기에 권한체크
             */
            await check_ver_by_date(req);
            // await check_user_auth(req);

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
             * pl.wideview_view [실적]
             */
            const pl_view = db.entities('pl').wideview_view;
            /**
             * common.code_header [코드 헤더 테이블]
             */
            const code_header = db.entities('common').code_header
            /**
             * common.dt_task_view [DT과제]
             */
            const dt_task = db.entities('common').dt_task_view
        
            // =================================================================================

            // function 입력 파라미터
            const {year,month} = req.data;
            const last_year = (Number(year) - 1).toString();
            const s_version_month = req.data.version_month

            let pl_column = [
                'year',
                'month',
                'biz_opp_no',
                'prj_no',
                'seq',
                `case when sale_ccorg_cd = rodr_ccorg_cd then 'S' when (length(sale_ccorg_cd) = 0 or sale_ccorg_cd is null) or (length(rodr_ccorg_cd) = 0 or rodr_ccorg_cd is null) then 'N' else 'D' end as search_condition`,
                `case when src_type = 'E' then 'ERP' when src_type = 'P' then 'Platform' when src_type = 'WO' then 'Working Group' when src_type = 'WA' then 'OS' else 'SFDC' end as src_type`,
                'prj_nm',
                'expected_contract_date',
                'prj_prfm_str_dt',
                'prj_prfm_end_dt',
                'cstco_nm',
                'cstco_cd',
                'biz_tp_account_nm',
                'biz_tp_account_cd',
                'rodr_div_name',
                'rodr_ccorg_cd',
                'sale_ccorg_cd',
                'rodr_div_ccorg_cd',
                'rodr_hdqt_name',
                'rodr_hdqt_ccorg_cd',
                'rodr_team_name',
                'rodr_team_ccorg_cd',
                'div_name',
                'div_ccorg_cd',
                'hdqt_name',
                'hdqt_ccorg_cd',
                'team_name',
                'team_ccorg_cd',
                'crov_div_yn',
                'deal_stage_cd',
                'ovse_biz_yn',
                'relsco_yn',
                'cnvg_biz_yn',
                'quote_target_no',
                'quote_issue_no',
                'prj_tp_cd',
                'si_os_div_cd',
                'itsm_div_yn',
                'tech_nm',
                'brand_nm',
                'dgtr_task_cd',
                'bd_n1_cd',
                'bd_n2_cd',
                'bd_n3_cd',
                'bd_n4_cd',
                'bd_n5_cd',
                'bd_n6_cd',
                'sale_year_amt',
                'margin_year_amt',
                'prj_prfm_year_amt'
            ]
            
            let a_q_sale = []
            let a_q_prj = []
            let a_q_margin = []
            for(let i = 1; i<=12; i++ ){
                pl_column.push(`sale_m${i}_amt`)
                pl_column.push(`prj_prfm_m${i}_amt`)
                pl_column.push(`margin_m${i}_amt`)

                a_q_sale.push(`sale_m${i}_amt`)
                a_q_prj.push(`prj_prfm_m${i}_amt`)
                a_q_margin.push(`margin_m${i}_amt`)
                
                if(i%3 === 0){
                    pl_column.push(`${a_q_sale.join('+')} as sale_q${i/3}_amt`)
                    pl_column.push(`${a_q_prj.join('+')} as prj_prfm_q${i/3}_amt`)
                    pl_column.push(`${a_q_margin.join('+')} as margin_q${i/3}_amt`)

                    a_q_sale = []
                    a_q_prj = []
                    a_q_margin = []
                }
            }
            let s_column = pl_column.join(', ')
            let s_where = `(year = ${last_year} or (year = '${year}' and month ${month === '12' ? '>=' : '='} ${s_version_month})) 
            and (
            (sale_ccorg_cd = rodr_ccorg_cd) 
            or (rodr_ccorg_cd in (select ccorg_cd from common_org_type where org_tp='delivery')) 
            or (length(sale_ccorg_cd) = 0 or sale_ccorg_cd is null)
            or (length(rodr_ccorg_cd) = 0 or rodr_ccorg_cd is null)
            )
            `

            const [data, code_data, dt_task_data] = await Promise.all([
                db.run(`select ${s_column} from pl_wideview_view where ${s_where}`),
                SELECT.from(code_header).where({ category:'project_type'}).columns(header => { header.items(item => { item.value, item.name }) }),
                SELECT.from(dt_task).columns(['dgtr_task_cd', 'dgtr_task_nm']).where({'tag' : req.data?.tag})
            ]) 

            const a_project_type = code_data[0].items;

            let a_key = Object.keys(data[0] || [])

            let a_result = []
            data.forEach(pl => {
                let o_prj_tp = a_project_type.find(prj => prj.value === pl.PRJ_TP_CD)
                let o_dt_task = dt_task_data.find(task => task.dgtr_task_cd === pl.DGTR_TASK_CD)
                
                let o_temp = {}
                a_key.forEach(key => {
                    o_temp[`${key.toLowerCase()}`] = key.includes('_YN') ? pl[`${key}`] === 0 ? false : true : pl[`${key}`]
                })

                o_temp['prj_tp_nm'] = o_prj_tp?.name??''
                o_temp['dgtr_task_nm'] = o_dt_task?.dgtr_task_nm??''

                a_result.push(o_temp)
            })

            // 정렬
            const a_sort_field = [
                { field: "prj_no", order: "asc" },
                { field: "seq", order: "asc" },
            ];

            a_result = sort_array(a_result, a_sort_field);

            oResult.push(...a_result)

            // 데이터 반환
            return oResult;
        } catch(error) { 
            console.error(error); 
            return {code:error.code, message:error.message, isError: true} 
        } 
    });
};