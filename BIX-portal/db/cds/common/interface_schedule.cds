using {managed} from '@sap/cds/common';
using common.interface_log_view as common_interface_log_view from '../common/view/interface_log_view';

namespace common;

/**
 * I/F 배치 잡 스케줄 마스터
 *
 * MASTER TABLE
 * [BIX 테이블]
 */
@cds.autoexpose: true
entity interface_schedule : managed {
    key job_name    : String(50);
        job_id      : UUID;
        job_info    : String(100);
        period      : String(10)        @title: '월/주간';
        category    : String(20)        @title: '타입 구분';
        due_date    : Integer default 0 @title: '마감 이후 대기일자';
        pattern     : String(100)       @title: 'job schedule 실행조건';
        description : String(500);
        sort_order  : Integer;
        schedule_id : UUID              @title: 'job의 기본 스케쥴 컨트롤 대상 id';
        next_run_at : String(50)        @title: '활성화된 스케쥴의 다음 실행 예정 시각';
        use_yn      : Boolean;
        log_detail  : Association to one common_interface_log_view
                          on  log_detail.if_step    = $self.job_name
                          and log_detail.source     = $self.job_name
                          and log_detail.table_name = $self.job_name;
        before_step : Association to one interface_schedule;
        after_step  : Association to many interface_schedule
                          on after_step.job_name = $self.before_step.job_name;
}
