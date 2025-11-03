using pl.wideview_view as pl_wideview_view from '../../pl/view/wideview_view';
using sga.wideview_view as sga_wideview_view from '../../sga/view/wideview_view';
// using pl.wideview_view as pl_wideview_view from '../../pl/view/wideview_view';

namespace result;

view pl_total_view as
        select from (
            select
                ver,
                year,
                month,
                sale_ccorg_cd as ccorg_cd    : String(8),
                'sale_amount' as type        : String(10),
                null          as is_total_cc : Boolean,
                sale_m1_amt   as m1_amt      : Decimal(18, 2),
                sale_m2_amt   as m2_amt      : Decimal(18, 2),
                sale_m3_amt   as m3_amt      : Decimal(18, 2),
                sale_m4_amt   as m4_amt      : Decimal(18, 2),
                sale_m5_amt   as m5_amt      : Decimal(18, 2),
                sale_m6_amt   as m6_amt      : Decimal(18, 2),
                sale_m7_amt   as m7_amt      : Decimal(18, 2),
                sale_m8_amt   as m8_amt      : Decimal(18, 2),
                sale_m9_amt   as m9_amt      : Decimal(18, 2),
                sale_m10_amt  as m10_amt     : Decimal(18, 2),
                sale_m11_amt  as m11_amt     : Decimal(18, 2),
                sale_m12_amt  as m12_amt     : Decimal(18, 2),
                // sale_actual_year_amt as actual_year_amt           : Decimal(18, 2),
                sale_year_amt as year_amt    : Decimal(18, 2)
            from pl_wideview_view
        union
            select
                ver,
                year,
                month,
                sale_ccorg_cd   as ccorg_cd    : String(8),
                'margin_amount' as type        : String(10),
                null            as is_total_cc : Boolean,
                margin_m1_amt   as m1_amt      : Decimal(18, 2),
                margin_m2_amt   as m2_amt      : Decimal(18, 2),
                margin_m3_amt   as m3_amt      : Decimal(18, 2),
                margin_m4_amt   as m4_amt      : Decimal(18, 2),
                margin_m5_amt   as m5_amt      : Decimal(18, 2),
                margin_m6_amt   as m6_amt      : Decimal(18, 2),
                margin_m7_amt   as m7_amt      : Decimal(18, 2),
                margin_m8_amt   as m8_amt      : Decimal(18, 2),
                margin_m9_amt   as m9_amt      : Decimal(18, 2),
                margin_m10_amt  as m10_amt     : Decimal(18, 2),
                margin_m11_amt  as m11_amt     : Decimal(18, 2),
                margin_m12_amt  as m12_amt     : Decimal(18, 2),
                // margin_actual_year_amt as actual_year_amt : Decimal(18, 2),
                margin_year_amt as year_amt    : Decimal(18, 2)
            from pl_wideview_view
        union
            select
                ver,
                year,
                month,
                ccorg_cd,
                'sga'                                       as type     : String(10),
                is_total_cc                                             : Boolean,
                labor_m1_amt + iv_m1_amt + exp_m1_amt       as m1_amt   : Decimal(18, 2),
                labor_m2_amt + iv_m2_amt + exp_m2_amt       as m2_amt   : Decimal(18, 2),
                labor_m3_amt + iv_m3_amt + exp_m3_amt       as m3_amt   : Decimal(18, 2),
                labor_m4_amt + iv_m4_amt + exp_m4_amt       as m4_amt   : Decimal(18, 2),
                labor_m5_amt + iv_m5_amt + exp_m5_amt       as m5_amt   : Decimal(18, 2),
                labor_m6_amt + iv_m6_amt + exp_m6_amt       as m6_amt   : Decimal(18, 2),
                labor_m7_amt + iv_m7_amt + exp_m7_amt       as m7_amt   : Decimal(18, 2),
                labor_m8_amt + iv_m8_amt + exp_m8_amt       as m8_amt   : Decimal(18, 2),
                labor_m9_amt + iv_m9_amt + exp_m9_amt       as m9_amt   : Decimal(18, 2),
                labor_m10_amt + iv_m10_amt + exp_m10_amt    as m10_amt  : Decimal(18, 2),
                labor_m11_amt + iv_m11_amt + exp_m11_amt    as m11_amt  : Decimal(18, 2),
                labor_m12_amt + iv_m12_amt + exp_m12_amt    as m12_amt  : Decimal(18, 2),
                labor_year_amt + iv_year_amt + exp_year_amt as year_amt : Decimal(18, 2)
            from sga_wideview_view
        );
