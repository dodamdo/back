using common.interface_schedule as common_interface_schedule from '../interface_schedule';
using common.interface_log as common_interface_log from '../interface_log';
using common.interface_manage_view as common_interface_manage_view from './interface_manage_view';
using common.interface_item_view as common_interface_item_view from './interface_item_view';
using common.version as common_version from '../version';
using common.version_sfdc as common_version_sfdc from '../version_sfdc';
using common.get_code_item_view as common_get_code_item_view from '../view/code_view';

namespace common;

/**
 * 인터페이스 마스터 뷰를 만들기 위한 임시 View
 */
view interface_list_view as
    select
        key schedule.job_name,
            schedule.job_id,
            schedule.job_info,
            schedule.schedule_id,
            schedule.period,
            schedule.due_date,
            schedule.pattern,
            schedule.description,
            schedule.next_run_at,
            schedule.sort_order,
            schedule.use_yn,
            schedule.before_step.job_name as before_step_job_name,
            ifnull(
                sub.job_info, code_item.name
            )                             as before_step_job_info : String(50),
            schedule.log_detail,
            batch_detail                                          : Association to many common_interface_item_view
                                                                        on batch_detail.job_name = $self.job_name
    from common_interface_schedule as schedule
    left join common_interface_schedule as sub
        on schedule.before_step.job_name = sub.job_name
    left join common_get_code_item_view (
        category:'batch_pre_type'
    ) as code_item
        on schedule.before_step.job_name = code_item.value;
// view interface_list_view as
//         select
//             *,
//             batch_detail : Association to many common_interface_manage_view
//                                on     batch_detail.job_name =  $self.job_name
//                                and (
//                                       batch_detail.ver      =  $self.ver
//                                    or batch_detail.ver      is null
//                                )
//         from (
//             select
//                 key schedule.job_name,
//                     schedule.job_id,
//                     schedule.job_info,
//                     schedule.schedule_id,
//                     schedule.period,
//                     schedule.due_date,
//                     schedule.pattern,
//                     schedule.description,
//                     schedule.before_step.job_name as before_step_job_name,
//                     ifnull(sub.job_info, code_item.name) as before_step_job_info: String(50),
//                     schedule.next_run_at : String(50),
//                     schedule.sort_order,
//                     schedule.use_yn,
//                     schedule.log_detail.ver,
//                 key schedule.log_detail.tag,
//                     schedule.log_detail.year,
//                     schedule.log_detail.month,
//                     schedule.log_detail.success_yn,
//                     schedule.log_detail.createdAt,
//                     schedule.log_detail.log
//             from common_interface_schedule as schedule
//             left join common_interface_schedule as sub
//                 on schedule.before_step.job_name = sub.job_name
//             left join common_get_code_item_view(category:'batch_pre_type') as code_item
//                 on  schedule.before_step.job_name = code_item.value
//             where
//                 (
//                         // log_detail.ver in (
//                         // select ver from common_version
//                         // where
//                         //         tag in (
//                         //             'C', 'P'
//                         //         )
//                         // )
//                         // and
//                         schedule.period         <> 'weekly'
//                 )
//                 or (
//                         schedule.log_detail.ver in (
//                         select ver_sfdc from common_version_sfdc
//                         where
//                             tag = 'C'
//                     )
//                     and schedule.period         =  'weekly'
//                 )


//         union

//             select
//                 key schedule.job_name,
//                     schedule.job_id,
//                     schedule.job_info,
//                     schedule.schedule_id,
//                     schedule.period,
//                     schedule.due_date,
//                     schedule.pattern,
//                     schedule.description,
//                     schedule.before_step.job_name as before_step_job_name,
//                     ifnull(sub.job_info, code_item.name) as before_step_job_info: String(50),
//                     schedule.next_run_at        : String(50),
//                     schedule.sort_order,
//                     schedule.use_yn,
//                     version.ver,
//                 key version.tag,
//                     version.year,
//                     version.month,
//                     null as success_yn : Boolean,
//                     null as createdAt  : Timestamp,
//                     null as log        : String(500)
//             from common_interface_schedule as schedule
//             inner join common_version as version
//                 on
//                    // version.tag in (
//                    //     'C', 'P'
//                    // )
//                    // and
//                    schedule.period <> 'weekly'
//             left join common_interface_log as log
//                 on  log.if_step    = schedule.job_name
//                 and log.source     = schedule.job_name
//                 and log.table_name = schedule.job_name
//                 and log.ver        = version.ver
//             left join common_interface_schedule as sub
//                 on schedule.before_step.job_name = sub.job_name
//             left join common_get_code_item_view(category:'batch_pre_type') as code_item
//                 on  schedule.before_step.job_name = code_item.value
//             where
//                 log.ver is null

//         union

//             select
//                 key schedule.job_name,
//                     schedule.job_id,
//                     schedule.job_info,
//                     schedule.schedule_id,
//                     schedule.period,
//                     schedule.due_date,
//                     schedule.pattern,
//                     schedule.description,
//                     schedule.before_step.job_name as before_step_job_name,
//                     ifnull(sub.job_info, code_item.name) as before_step_job_info: String(50),
//                     schedule.next_run_at                         : String(50),
//                     schedule.sort_order,
//                     schedule.use_yn,
//                     version_sfdc.ver_sfdc as ver        : String(20),
//                 key version_sfdc.tag,
//                     version_sfdc.year,
//                     version_sfdc.month,
//                     null                  as success_yn : Boolean,
//                     null                  as createdAt  : Timestamp,
//                     null                  as log        : String(500)
//             from common_interface_schedule as schedule
//             inner join common_version_sfdc as version_sfdc
//                 on  version_sfdc.tag in ('C')
//                 and schedule.period           =  'weekly'
//             left join common_interface_log as log
//                 on  log.if_step    = schedule.job_name
//                 and log.source     = schedule.job_name
//                 and log.table_name = schedule.job_name
//                 and log.ver        = version_sfdc.ver_sfdc
//             left join common_interface_schedule as sub
//                 on schedule.before_step.job_name = sub.job_name
//             left join common_get_code_item_view(category:'batch_pre_type') as code_item
//                 on  schedule.before_step.job_name = code_item.value
//             where
//                 log.ver is null
//         );
