const cds = require('@sap/cds');
const get_available_org_list = require('../function/get_available_org_list');

module.exports = class ReportService extends cds.ApplicationService {
    init() {
        // 기존 스냅샷 생성 핸들러
        const create_snapshot = require('./create_snapshot');
        create_snapshot(this);

        // 기존 메일 발송 핸들러
        const send_report_mail = require('./mail/mail_handler');
        send_report_mail(this);

        // AI 컨텐츠 생성 핸들러 추가
        const generate_ai_content = require('./generate_ai_content');
        generate_ai_content(this);

        // 주간 및 월간 보고서 데이터 테이블
        const { Component_Result } = cds.entities('ReportService');

        // /**
        //  * 주간 및 월간 보고서 권한 제어
        //  */
        this.before('READ', Component_Result, async (req) => {
            // 관리자 권한을 갖고 있지 않을 때
            if (!req.user.is("bix-portal-system-admin") && !req.user.is("bix-portal-manage") && !req.user.is("bix-portal-company-viewer")) {
                // Symbol을 이용한 방식
                // let aSymbol = Object.getOwnPropertySymbols(req.query);
                // let oSymbol = aSymbol.find(sym => sym.toString() === "Symbol(original)");
                // let query = req.query[oSymbol];

                // Component_Result에 포함된 필터 조건
                let req_filter = req.req.query["$filter"];
                let req_filter_id = req_filter.split(" and ").find(sFilter => sFilter.includes("execution_id"));
                let execution_id = req_filter_id.split(" eq ")[1];

                const db = await cds.connect.to('db');

                // 관리자 권한 없을 때 사번을 기준으로 권한 제어
                const emp_no = req.user.attr?.emp_no?.[0];
                if (!emp_no) return req.reject(403, 'No Auth');    // 사번 없으면 return

                // report_role_map 테이블에서 사용자 사번에 할당된 권한 조회
                const report_role_map = db.entities('ComService').report_role_map;
                const role_array = await SELECT.from(report_role_map).columns(["ccorg_cd"]).where({ emp_no: emp_no });

                // 권한이 없으면 return
                if (!role_array) return req.reject(403, 'No Auth');

                if (role_array.find(role => !role.ccorg_cd)) {
                    // 전사 권한 보유 (ccorg_cd가 빈 값인 데이터를 가진 사용자)
                } else {
                    // 조회하려는 보고서 정보
                    const Execution = db.entities('ReportService').Execution;
                    const target = await SELECT.one.from(Execution).columns(["target_org_id"]).where({ id: execution_id });

                    // 타겟이 없으면 return
                    if (!target) return req.reject(403, 'No Auth');

                    // 조회하려는 보고서의 org_id
                    const target_org_id = target["target_org_id"];

                    // 사용자가 접근 가능한 조직 목록
                    const available_org_list = await get_available_org_list(req);

                    // report_role_map을 기준으로 사용자가 접근할 수 있는 보고서 ccorg_cd 목록
                    const ccorg_cd_array = role_array.map(role => role.ccorg_cd);

                    // 조회하려는 보고서 org_id와 사용자가 접근 가능한 ccorg_cd의 합집합이 존재하는지 확인
                    const org = available_org_list.find(org => org.org_id === target_org_id && ccorg_cd_array.includes(org.org_ccorg_cd));
                    if (!org) return req.reject(403, 'No Auth');   // 일치하는 조직이 없으면 return;
                }
            }
        })

        return super.init()
    }
}
