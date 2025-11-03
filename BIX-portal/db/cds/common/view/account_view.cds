using common.account as common_account from '../account';

namespace common;

@cds.autoexpose: true
view account_view as
    select
        *,
        ver_detail.year,
        ver_detail.tag
    from common_account
    where
            delete_yn      =  false
        and ver_detail.tag in (
            'C', 'P'
        );

// select from (
//     select
//         account.*
//     from common_account as account
//     join common_version as version
//         on version.ver = account.ver
//         and version.tag = 'C'
//     where account.delete_yn = false
// ){
//     key ver,
//     key biz_tp_account_cd,
//     biz_tp_account_nm,
//     sort_order
// }
