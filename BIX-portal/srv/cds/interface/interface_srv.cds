using from '../../../db/cds/common/version';
using from '../../../db/cds/common/interface_log';
using from '../../../db/cds/common/interface_master';
using from '../../../db/cds/common/interface_schedule';
using from '../../../db/cds/common/if_project';
using from '../../../db/cds/sc/if_expense';
using from '../../../db/cds/sc/if_labor';
using from '../../../db/cds/sc/if_pl';
using from '../../../db/cds/pl/if_wg';
using from '../../../db/cds/pl/if_wideview';

@impl                        : 'srv/handlers/interface/interface_handler.js' // handler 파일 경로 (default는 cds파일과 같은 경로)
@path                        : '/odata/v4/interface/' // API 호출 경로
@requires                    : [
    'bix-portal-manage',
    'bix-portal-system-admin',
    'job-scheduler'
]
@cds.server.body_parser.limit: '1000mb' // body 요청 사이즈 제한 증가
service InterfaceService {

    action   execute_batch_renew(batch_list: array of batch)                                                                                          returns array of ReturnTable;
    function execute_batch_old(ver: String(20), cust_param: String(20))                                                                               returns array of ReturnTable;
    function execute_batch_set(ver: String(20), source: String(50), table_name: String(30), erp_ver: String(50), auto_yn: Boolean, batch: batch_info) returns array of ReturnTable;
    action   direct_execute_batch(year: String(4), month: String(2), job_name: String(50), procedure_name: String(50), weekly: oWeekly)               returns ReturnTable;

    action   execute_batch(year: String(4), month: String(2), job_name: String(50), procedure_name: String(50), weekly: oWeekly, direct_yn: Boolean)  returns array of ReturnTable;
    action   execute_monthly_batch(ver_info: ver_info, job_name: String(50), procedure_name: String(50))                                              returns array of ReturnTable;
    action   execute_weekly_batch(job_name: String(50), weekly: oWeekly)                                                                              returns array of ReturnTable;
    action   execute_custom_batch(ver_info: ver_info, job_name: String(50))                                                                           returns array of ReturnTable;

    function execute_wbs_prj_batch(ver: String(20), ver_last: String(20), trsf: Boolean)                                                              returns array of ReturnTable;
    function execute_expense_co_batch(year: String(4), month: String(2))                                                                              returns ReturnTable;
    function execute_pl_wg_batch(year: String(4), month: String(2))                                                                                   returns ReturnTable;
    function execute_pl_os_batch(year: String(4), month: String(2))                                                                                   returns ReturnTable;

    function execute_account_closing()                                                                                                                returns ReturnTable;
    function execute_account_closing_confirm()                                                                                                        returns ReturnTable;
    function execute_account_closing_cancel()                                                                                                         returns ReturnTable;


    /**
     * ERP - BIX 전송체크 API (ER6001)
     */
    @requires: 'authenticated-user'
    action   BIX_transfer_check(I_CODE: String(100))                                                                                                  returns ERP_Return;

    type batch_info  : {
        batch_title : String(50);
        source      : String(30);
        table_name  : String(30);
    }

    type ERP_Return  : {
        O_RTCD    : String(1);
        O_MESSAGE : String(300);
    };

    type ReturnTable : {
        RESULT_CODE           : String(30);
        RESULT_VER            : String(20);
        RESULT_MESSAGE_CODE   : String(50);
        RESULT_MESSAGE_PARAMS : String(300);
        ERROR_TYPE            : String(30);
        SQL_ERROR_CODE        : String(30);
        SQL_ERROR_MESSAGE     : String(300)
    };

    type prj_no      : String(23);

    type batch       : {
        ver        : String(20);
        param      : String(20);
        if_step    : String(20);
        source     : String(30);
        table_name : String(30);
    };

    /**
     * 배치 잡 목록 조회
     */
    function get_job_list()                                                                                                                           returns array of job;

    type job         : {
        jobId       : String(20);
        name        : String(100);
        description : String(500);
        active      : Boolean;
        startTime   : String(50);
        endTime     : String(50);
        httpMethod  : String(10);
        action      : String(100);
        createdAt   : DateTime;
    }

    type ver_info    : {
        if_id   : UUID;
        ver     : String(20);
        tag     : String(1);
        year    : String(4);
        month   : String(2);
        auto_yn : Boolean;
    }

    /**
     * 주간 Pipeline Batch에서 사용하는 객체
     * ver : 배치를 실행할 특정 버전
     * count : 실패 횟수 (0 ~ 3)
     * status : 배치 실행 결과(S, P, E)
     * cust_param : cust_param (optional)
     */
    type oWeekly     : {
        ver        : String(20);
        count      : Integer;
        status     : String(1);
        cust_param : String(20);
    }

    /**
     * 배치 잡 스케줄링 조회
     */
    function get_job_schedule(jobId: String(20), jobName: String(100))                                                                                returns array of schedule;
    /**
     * 배치 잡 스케줄링 CUD
     */
    action   create_job(job: job, schedule: schedule, refresh: Boolean)                                                                               returns _status;
    action   create_job_schedule(schedule: schedule, refresh: Boolean)                                                                                returns _status;

    action   update_job(job: job)                                                                                                                     returns _status;
    action   update_job_schedule(schedule: schedule, refresh: Boolean)                                                                                returns _status;

    action   refresh_job(jobId: String(20), scheduleId: UUID)                                                                                         returns _status;

    type _status     : {
        status  : Integer;
        message : String(500);
    }

    action   delete_job(job: job)                                                                                                                     returns _status;
    action   delete_job_schedule(jobId: String(20), scheduleId: UUID)                                                                                 returns _status;

    type schedule    : {
        jobId          : String(20);
        scheduleId     : UUID;
        type           : String(20);
        data           : String(500);
        description    : String(500);
        active         : Boolean;
        startTime      : String(50);
        endTime        : String(50);
        cron           : String(50);
        time           : String(50);
        repeatInterval : String(50);
        repeatAt       : String(50);
        nextRunAt      : String(50);
    };
}
