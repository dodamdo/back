const cds = require('@sap/cds');

module.exports = class InterfaceService extends cds.ApplicationService {

  init() {

    // BIX_transfer_check
    const BIX_transfer_check = require('./BIX_transfer_check');
    BIX_transfer_check(this);

    // WBS Project PROMIS 정보 누락
    const execute_wbs_prj_batch = require('./execute_wbs_prj_batch');
    execute_wbs_prj_batch(this);

    // 단 건 배치수행 API
    const execute_batch_renew = require('./execute_batch_renew');
    execute_batch_renew(this);

    // 인터페이스 수행 API 실행 핸들러 로직
    const execute_batch = require('./execute_batch');
    execute_batch(this);

    // 인터페이스 수행 API 실행 핸들러 로직 (월간)
    const execute_monthly_batch = require('./execute_monthly_batch');
    execute_monthly_batch(this);

    // 인터페이스 수행 API 실행 핸들러 로직 (주간)
    const execute_weekly_batch = require('./execute_weekly_batch');
    execute_weekly_batch(this);

    // 인터페이스 수행 API 실행 핸들러 로직 (비주기)
    const execute_custom_batch = require('./execute_custom_batch');
    execute_custom_batch(this);    

    const execute_batch_old = require('./execute_batch_old');
    execute_batch_old(this);

    const execute_batch_set = require('./execute_batch_set');
    execute_batch_set(this);

    const execute_expense_co_batch = require('./execute_expense_co_batch');
    execute_expense_co_batch(this);

    const execute_pl_wg_batch = require('./execute_pl_wg_batch');
    execute_pl_wg_batch(this);

    const execute_pl_os_batch = require('./execute_pl_os_batch');
    execute_pl_os_batch(this);

    const direct_execute_batch = require('./direct_execute_batch');
    direct_execute_batch(this);

    const execute_account_closing = require('./execute_account_closing');
    execute_account_closing(this);

    const execute_account_closing_confirm = require('./execute_account_closing_confirm');
    execute_account_closing_confirm(this);

    const execute_account_closing_cancel = require('./execute_account_closing_cancel');
    execute_account_closing_cancel(this);

    const get_job_list = require('./get_job_list');
    get_job_list(this);

    const create_job = require('./create_job');
    create_job(this);

    const update_job = require('./update_job');
    update_job(this);

    const delete_job = require('./delete_job');
    delete_job(this);

    // job_scheduler를 기준으로 HANA DB 업데이트 (nextRunAt 등)
    const refresh_job = require('./refresh_job');
    refresh_job(this);

    const get_job_schedule = require('./get_job_schedule');
    get_job_schedule(this);

    const create_job_schedule = require('./create_job_schedule');
    create_job_schedule(this);

    const update_job_schedule = require('./update_job_schedule');
    update_job_schedule(this);

    const delete_job_schedule = require('./delete_job_schedule');
    delete_job_schedule(this);

    return super.init()
  }
}
