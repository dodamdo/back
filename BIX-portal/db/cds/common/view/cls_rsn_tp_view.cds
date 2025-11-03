using common.code_item as common_code_item from '../code';

namespace common;

view cls_rsn_tp_view as
    select
        key sort_order,
        value as cls_rsn_tp_cd : String(30) @title: '사업기회 종료 구분코드',
        name  as cls_rsn_tp_nm : String(30) @title: '사업기회 종료 구분명'
    from common_code_item
    where
        header.category = 'close_reason';