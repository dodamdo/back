using rsp.org_total_labor as rsp_org_total_labor from '../org_total_labor';
using common.org_full_level_view as common_org_full_level_view from '../../common/view/org_full_level_view';

namespace rsp;

/**
 * 조직별 총 인건비 데이터
 * (작년 실적마감 + 올해 최신)
 */
view org_total_labor_view as
    select from (
        select
            ver,
            year,
            month,
            ccorg_cd,
            total_year_amt,
            total_year_emp,
            avg_year_amt,
            est_total_year_amt,
            est_avg_year_amt,
            est_total_year_emp,
            total_m1_amt,
            total_m2_amt,
            total_m3_amt,
            total_m4_amt,
            total_m5_amt,
            total_m6_amt,
            total_m7_amt,
            total_m8_amt,
            total_m9_amt,
            total_m10_amt,
            total_m11_amt,
            total_m12_amt,
            rohc_labor_m1_amt,
            rohc_labor_m2_amt,
            rohc_labor_m3_amt,
            rohc_labor_m4_amt,
            rohc_labor_m5_amt,
            rohc_labor_m6_amt,
            rohc_labor_m7_amt,
            rohc_labor_m8_amt,
            rohc_labor_m9_amt,
            rohc_labor_m10_amt,
            rohc_labor_m11_amt,
            rohc_labor_m12_amt,
            total_m1_emp,
            total_m2_emp,
            total_m3_emp,
            total_m4_emp,
            total_m5_emp,
            total_m6_emp,
            total_m7_emp,
            total_m8_emp,
            total_m9_emp,
            total_m10_emp,
            total_m11_emp,
            total_m12_emp,
            avg_m1_amt,
            avg_m2_amt,
            avg_m3_amt,
            avg_m4_amt,
            avg_m5_amt,
            avg_m6_amt,
            avg_m7_amt,
            avg_m8_amt,
            avg_m9_amt,
            avg_m10_amt,
            avg_m11_amt,
            avg_m12_amt,
            org_detail.*
        from (
            select
                ver,
                year,
                month,
                ccorg_cd,
                org_detail                                    : Association to one common_org_full_level_view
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
                sum(total_year_amt)     as total_year_amt     : Decimal(18, 2),
                sum(total_year_emp)     as total_year_emp     : Decimal(18, 2),
                sum(avg_year_amt)       as avg_year_amt       : Decimal(18, 2),
                sum(est_total_year_amt) as est_total_year_amt : Decimal(18, 2),
                sum(est_avg_year_amt)   as est_avg_year_amt   : Decimal(18, 2),
                sum(est_total_year_emp) as est_total_year_emp : Decimal(18, 2),
                sum(total_m1_amt)       as total_m1_amt       : Decimal(18, 2),
                sum(total_m2_amt)       as total_m2_amt       : Decimal(18, 2),
                sum(total_m3_amt)       as total_m3_amt       : Decimal(18, 2),
                sum(total_m4_amt)       as total_m4_amt       : Decimal(18, 2),
                sum(total_m5_amt)       as total_m5_amt       : Decimal(18, 2),
                sum(total_m6_amt)       as total_m6_amt       : Decimal(18, 2),
                sum(total_m7_amt)       as total_m7_amt       : Decimal(18, 2),
                sum(total_m8_amt)       as total_m8_amt       : Decimal(18, 2),
                sum(total_m9_amt)       as total_m9_amt       : Decimal(18, 2),
                sum(total_m10_amt)      as total_m10_amt      : Decimal(18, 2),
                sum(total_m11_amt)      as total_m11_amt      : Decimal(18, 2),
                sum(total_m12_amt)      as total_m12_amt      : Decimal(18, 2),
                sum(rohc_labor_m1_amt)  as rohc_labor_m1_amt  : Decimal(18, 2),
                sum(rohc_labor_m2_amt)  as rohc_labor_m2_amt  : Decimal(18, 2),
                sum(rohc_labor_m3_amt)  as rohc_labor_m3_amt  : Decimal(18, 2),
                sum(rohc_labor_m4_amt)  as rohc_labor_m4_amt  : Decimal(18, 2),
                sum(rohc_labor_m5_amt)  as rohc_labor_m5_amt  : Decimal(18, 2),
                sum(rohc_labor_m6_amt)  as rohc_labor_m6_amt  : Decimal(18, 2),
                sum(rohc_labor_m7_amt)  as rohc_labor_m7_amt  : Decimal(18, 2),
                sum(rohc_labor_m8_amt)  as rohc_labor_m8_amt  : Decimal(18, 2),
                sum(rohc_labor_m9_amt)  as rohc_labor_m9_amt  : Decimal(18, 2),
                sum(rohc_labor_m10_amt) as rohc_labor_m10_amt : Decimal(18, 2),
                sum(rohc_labor_m11_amt) as rohc_labor_m11_amt : Decimal(18, 2),
                sum(rohc_labor_m12_amt) as rohc_labor_m12_amt : Decimal(18, 2),
                sum(total_m1_emp)       as total_m1_emp       : Integer,
                sum(total_m2_emp)       as total_m2_emp       : Integer,
                sum(total_m3_emp)       as total_m3_emp       : Integer,
                sum(total_m4_emp)       as total_m4_emp       : Integer,
                sum(total_m5_emp)       as total_m5_emp       : Integer,
                sum(total_m6_emp)       as total_m6_emp       : Integer,
                sum(total_m7_emp)       as total_m7_emp       : Integer,
                sum(total_m8_emp)       as total_m8_emp       : Integer,
                sum(total_m9_emp)       as total_m9_emp       : Integer,
                sum(total_m10_emp)      as total_m10_emp      : Integer,
                sum(total_m11_emp)      as total_m11_emp      : Integer,
                sum(total_m12_emp)      as total_m12_emp      : Integer,
                sum(avg_m1_amt)         as avg_m1_amt         : Decimal(18, 2),
                sum(avg_m2_amt)         as avg_m2_amt         : Decimal(18, 2),
                sum(avg_m3_amt)         as avg_m3_amt         : Decimal(18, 2),
                sum(avg_m4_amt)         as avg_m4_amt         : Decimal(18, 2),
                sum(avg_m5_amt)         as avg_m5_amt         : Decimal(18, 2),
                sum(avg_m6_amt)         as avg_m6_amt         : Decimal(18, 2),
                sum(avg_m7_amt)         as avg_m7_amt         : Decimal(18, 2),
                sum(avg_m8_amt)         as avg_m8_amt         : Decimal(18, 2),
                sum(avg_m9_amt)         as avg_m9_amt         : Decimal(18, 2),
                sum(avg_m10_amt)        as avg_m10_amt        : Decimal(18, 2),
                sum(avg_m11_amt)        as avg_m11_amt        : Decimal(18, 2),
                sum(avg_m12_amt)        as avg_m12_amt        : Decimal(18, 2)
            from (
                select
                    ver,
                    year,
                    month,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.convert_ccorg_cd
                        else ccorg_cd
                    end as ccorg_cd : String(10) @title: 'ERP Cost Center',
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_year_amt
                        else total_year_amt
                    end as total_year_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_year_emp
                        else total_year_emp
                    end as total_year_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_year_amt
                        else avg_year_amt
                    end as avg_year_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      est_total_year_amt
                        else est_total_year_amt
                    end as est_total_year_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      est_avg_year_amt
                        else est_avg_year_amt
                    end as est_avg_year_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      est_total_year_emp
                        else est_total_year_emp
                    end as est_total_year_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m1_amt
                        else total_m1_amt
                    end as total_m1_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m2_amt
                        else total_m2_amt
                    end as total_m2_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m3_amt
                        else total_m3_amt
                    end as total_m3_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m4_amt
                        else total_m4_amt
                    end as total_m4_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m5_amt
                        else total_m5_amt
                    end as total_m5_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m6_amt
                        else total_m6_amt
                    end as total_m6_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m7_amt
                        else total_m7_amt
                    end as total_m7_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m8_amt
                        else total_m8_amt
                    end as total_m8_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m9_amt
                        else total_m9_amt
                    end as total_m9_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m10_amt
                        else total_m10_amt
                    end as total_m10_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m11_amt
                        else total_m11_amt
                    end as total_m11_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m12_amt
                        else total_m12_amt
                    end as total_m12_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      rohc_labor_m1_amt
                        else rohc_labor_m1_amt
                    end as rohc_labor_m1_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      rohc_labor_m2_amt
                        else rohc_labor_m2_amt
                    end as rohc_labor_m2_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      rohc_labor_m3_amt
                        else rohc_labor_m3_amt
                    end as rohc_labor_m3_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      rohc_labor_m4_amt
                        else rohc_labor_m4_amt
                    end as rohc_labor_m4_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      rohc_labor_m5_amt
                        else rohc_labor_m5_amt
                    end as rohc_labor_m5_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      rohc_labor_m6_amt
                        else rohc_labor_m6_amt
                    end as rohc_labor_m6_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      rohc_labor_m7_amt
                        else rohc_labor_m7_amt
                    end as rohc_labor_m7_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      rohc_labor_m8_amt
                        else rohc_labor_m8_amt
                    end as rohc_labor_m8_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      rohc_labor_m9_amt
                        else rohc_labor_m9_amt
                    end as rohc_labor_m9_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      rohc_labor_m10_amt
                        else rohc_labor_m10_amt
                    end as rohc_labor_m10_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      rohc_labor_m11_amt
                        else rohc_labor_m11_amt
                    end as rohc_labor_m11_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      rohc_labor_m12_amt
                        else rohc_labor_m12_amt
                    end as rohc_labor_m12_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m1_emp
                        else total_m1_emp
                    end as total_m1_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m2_emp
                        else total_m2_emp
                    end as total_m2_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m3_emp
                        else total_m3_emp
                    end as total_m3_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m4_emp
                        else total_m4_emp
                    end as total_m4_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m5_emp
                        else total_m5_emp
                    end as total_m5_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m6_emp
                        else total_m6_emp
                    end as total_m6_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m7_emp
                        else total_m7_emp
                    end as total_m7_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m8_emp
                        else total_m8_emp
                    end as total_m8_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m9_emp
                        else total_m9_emp
                    end as total_m9_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m10_emp
                        else total_m10_emp
                    end as total_m10_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m11_emp
                        else total_m11_emp
                    end as total_m11_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      total_m12_emp
                        else total_m12_emp
                    end as total_m12_emp,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_m1_amt
                        else avg_m1_amt
                    end as avg_m1_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_m2_amt
                        else avg_m2_amt
                    end as avg_m2_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_m3_amt
                        else avg_m3_amt
                    end as avg_m3_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_m4_amt
                        else avg_m4_amt
                    end as avg_m4_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_m5_amt
                        else avg_m5_amt
                    end as avg_m5_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_m6_amt
                        else avg_m6_amt
                    end as avg_m6_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_m7_amt
                        else avg_m7_amt
                    end as avg_m7_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_m8_amt
                        else avg_m8_amt
                    end as avg_m8_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_m9_amt
                        else avg_m9_amt
                    end as avg_m9_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_m10_amt
                        else avg_m10_amt
                    end as avg_m10_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_m11_amt
                        else avg_m11_amt
                    end as avg_m11_amt,
                    case
                        when convert_org_detail.convert_ccorg_cd is not null
                             then convert_org_detail.labor_ratio *      avg_m12_amt
                        else avg_m12_amt
                    end as avg_m12_amt
                from rsp_org_total_labor
                where
                    ver_detail.tag in (
                        'C', 'Y', 'P'
                    )
            )
            group by
                ver,
                year,
                month,
                ccorg_cd
        )
    ) {
        key ver,
        key year,
        key month,
        key ccorg_cd,
            total_year_amt,
            total_year_emp,
            avg_year_amt,
            est_total_year_amt,
            est_avg_year_amt,
            est_total_year_emp,
            total_m1_amt,
            total_m2_amt,
            total_m3_amt,
            total_m4_amt,
            total_m5_amt,
            total_m6_amt,
            total_m7_amt,
            total_m8_amt,
            total_m9_amt,
            total_m10_amt,
            total_m11_amt,
            total_m12_amt,
            rohc_labor_m1_amt,
            rohc_labor_m2_amt,
            rohc_labor_m3_amt,
            rohc_labor_m4_amt,
            rohc_labor_m5_amt,
            rohc_labor_m6_amt,
            rohc_labor_m7_amt,
            rohc_labor_m8_amt,
            rohc_labor_m9_amt,
            rohc_labor_m10_amt,
            rohc_labor_m11_amt,
            rohc_labor_m12_amt,
            total_m1_emp,
            total_m2_emp,
            total_m3_emp,
            total_m4_emp,
            total_m5_emp,
            total_m6_emp,
            total_m7_emp,
            total_m8_emp,
            total_m9_emp,
            total_m10_emp,
            total_m11_emp,
            total_m12_emp,
            avg_m1_amt,
            avg_m2_amt,
            avg_m3_amt,
            avg_m4_amt,
            avg_m5_amt,
            avg_m6_amt,
            avg_m7_amt,
            avg_m8_amt,
            avg_m9_amt,
            avg_m10_amt,
            avg_m11_amt,
            avg_m12_amt,
            org_ccorg_cd,
            org_order,
            org_parent,
            org_name,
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
