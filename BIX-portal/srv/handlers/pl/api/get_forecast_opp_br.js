const check_user_auth = require('../../function/check_user_auth');
const check_ver_by_date = require('../../function/check_ver_by_date');

module.exports = (srv) => {
    srv.on('get_forecast_opp_br', async (req) => {
        try {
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
             * rsp.opp_labor [인건비 정보]
             */
            const org_full_level = db.entities('common').org_full_level_view;

            /**
             * common.project_view [프로젝트 정보]
             */
            const project = db.entities('common').project_view;

            /**
             * rsp.opp_labor [인건비 정보]
             */
            const rsp = db.entities('rsp').opp_labor;
            // =================================================================================

            // function 입력 파라미터
            const { year, month, org_id } = req.data;

            // 파라미터 org_id를 기준으로 ccorg_cd 반환
            const orgInfo = await SELECT.one.from(org_full_level).columns(['org_ccorg_cd']).where({ 'org_id': org_id });
            if (!orgInfo) throw new Error("조직 정보가 없습니다.");

            const s_version_month = req.data.version_month
            const date_condition = month === '12' ? { 'year': year, and: { month: { '>=': s_version_month } } } : { 'year': year, 'month': s_version_month };

            /**
             * rsp 조회 컬럼 - ERP Cost Center, 사업기회 번호, 프로젝트 타입명, 수주금액, 매출금액, 인건비
             * 조회 조건 - 년도, 사업기회 번호가 존재하는것, ERP Cost Center  
             */
            const rsp_column = ['ccorg_cd', 'biz_opp_no', 'prj_tp_nm', 'sum(received_order_amt) as received_order_amt', 'sum(sales_amt) as sales_amt', 'sum(sales_amt*(1-(margin_rate/100))) as labor_cost'];
            const rsp_where = { ...date_condition, 'length(biz_opp_no)': { '>': 0 }, 'ccorg_cd': orgInfo.org_ccorg_cd };
            const rsp_groupBy = ['ccorg_cd', 'biz_opp_no', 'prj_tp_nm'];

            /**
             * project 조회 컬럼 - 사업기회 번호, 사업기회 명
             * 조회 조건 - 사업기회 번호/이름이 존재하는것
             */
            const project_column = ['biz_opp_no', 'biz_opp_nm'];
            const project_where = { 'length(biz_opp_no)': { '>': 0 }, 'length(biz_opp_nm)': { '>': 0 } };

            // DB 쿼리 실행 (병렬)
            const [rsp_data, opp_data] = await Promise.all([
                SELECT.distinct.from(rsp).columns(rsp_column).where(rsp_where).groupBy(...rsp_groupBy),
                SELECT.from(project).columns(project_column).where(project_where)
            ]);

            // rsp 데이터가 없을 경우 빈배열 return 
            if (!rsp_data.length) {
                return []
            }

            // rsp 데이터에 사업기회명 추가하여 결과값에 추가
            rsp_data.forEach(o_rsp => {
                const o_opp = opp_data.find(o_find => o_find.biz_opp_no === o_rsp.biz_opp_no);
                if (o_opp) {
                    const o_temp = {
                        'biz_opp_no': o_rsp.biz_opp_no,
                        'biz_opp_nm': o_opp.biz_opp_nm,
                        'prj_tp_nm': o_rsp.prj_tp_nm,
                        'labor_cost': o_rsp.labor_cost || 0,
                        'received_order_amt': o_rsp.received_order_amt || 0,
                        'sales_amt': o_rsp.sales_amt || 0
                    }
                    oResult.push(o_temp);
                }
            })

            return oResult;
        } catch (error) {
            console.error(error);
            return { code: error.code, message: error.message, isError: true }
        }
    });
}