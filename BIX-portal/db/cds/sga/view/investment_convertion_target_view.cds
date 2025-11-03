using sga.investment_view as sga_investment_view from './investment_view';

namespace sga;

view investment_convertion_target_view as
    select from sga_investment_view
    where
            org_ccorg_cd is null
        and ccorg_cd     <> '999990';
