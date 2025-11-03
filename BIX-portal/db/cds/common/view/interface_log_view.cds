using common.interface_log as common_interface_log from '../interface_log'; 

namespace common;

/**
 * 인터페이스 로그 뷰
 */
view interface_log_view as
    select from (
        select
            ver,
            ver_detail.tag,
            ver_detail.year,
            ver_detail.month,
            if_step,
            source,
            table_name,
            procedure_name,
            err_cd,
            log,
            case
                when max(case
                             when success_yn = true
                                  then 0
                             else 1
                         end)                = 1
                     then false
                else true
            end            as success_yn : Boolean,
            max(CREATEDAT) as createdAt  : Timestamp,
            sum(row_count) as row_count  : Integer
        from common_interface_log
        where
                current_yn     =  true
            and ver_detail.tag in (
                'C', 'P'
            )
        group by
            ver,
            ver_detail.tag,
            ver_detail.year,
            ver_detail.month,
            if_step,
            source,
            table_name,
            procedure_name,
            err_cd,
            log
    ) {
        key ver,
        key if_step,
        key source,
        key table_name,
        key success_yn,
        key createdAt,
            tag,
            year,
            month,
            err_cd,
            log,
            procedure_name,
            row_count : Integer
    };
