using sc.labor as sc_labor from '../labor';
using sc.expense as sc_expense from '../expense';

namespace sc;

view wideview_view as
    select
        ifnull(
            labor.ver, exp.ver
        ) as ver,
        ifnull(
            labor.year, exp.year
        ) as year,
        ifnull(
            labor.month, exp.month
        ) as month,
        ifnull(
            labor.ccorg_cd, exp.ccorg_cd
        ) as ccorg_cd,
        ifnull(
            labor_m1_amt, 0
        ) as labor_m1_amt,
        ifnull(
            labor_m2_amt, 0
        ) as labor_m2_amt,
        ifnull(
            labor_m3_amt, 0
        ) as labor_m3_amt,
        ifnull(
            labor_m4_amt, 0
        ) as labor_m4_amt,
        ifnull(
            labor_m5_amt, 0
        ) as labor_m5_amt,
        ifnull(
            labor_m6_amt, 0
        ) as labor_m6_amt,
        ifnull(
            labor_m7_amt, 0
        ) as labor_m7_amt,
        ifnull(
            labor_m8_amt, 0
        ) as labor_m8_amt,
        ifnull(
            labor_m9_amt, 0
        ) as labor_m9_amt,
        ifnull(
            labor_m10_amt, 0
        ) as labor_m10_amt,
        ifnull(
            labor_m11_amt, 0
        ) as labor_m11_amt,
        ifnull(
            labor_m12_amt, 0
        ) as labor_m12_amt,
        ifnull(
            exp_m1_amt, 0
        ) as exp_m1_amt,
        ifnull(
            exp_m2_amt, 0
        ) as exp_m2_amt,
        ifnull(
            exp_m3_amt, 0
        ) as exp_m3_amt,
        ifnull(
            exp_m4_amt, 0
        ) as exp_m4_amt,
        ifnull(
            exp_m5_amt, 0
        ) as exp_m5_amt,
        ifnull(
            exp_m6_amt, 0
        ) as exp_m6_amt,
        ifnull(
            exp_m7_amt, 0
        ) as exp_m7_amt,
        ifnull(
            exp_m8_amt, 0
        ) as exp_m8_amt,
        ifnull(
            exp_m9_amt, 0
        ) as exp_m9_amt,
        ifnull(
            exp_m10_amt, 0
        ) as exp_m10_amt,
        ifnull(
            exp_m11_amt, 0
        ) as exp_m11_amt,
        ifnull(
            exp_m12_amt, 0
        ) as exp_m12_amt
    from (
        select
            ver,
            year,
            month,
            ccorg_cd,
            sum(labor_m1_amt)  as labor_m1_amt,
            sum(labor_m2_amt)  as labor_m2_amt,
            sum(labor_m3_amt)  as labor_m3_amt,
            sum(labor_m4_amt)  as labor_m4_amt,
            sum(labor_m5_amt)  as labor_m5_amt,
            sum(labor_m6_amt)  as labor_m6_amt,
            sum(labor_m7_amt)  as labor_m7_amt,
            sum(labor_m8_amt)  as labor_m8_amt,
            sum(labor_m9_amt)  as labor_m9_amt,
            sum(labor_m10_amt) as labor_m10_amt,
            sum(labor_m11_amt) as labor_m11_amt,
            sum(labor_m12_amt) as labor_m12_amt
        from sc_labor
        where
            ver_detail.tag in (
                'C', 'Y', 'P'
            )
        group by
            ver,
            year,
            month,
            ccorg_cd
    ) as labor
    full outer join (
        select
            ver,
            year,
            month,
            ccorg_cd,
            sum(exp_m1_amt)  as exp_m1_amt,
            sum(exp_m2_amt)  as exp_m2_amt,
            sum(exp_m3_amt)  as exp_m3_amt,
            sum(exp_m4_amt)  as exp_m4_amt,
            sum(exp_m5_amt)  as exp_m5_amt,
            sum(exp_m6_amt)  as exp_m6_amt,
            sum(exp_m7_amt)  as exp_m7_amt,
            sum(exp_m8_amt)  as exp_m8_amt,
            sum(exp_m9_amt)  as exp_m9_amt,
            sum(exp_m10_amt) as exp_m10_amt,
            sum(exp_m11_amt) as exp_m11_amt,
            sum(exp_m12_amt) as exp_m12_amt
        from sc_expense
        where
            ver_detail.tag in (
                'C', 'Y', 'P'
            )
        group by
            ver,
            year,
            month,
            ccorg_cd
    ) as exp
        on  labor.ver      = exp.ver
        and labor.year     = exp.year
        and labor.month    = exp.month
        and labor.ccorg_cd = exp.ccorg_cd;
// select from sc_wideview
// where
//                      ver_detail.tag in (
//     'C', 'Y'
// );
