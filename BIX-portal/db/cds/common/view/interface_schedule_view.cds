using common.interface_schedule as common_interface_schedule from '../interface_schedule';

namespace common;

/**
 * 인터페이스 마스터 뷰
 */
@cds.autoexpose: true
view interface_schedule_view as
    select
        key job_name,
            job_id,
            job_info,
            period,
            description,
            use_yn
    from common_interface_schedule;
