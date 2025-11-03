using common.interface_master as common_interface_master from '../interface_master';

namespace common;

/**
 * 인터페이스 마스터 뷰
 */
@cds.autoexpose: true
view interface_item_view as
    select
        key if_step,
        key source,
        key table_name,
            procedure_name,
            is_yn,
            batch_title,
            batch_desc,
            description,
            sort_order,
            job_name,
            job_detail.period          as period              : String(10),
            api,
            api_parameter,
            api_month_type,
            ax_if_id,
            use_yn,
            trsf_detail.table_name     as trsf_table_name     : String(30),
            trsf_detail.description    as trsf_description    : String(500),
            trsf_detail.procedure_name as trsf_procedure_name : String(50),
            log_detail
    from common_interface_master
    where
        if_step in (
            'CODE', 'RCV'
        );
