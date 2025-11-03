using pl.tc_view as pl_tc_view from './tc_view';

namespace pl;

view tc_wg_view as
    select
        key 'WO-' || ifnull(
                rodr_hdqt_ccorg_cd, hdqt_ccorg_cd
            ) || '-' || hdqt_ccorg_cd as prj_no           : String(30),
        key year,
        key month,
            ifnull(
                rodr_hdqt_ccorg_cd, hdqt_ccorg_cd
            )                         as rodr_ccorg_cd    : String(8),
            hdqt_ccorg_cd             as sale_ccorg_cd    : String(8),
            // sum(sale_m1_amt)                     as sale_m1_amt      : Decimal(18, 2) @title: '1월 매출금액',
            // sum(sale_m2_amt)                     as sale_m2_amt      : Decimal(18, 2) @title: '2월 매출금액',
            // sum(sale_m3_amt)                     as sale_m3_amt      : Decimal(18, 2) @title: '3월 매출금액',
            // sum(sale_m4_amt)                     as sale_m4_amt      : Decimal(18, 2) @title: '4월 매출금액',
            // sum(sale_m5_amt)                     as sale_m5_amt      : Decimal(18, 2) @title: '5월 매출금액',
            // sum(sale_m6_amt)                     as sale_m6_amt      : Decimal(18, 2) @title: '6월 매출금액',
            // sum(sale_m7_amt)                     as sale_m7_amt      : Decimal(18, 2) @title: '7월 매출금액',
            // sum(sale_m8_amt)                     as sale_m8_amt      : Decimal(18, 2) @title: '8월 매출금액',
            // sum(sale_m9_amt)                     as sale_m9_amt      : Decimal(18, 2) @title: '9월 매출금액',
            // sum(sale_m10_amt)                    as sale_m10_amt     : Decimal(18, 2) @title: '10월 매출금액',
            // sum(sale_m11_amt)                    as sale_m11_amt     : Decimal(18, 2) @title: '11월 매출금액',
            // sum(sale_m12_amt)                    as sale_m12_amt     : Decimal(18, 2) @title: '12월 매출금액',
            sum(prj_prfm_m1_amt)      as prj_prfm_m1_amt  : Decimal(18, 2) @title: '1월 수행금액',
            sum(prj_prfm_m2_amt)      as prj_prfm_m2_amt  : Decimal(18, 2) @title: '2월 수행금액',
            sum(prj_prfm_m3_amt)      as prj_prfm_m3_amt  : Decimal(18, 2) @title: '3월 수행금액',
            sum(prj_prfm_m4_amt)      as prj_prfm_m4_amt  : Decimal(18, 2) @title: '4월 수행금액',
            sum(prj_prfm_m5_amt)      as prj_prfm_m5_amt  : Decimal(18, 2) @title: '5월 수행금액',
            sum(prj_prfm_m6_amt)      as prj_prfm_m6_amt  : Decimal(18, 2) @title: '6월 수행금액',
            sum(prj_prfm_m7_amt)      as prj_prfm_m7_amt  : Decimal(18, 2) @title: '7월 수행금액',
            sum(prj_prfm_m8_amt)      as prj_prfm_m8_amt  : Decimal(18, 2) @title: '8월 수행금액',
            sum(prj_prfm_m9_amt)      as prj_prfm_m9_amt  : Decimal(18, 2) @title: '9월 수행금액',
            sum(prj_prfm_m10_amt)     as prj_prfm_m10_amt : Decimal(18, 2) @title: '10월 수행금액',
            sum(prj_prfm_m11_amt)     as prj_prfm_m11_amt : Decimal(18, 2) @title: '11월 수행금액',
            sum(prj_prfm_m12_amt)     as prj_prfm_m12_amt : Decimal(18, 2) @title: '12월 수행금액',
            sum(margin_m1_amt)        as margin_m1_amt    : Decimal(18, 2) @title: '1월 마진금액',
            sum(margin_m2_amt)        as margin_m2_amt    : Decimal(18, 2) @title: '2월 마진금액',
            sum(margin_m3_amt)        as margin_m3_amt    : Decimal(18, 2) @title: '3월 마진금액',
            sum(margin_m4_amt)        as margin_m4_amt    : Decimal(18, 2) @title: '4월 마진금액',
            sum(margin_m5_amt)        as margin_m5_amt    : Decimal(18, 2) @title: '5월 마진금액',
            sum(margin_m6_amt)        as margin_m6_amt    : Decimal(18, 2) @title: '6월 마진금액',
            sum(margin_m7_amt)        as margin_m7_amt    : Decimal(18, 2) @title: '7월 마진금액',
            sum(margin_m8_amt)        as margin_m8_amt    : Decimal(18, 2) @title: '8월 마진금액',
            sum(margin_m9_amt)        as margin_m9_amt    : Decimal(18, 2) @title: '9월 마진금액',
            sum(margin_m10_amt)       as margin_m10_amt   : Decimal(18, 2) @title: '10월 마진금액',
            sum(margin_m11_amt)       as margin_m11_amt   : Decimal(18, 2) @title: '11월 마진금액',
            sum(margin_m12_amt)       as margin_m12_amt   : Decimal(18, 2) @title: '12월 마진금액'
    from pl_tc_view
    group by
        year,
        month,
        rodr_hdqt_ccorg_cd,
        hdqt_ccorg_cd;
