using common.dt_task as common_dt_task from '../dt_task';

namespace common;

@cds.autoexpose: true
view dt_task_view as
    select
        *,
        ver_detail.year,
        ver_detail.tag
    from common_dt_task
    where
        ver_detail.tag in (
            'C', 'P'
        );
