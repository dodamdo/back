const cds = require('@sap/cds');
const handle_log = require('../function/handle_log');

module.exports = class ComService extends cds.ApplicationService {
  init() {

    const get_available_org_list = require('./get_available_org_list');
    get_available_org_list(this);

    const get_org_descendant = require('./get_org_descendant');
    get_org_descendant(this);

    const get_type_target = require('./get_type_target');
    get_type_target(this);

    // const get_dashboard_chart = require('./get_dashboard_chart');
    // get_dashboard_chart(this);

    const get_user_org_info = require('./get_user_org_info');
    get_user_org_info(this);

    const execute_non_mm_project_update = require('./execute_non_mm_project_update');
    execute_non_mm_project_update(this);

    // 메뉴 권한제어
    const { Menus, Memo, pl_content_view } = cds.entities('ComService');

    /**
     * 메뉴 중 role 에 해당하는 메뉴만 사용자에게 강제 필터링
     */
    this.before('READ', Menus, async (req) => {
      // 기본적으로 user role 추가
      let aRoleList = [{ val: "user" }];

      // admin role 추가
      if (req.user.is("bix-portal-system-admin")) {
        aRoleList.push({ val: "admin" });
      };

      // manage role 추가
      if (req.user.is("bix-portal-manage") || req.user.is("bix-portal-system-admin")) {
        aRoleList.push({ val: "manage" });
      };

      // company role 추가
      if (req.user.is("bix-portal-company-viewer") || req.user.is("bix-portal-manage") || req.user.is("bix-portal-system-admin")) {
        aRoleList.push({ val: "company" });
      };

      // role에 따른 조건 설정
      let condition = [{ ref: ['role'] }, 'in', { list: aRoleList }];

      // manage, admin role이 아닌 경우 대시보드 제거
      if (!req.user.is("bix-portal-system-admin") && !req.user.is("bix-portal-manage") && !req.user.is("bix-portal-company-viewer")) {
        condition = condition.concat(["and", { ref: ['code'] }, '!=', { val: 'dashboard' }]);
      }

      // where 조건에 condition 추가
      if (!req.query.SELECT.where) {
        req.query.SELECT.where = condition;
      } else {
        // 기존 조건을 xpr로 감싸기
        const originalQuery = { xpr: req.query.SELECT.where };
        req.query.SELECT.where = [originalQuery, 'and', ...condition];
      }
    })

    /**
     * PL메뉴 중 role 에 해당하는 메뉴만 사용자에게 강제 필터링
     */
    this.before('READ', pl_content_view, async (req) => {
      // 기본적으로 user role 추가
      let aRoleList = [{ val: "user" }];

      //admin role 추가
      if (req.user.is("bix-portal-system-admin")) {
        aRoleList.push({ val: "admin" });
      };

      // manage role 추가
      if (req.user.is("bix-portal-manage") || req.user.is("bix-portal-system-admin")) {
        aRoleList.push({ val: "manage" });
      };

      // company role 추가
      if (req.user.is("bix-portal-company-viewer") || req.user.is("bix-portal-manage") || req.user.is("bix-portal-system-admin")) {
        aRoleList.push({ val: "company" });
      };

      // role에 따른 조건 설정
      let condition = [{ ref: ['role'] }, 'in', { list: aRoleList }];

      // where 조건에 condition 추가
      if (!req.query.SELECT.where) {
        req.query.SELECT.where = condition;
      } else {
        // 기존 조건을 xpr로 감싸기
        const originalQuery = { xpr: req.query.SELECT.where };
        req.query.SELECT.where = [originalQuery, 'and', ...condition];
      }
    })

    /**
     * Memo 테이블 조회 시 본인이 생성한 데이터만 조회
     */
    this.before('READ', Memo, async (req) => {
      let user_id = req.user?.id;
      let condition = [{ ref: ['createdBy'] }, '=', { val: user_id }];  // 생성자가 현재 사용자인 데이터만 필터링

      if (!req.query.SELECT.where) {  // 기존 조건이 없을 때는 생성자 조건만 추가
        req.query.SELECT.where = condition;
      } else {
        // 기존 조건을 xpr로 감싸기
        const originalQuery = { xpr: req.query.SELECT.where };
        req.query.SELECT.where = [originalQuery, 'and', ...condition];
      }
    })

    handle_log(this);

    return super.init();
  }
}