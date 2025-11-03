using common.interface_master_view as common_interface_master_view from '../view/interface_master_view';
using common.version as common_version from '../version';
using common.version_sfdc as common_version_sfdc from '../version_sfdc';
// using common.interface_check as common_interface_check from '../interface_check';

namespace common;

/**
 * 인터페이스 관리 뷰
 */
view interface_manage_view as
    select
        key if_step,
        key source,
        key table_name,
            procedure_name,
            batch_title,
            batch_desc,
            namespace,
            job_name,
            job_detail.job_id,
            job_detail.job_info,
            job_detail.period,
            job_detail.description,
            job_detail.due_date,
            use_yn,
            ver,
            case
                when (
                        select success_yn from common_interface_master_view as sub
                        where
                            (
                                sub.source             = table_name
                                or (
                                    sub.if_step        = if_step
                                    and sub.source     = source
                                    and sub.table_name = table_name
                                )
                            )
                            and success_yn             = false
                        limit 1
                    ) is null
            then false
            else true
            end as success_yn : Boolean,
            detail            : Association to many common_interface_master_view
                                    on      detail.source     = $self.table_name
                                    or (
                                            detail.if_step    = $self.if_step
                                        and detail.source     = $self.source
                                        and detail.table_name = $self.table_name
                                    )
    from common_interface_master_view
    where
                if_step           =  'RCV'
        and     ver               is null
        or (
                ver               in (
                select ver from common_version
                where
                    tag in (
                        'C', 'P'
                    )
            )
            and job_detail.period =  'monthly'
        )
        or (
                ver               in (
                select ver_sfdc from common_version_sfdc
                where
                    tag = 'C'
            )
            and job_detail.period =  'weekly'
        );
