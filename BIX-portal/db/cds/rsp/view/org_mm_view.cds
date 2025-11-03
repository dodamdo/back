using rsp.org_mm as rsp_org_mm from '../org_mm';
using common.org_full_level_view as common_org_full_level_view from '../../common/view/org_full_level_view';

namespace rsp;

/**
 * 조직별 인력 계획 데이터
 * (작년 실적마감 + 올해 최신)
 */
view org_mm_view as
    select from (
        select
            ver,
            year,
            month,
            year_month,
            bun_tp,
            ccorg_cd,
            mm_m1_amt,
            mm_m2_amt,
            mm_m3_amt,
            mm_m4_amt,
            mm_m5_amt,
            mm_m6_amt,
            mm_m7_amt,
            mm_m8_amt,
            mm_m9_amt,
            mm_m10_amt,
            mm_m11_amt,
            mm_m12_amt,
            secured_mm_m1_amt,
            secured_mm_m2_amt,
            secured_mm_m3_amt,
            secured_mm_m4_amt,
            secured_mm_m5_amt,
            secured_mm_m6_amt,
            secured_mm_m7_amt,
            secured_mm_m8_amt,
            secured_mm_m9_amt,
            secured_mm_m10_amt,
            secured_mm_m11_amt,
            secured_mm_m12_amt,
            unsecured_mm_m1_amt,
            unsecured_mm_m2_amt,
            unsecured_mm_m3_amt,
            unsecured_mm_m4_amt,
            unsecured_mm_m5_amt,
            unsecured_mm_m6_amt,
            unsecured_mm_m7_amt,
            unsecured_mm_m8_amt,
            unsecured_mm_m9_amt,
            unsecured_mm_m10_amt,
            unsecured_mm_m11_amt,
            unsecured_mm_m12_amt,
            secured_mm_amt_sum,
            unsecured_mm_amt_sum,
            mm_amt_sum,
            org_detail.*
        from (
            select
                ver,
                year,
                month,
                year_month,
                bun_tp,
                ccorg_cd,
                org_detail : Association to one common_org_full_level_view
                                 on                  org_detail.org_ccorg_cd =  $self.ccorg_cd
                                 and (
                                     (
                                                     org_detail.org_ver      =  $self.ver
                                         and         org_detail.org_tag      =  'P'
                                     )
                                     or (
                                         (
                                                     org_detail.org_ver      =  $self.ver
                                             or (
                                                     org_detail.org_ver      <> $self.ver
                                                 and org_detail.org_year     <> substr(
                                                     $self.ver, 2, 4
                                                 )
                                             )
                                         )
                                         and         org_detail.org_tag      =  'C'
                                     )
                                 ),
                sum(mm_m1_amt)   as mm_m1_amt,
                sum(mm_m2_amt)   as mm_m2_amt,
                sum(mm_m3_amt)   as mm_m3_amt,
                sum(mm_m4_amt)   as mm_m4_amt,
                sum(mm_m5_amt)   as mm_m5_amt,
                sum(mm_m6_amt)   as mm_m6_amt,
                sum(mm_m7_amt)   as mm_m7_amt,
                sum(mm_m8_amt)   as mm_m8_amt,
                sum(mm_m9_amt)   as mm_m9_amt,
                sum(mm_m10_amt)  as mm_m10_amt,
                sum(mm_m11_amt)  as mm_m11_amt,
                sum(mm_m12_amt)  as mm_m12_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m1_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_m1_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m2_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_m2_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m3_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_m3_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m4_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_m4_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m5_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_m5_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m6_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_m6_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m7_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_m7_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m8_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_m8_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m9_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_m9_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m10_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_m10_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m11_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_m11_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m12_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_m12_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then 0
                        when conf_tp    = '1'
                             then mm_m1_amt
                    end)         as unsecured_mm_m1_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then 0
                        when conf_tp    = '1'
                             then mm_m2_amt
                    end)         as unsecured_mm_m2_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then 0
                        when conf_tp    = '1'
                             then mm_m3_amt
                    end)         as unsecured_mm_m3_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then 0
                        when conf_tp    = '1'
                             then mm_m4_amt
                    end)         as unsecured_mm_m4_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then 0
                        when conf_tp    = '1'
                             then mm_m5_amt
                    end)         as unsecured_mm_m5_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then 0
                        when conf_tp    = '1'
                             then mm_m6_amt
                    end)         as unsecured_mm_m6_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_m1_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as unsecured_mm_m7_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then 0
                        when conf_tp    = '1'
                             then mm_m8_amt
                    end)         as unsecured_mm_m8_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then 0
                        when conf_tp    = '1'
                             then mm_m9_amt
                    end)         as unsecured_mm_m9_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then 0
                        when conf_tp    = '1'
                             then mm_m10_amt
                    end)         as unsecured_mm_m10_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then 0
                        when conf_tp    = '1'
                             then mm_m11_amt
                    end)         as unsecured_mm_m11_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then 0
                        when conf_tp    = '1'
                             then mm_m12_amt
                    end)         as unsecured_mm_m12_amt,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then mm_year_amt
                        when conf_tp    = '1'
                             then 0
                    end)         as secured_mm_amt_sum,
                sum(case
                        when conf_tp    = '0'
                             or conf_tp = '2'
                             then 0
                        when conf_tp    = '1'
                             then mm_year_amt
                    end)         as unsecured_mm_amt_sum,
                sum(mm_year_amt) as mm_amt_sum
            from (
                select
                    ver,
                    year,
                    month,
                    year_month,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.convert_ccorg_cd
                        else ccorg_cd
                    end as ccorg_cd : String(10) @title: 'ERP Cost Center',
                    bun_tp,
                    conf_tp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_m1_amt
                        else mm_m1_amt
                    end as mm_m1_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_m2_amt
                        else mm_m2_amt
                    end as mm_m2_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_m3_amt
                        else mm_m3_amt
                    end as mm_m3_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_m4_amt
                        else mm_m4_amt
                    end as mm_m4_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_m5_amt
                        else mm_m5_amt
                    end as mm_m5_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_m6_amt
                        else mm_m6_amt
                    end as mm_m6_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_m7_amt
                        else mm_m7_amt
                    end as mm_m7_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_m8_amt
                        else mm_m8_amt
                    end as mm_m8_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_m9_amt
                        else mm_m9_amt
                    end as mm_m9_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_m10_amt
                        else mm_m10_amt
                    end as mm_m10_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_m11_amt
                        else mm_m11_amt
                    end as mm_m11_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_m12_amt
                        else mm_m12_amt
                    end as mm_m12_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      mm_year_amt
                        else mm_year_amt
                    end as mm_year_amt
                from rsp_org_mm
                where
                    ver_detail.tag in (
                        'C', 'Y', 'P'
                    )
            )
            group by
                ver,
                year,
                month,
                year_month,
                ccorg_cd,
                bun_tp,
                conf_tp
        ) as mm
    ) {
        key ver,
        key year,
        key month,
        key bun_tp,
        key ccorg_cd,
            year_month,
            mm_m1_amt,
            mm_m2_amt,
            mm_m3_amt,
            mm_m4_amt,
            mm_m5_amt,
            mm_m6_amt,
            mm_m7_amt,
            mm_m8_amt,
            mm_m9_amt,
            mm_m10_amt,
            mm_m11_amt,
            mm_m12_amt,
            secured_mm_m1_amt,
            secured_mm_m2_amt,
            secured_mm_m3_amt,
            secured_mm_m4_amt,
            secured_mm_m5_amt,
            secured_mm_m6_amt,
            secured_mm_m7_amt,
            secured_mm_m8_amt,
            secured_mm_m9_amt,
            secured_mm_m10_amt,
            secured_mm_m11_amt,
            secured_mm_m12_amt,
            unsecured_mm_m1_amt,
            unsecured_mm_m2_amt,
            unsecured_mm_m3_amt,
            unsecured_mm_m4_amt,
            unsecured_mm_m5_amt,
            unsecured_mm_m6_amt,
            unsecured_mm_m7_amt,
            unsecured_mm_m8_amt,
            unsecured_mm_m9_amt,
            unsecured_mm_m10_amt,
            unsecured_mm_m11_amt,
            unsecured_mm_m12_amt,
            secured_mm_amt_sum,
            unsecured_mm_amt_sum,
            mm_amt_sum,
            org_order,
            is_delivery,
            lv1_id,
            lv1_name,
            lv1_ccorg_cd,
            lv2_id,
            lv2_name,
            lv2_ccorg_cd,
            lv3_id,
            lv3_name,
            lv3_ccorg_cd,
            div_id,
            div_name,
            div_ccorg_cd,
            hdqt_id,
            hdqt_name,
            hdqt_ccorg_cd,
            team_id,
            team_name,
            team_ccorg_cd
    }
