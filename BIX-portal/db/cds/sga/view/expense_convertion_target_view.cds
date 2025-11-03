using sga.expense_view as sga_expense_view from './expense_view';

namespace sga;

view expense_convertion_target_view as
    select from sga_expense_view
    where
            org_ccorg_cd is null
        and ccorg_cd     <> '999990';
