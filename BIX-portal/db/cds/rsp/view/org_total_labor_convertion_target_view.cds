using rsp.org_total_labor_view as rsp_org_total_labor_view from './org_total_labor_view';

namespace rsp;

view org_total_labor_convertion_target_view as
    select from rsp_org_total_labor_view
    where
            org_ccorg_cd is null
        and ccorg_cd     <> '999990';
