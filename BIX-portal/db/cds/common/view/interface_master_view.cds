using common.interface_master as common_interface_master from '../interface_master';
using common.interface_schedule as common_interface_schedule from '../interface_schedule';

namespace common;

/**
 * 인터페이스 마스터 뷰
 */
@cds.autoexpose: true
view interface_master_view as
    select
        key if_step,
        key source,
        key table_name,
            procedure_name,
            ax_if_id,
            batch_title,
            batch_desc,
            if_name,
            description,
            execute_order,
            namespace,
            period,
            job_name,
            job_detail                                : Association to one common_interface_schedule
                                                            on job_detail.job_name = $self.job_name,
            api,
            api_parameter,
            api_month_type,
            is_yn,
            direct_yn,
            conversion_logic,
            use_yn,
            represent_yn,
            dev_complete_yn,
            log_detail.ver,
            log_detail.success_yn,
            log_detail.row_count,
            log_detail.createdAt as execute_timestamp : Timestamp,
            log_detail.err_cd,
            log_detail.log
    from common_interface_master;
