using pl.wideview as pl_wideview from '../wideview';
using pl.if_os as pl_if_os from '../if_os';
using common.org_full_level_view as common_org_full_level_view from '../../common/view/org_full_level_view';

namespace pl;

view os_upload_view as
    select
        key pl.ver,
        key os.year,
        key os.month,
        key os.prj_no,
            cstco_cd,
            case
                when pl.prj_detail.if_source = 'BIX_OS'
                     then true
                else false
            end as new_yn           : Boolean,
            pl.prj_detail.if_source,
            os.rodr_ccorg_cd,
            case
                when os.sale_ccorg_cd is not null
                     then os.sale_ccorg_cd
                else pl.prj_detail.sale_ccorg_cd
            end as sale_ccorg_cd    : String(8),
            case
                when os.sale_ccorg_cd is not null
                     then true
                else false
            end as sale_ccorg_cd_yn : Boolean,
            case
                when to_integer(os.month) >= 1
                     then pl.sale_m1_amt
                else os.sale_m1_amt
            end as sale_m1_amt      : Decimal(18, 2),
            case
                when to_integer(os.month) >= 2
                     then pl.sale_m2_amt
                else os.sale_m2_amt
            end as sale_m2_amt      : Decimal(18, 2),
            case
                when to_integer(os.month) >= 3
                     then pl.sale_m3_amt
                else os.sale_m3_amt
            end as sale_m3_amt      : Decimal(18, 2),
            case
                when to_integer(os.month) >= 4
                     then pl.sale_m4_amt
                else os.sale_m4_amt
            end as sale_m4_amt      : Decimal(18, 2),
            case
                when to_integer(os.month) >= 5
                     then pl.sale_m5_amt
                else os.sale_m5_amt
            end as sale_m5_amt      : Decimal(18, 2),
            case
                when to_integer(os.month) >= 6
                     then pl.sale_m6_amt
                else os.sale_m6_amt
            end as sale_m6_amt      : Decimal(18, 2),
            case
                when to_integer(os.month) >= 7
                     then pl.sale_m7_amt
                else os.sale_m7_amt
            end as sale_m7_amt      : Decimal(18, 2),
            case
                when to_integer(os.month) >= 8
                     then pl.sale_m8_amt
                else os.sale_m8_amt
            end as sale_m8_amt      : Decimal(18, 2),
            case
                when to_integer(os.month) >= 9
                     then pl.sale_m9_amt
                else os.sale_m9_amt
            end as sale_m9_amt      : Decimal(18, 2),
            case
                when to_integer(os.month) >= 10
                     then pl.sale_m10_amt
                else os.sale_m10_amt
            end as sale_m10_amt     : Decimal(18, 2),
            case
                when to_integer(os.month) >= 11
                     then pl.sale_m11_amt
                else os.sale_m11_amt
            end as sale_m11_amt     : Decimal(18, 2),
            case
                when to_integer(os.month) >= 12
                     then pl.sale_m12_amt
                else os.sale_m12_amt
            end as sale_m12_amt     : Decimal(18, 2),
            pl.prj_prfm_m1_amt,
            pl.prj_prfm_m2_amt,
            pl.prj_prfm_m3_amt,
            pl.prj_prfm_m4_amt,
            pl.prj_prfm_m5_amt,
            pl.prj_prfm_m6_amt,
            pl.prj_prfm_m7_amt,
            pl.prj_prfm_m8_amt,
            pl.prj_prfm_m9_amt,
            pl.prj_prfm_m10_amt,
            pl.prj_prfm_m11_amt,
            pl.prj_prfm_m12_amt,
            case
                when to_integer(os.month) >= 1
                     then pl.margin_m1_amt
                else os.margin_m1_amt
            end as margin_m1_amt    : Decimal(18, 2),
            case
                when to_integer(os.month) >= 2
                     then pl.margin_m2_amt
                else os.margin_m2_amt
            end as margin_m2_amt    : Decimal(18, 2),
            case
                when to_integer(os.month) >= 3
                     then pl.margin_m3_amt
                else os.margin_m3_amt
            end as margin_m3_amt    : Decimal(18, 2),
            case
                when to_integer(os.month) >= 4
                     then pl.margin_m4_amt
                else os.margin_m4_amt
            end as margin_m4_amt    : Decimal(18, 2),
            case
                when to_integer(os.month) >= 5
                     then pl.margin_m5_amt
                else os.margin_m5_amt
            end as margin_m5_amt    : Decimal(18, 2),
            case
                when to_integer(os.month) >= 6
                     then pl.margin_m6_amt
                else os.margin_m6_amt
            end as margin_m6_amt    : Decimal(18, 2),
            case
                when to_integer(os.month) >= 7
                     then pl.margin_m7_amt
                else os.margin_m7_amt
            end as margin_m7_amt    : Decimal(18, 2),
            case
                when to_integer(os.month) >= 8
                     then pl.margin_m8_amt
                else os.margin_m8_amt
            end as margin_m8_amt    : Decimal(18, 2),
            case
                when to_integer(os.month) >= 9
                     then pl.margin_m9_amt
                else os.margin_m9_amt
            end as margin_m9_amt    : Decimal(18, 2),
            case
                when to_integer(os.month) >= 10
                     then pl.margin_m10_amt
                else os.margin_m10_amt
            end as margin_m10_amt   : Decimal(18, 2),
            case
                when to_integer(os.month) >= 11
                     then pl.margin_m11_amt
                else os.margin_m11_amt
            end as margin_m11_amt   : Decimal(18, 2),
            case
                when to_integer(os.month) >= 12
                     then pl.margin_m12_amt
                else os.margin_m12_amt
            end as margin_m12_amt   : Decimal(18, 2)
    from pl_if_os as os
    inner join pl_wideview as pl
        on  os.year   = pl.year
        and os.month  = pl.month
        and os.prj_no = pl.prj_no;
