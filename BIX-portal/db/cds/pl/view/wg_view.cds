using pl.tc_wg_view as pl_tc_wg_view from './tc_wg_view';
using pl.if_wg as pl_if_wg from '../if_wg';

namespace pl;

view wg_view as
    select
        key case
                when wg.year is null
                     then tc.year
                else wg.year
            end as year                : String(4),
        key case
                when wg.month is null
                     then tc.month
                else wg.month
            end as month               : String(2),
        key case
                when wg.prj_no is null
                     then tc.prj_no
                else wg.prj_no
            end as prj_no              : String(20),
            case
                when wg.rodr_ccorg_cd is null
                     then tc.rodr_ccorg_cd
                else wg.rodr_ccorg_cd
            end as rodr_ccorg_cd       : String(8),
            case
                when wg.sale_ccorg_cd is null
                     then tc.sale_ccorg_cd
                else wg.sale_ccorg_cd
            end as sale_ccorg_cd       : String(8),
        key case
                when wg.prj_no is not null
                     and tc.prj_no is not null
                     then 'all'
                when wg.prj_no is not null
                     and tc.prj_no is null
                     then 'wg'
                when wg.prj_no is null
                     and tc.prj_no is not null
                     then 'tc'
            end as status              : String(4),
            ifnull(
                wg.sale_m1_amt, 0
            )   as sale_m1_amt         : Decimal(18, 2),
            ifnull(
                wg.sale_m2_amt, 0
            )   as sale_m2_amt         : Decimal(18, 2),
            ifnull(
                wg.sale_m3_amt, 0
            )   as sale_m3_amt         : Decimal(18, 2),
            ifnull(
                wg.sale_m4_amt, 0
            )   as sale_m4_amt         : Decimal(18, 2),
            ifnull(
                wg.sale_m5_amt, 0
            )   as sale_m5_amt         : Decimal(18, 2),
            ifnull(
                wg.sale_m6_amt, 0
            )   as sale_m6_amt         : Decimal(18, 2),
            ifnull(
                wg.sale_m7_amt, 0
            )   as sale_m7_amt         : Decimal(18, 2),
            ifnull(
                wg.sale_m8_amt, 0
            )   as sale_m8_amt         : Decimal(18, 2),
            ifnull(
                wg.sale_m9_amt, 0
            )   as sale_m9_amt         : Decimal(18, 2),
            ifnull(
                wg.sale_m10_amt, 0
            )   as sale_m10_amt        : Decimal(18, 2),
            ifnull(
                wg.sale_m11_amt, 0
            )   as sale_m11_amt        : Decimal(18, 2),
            ifnull(
                wg.sale_m12_amt, 0
            )   as sale_m12_amt        : Decimal(18, 2),
            ifnull(
                wg.prj_prfm_m1_amt, 0
            )   as prj_prfm_m1_amt     : Decimal(18, 2),
            ifnull(
                wg.prj_prfm_m2_amt, 0
            )   as prj_prfm_m2_amt     : Decimal(18, 2),
            ifnull(
                wg.prj_prfm_m3_amt, 0
            )   as prj_prfm_m3_amt     : Decimal(18, 2),
            ifnull(
                wg.prj_prfm_m4_amt, 0
            )   as prj_prfm_m4_amt     : Decimal(18, 2),
            ifnull(
                wg.prj_prfm_m5_amt, 0
            )   as prj_prfm_m5_amt     : Decimal(18, 2),
            ifnull(
                wg.prj_prfm_m6_amt, 0
            )   as prj_prfm_m6_amt     : Decimal(18, 2),
            ifnull(
                wg.prj_prfm_m7_amt, 0
            )   as prj_prfm_m7_amt     : Decimal(18, 2),
            ifnull(
                wg.prj_prfm_m8_amt, 0
            )   as prj_prfm_m8_amt     : Decimal(18, 2),
            ifnull(
                wg.prj_prfm_m9_amt, 0
            )   as prj_prfm_m9_amt     : Decimal(18, 2),
            ifnull(
                wg.prj_prfm_m10_amt, 0
            )   as prj_prfm_m10_amt    : Decimal(18, 2),
            ifnull(
                wg.prj_prfm_m11_amt, 0
            )   as prj_prfm_m11_amt    : Decimal(18, 2),
            ifnull(
                wg.prj_prfm_m12_amt, 0
            )   as prj_prfm_m12_amt    : Decimal(18, 2),
            ifnull(
                wg.margin_m1_amt, 0
            )   as margin_m1_amt       : Decimal(18, 2),
            ifnull(
                wg.margin_m2_amt, 0
            )   as margin_m2_amt       : Decimal(18, 2),
            ifnull(
                wg.margin_m3_amt, 0
            )   as margin_m3_amt       : Decimal(18, 2),
            ifnull(
                wg.margin_m4_amt, 0
            )   as margin_m4_amt       : Decimal(18, 2),
            ifnull(
                wg.margin_m5_amt, 0
            )   as margin_m5_amt       : Decimal(18, 2),
            ifnull(
                wg.margin_m6_amt, 0
            )   as margin_m6_amt       : Decimal(18, 2),
            ifnull(
                wg.margin_m7_amt, 0
            )   as margin_m7_amt       : Decimal(18, 2),
            ifnull(
                wg.margin_m8_amt, 0
            )   as margin_m8_amt       : Decimal(18, 2),
            ifnull(
                wg.margin_m9_amt, 0
            )   as margin_m9_amt       : Decimal(18, 2),
            ifnull(
                wg.margin_m10_amt, 0
            )   as margin_m10_amt      : Decimal(18, 2),
            ifnull(
                wg.margin_m11_amt, 0
            )   as margin_m11_amt      : Decimal(18, 2),
            ifnull(
                wg.margin_m12_amt, 0
            )   as margin_m12_amt      : Decimal(18, 2),
            ifnull(
                wg.sale_m1_amt, 0
            ) - ifnull(
                tc.prj_prfm_m1_amt, 0
            )   as tc_margin_m1_amt    : Decimal(18, 2),
            ifnull(
                wg.sale_m2_amt, 0
            ) - ifnull(
                tc.prj_prfm_m2_amt, 0
            )   as tc_margin_m2_amt    : Decimal(18, 2),
            ifnull(
                wg.sale_m3_amt, 0
            ) - ifnull(
                tc.prj_prfm_m3_amt, 0
            )   as tc_margin_m3_amt    : Decimal(18, 2),
            ifnull(
                wg.sale_m4_amt, 0
            ) - ifnull(
                tc.prj_prfm_m4_amt, 0
            )   as tc_margin_m4_amt    : Decimal(18, 2),
            ifnull(
                wg.sale_m5_amt, 0
            ) - ifnull(
                tc.prj_prfm_m5_amt, 0
            )   as tc_margin_m5_amt    : Decimal(18, 2),
            ifnull(
                wg.sale_m6_amt, 0
            ) - ifnull(
                tc.prj_prfm_m6_amt, 0
            )   as tc_margin_m6_amt    : Decimal(18, 2),
            ifnull(
                wg.sale_m7_amt, 0
            ) - ifnull(
                tc.prj_prfm_m7_amt, 0
            )   as tc_margin_m7_amt    : Decimal(18, 2),
            ifnull(
                wg.sale_m8_amt, 0
            ) - ifnull(
                tc.prj_prfm_m8_amt, 0
            )   as tc_margin_m8_amt    : Decimal(18, 2),
            ifnull(
                wg.sale_m9_amt, 0
            ) - ifnull(
                tc.prj_prfm_m9_amt, 0
            )   as tc_margin_m9_amt    : Decimal(18, 2),
            ifnull(
                wg.sale_m10_amt, 0
            ) - ifnull(
                tc.prj_prfm_m10_amt, 0
            )   as tc_margin_m10_amt   : Decimal(18, 2),
            ifnull(
                wg.sale_m11_amt, 0
            ) - ifnull(
                tc.prj_prfm_m11_amt, 0
            )   as tc_margin_m11_amt   : Decimal(18, 2),
            ifnull(
                wg.sale_m12_amt, 0
            ) - ifnull(
                tc.prj_prfm_m12_amt, 0
            )   as tc_margin_m12_amt   : Decimal(18, 2),
            ifnull(
                tc.prj_prfm_m1_amt, 0
            )   as tc_prj_prfm_m1_amt  : Decimal(18, 2),
            ifnull(
                tc.prj_prfm_m2_amt, 0
            )   as tc_prj_prfm_m2_amt  : Decimal(18, 2),
            ifnull(
                tc.prj_prfm_m3_amt, 0
            )   as tc_prj_prfm_m3_amt  : Decimal(18, 2),
            ifnull(
                tc.prj_prfm_m4_amt, 0
            )   as tc_prj_prfm_m4_amt  : Decimal(18, 2),
            ifnull(
                tc.prj_prfm_m5_amt, 0
            )   as tc_prj_prfm_m5_amt  : Decimal(18, 2),
            ifnull(
                tc.prj_prfm_m6_amt, 0
            )   as tc_prj_prfm_m6_amt  : Decimal(18, 2),
            ifnull(
                tc.prj_prfm_m7_amt, 0
            )   as tc_prj_prfm_m7_amt  : Decimal(18, 2),
            ifnull(
                tc.prj_prfm_m8_amt, 0
            )   as tc_prj_prfm_m8_amt  : Decimal(18, 2),
            ifnull(
                tc.prj_prfm_m9_amt, 0
            )   as tc_prj_prfm_m9_amt  : Decimal(18, 2),
            ifnull(
                tc.prj_prfm_m10_amt, 0
            )   as tc_prj_prfm_m10_amt : Decimal(18, 2),
            ifnull(
                tc.prj_prfm_m11_amt, 0
            )   as tc_prj_prfm_m11_amt : Decimal(18, 2),
            ifnull(
                tc.prj_prfm_m12_amt, 0
            )   as tc_prj_prfm_m12_amt : Decimal(18, 2)
    from pl_if_wg as wg
    full outer join pl_tc_wg_view as tc
        on  wg.year   = tc.year
        and wg.month  = tc.month
        and wg.prj_no = tc.prj_no;
