using pl.wideview as pl_wideview from '../wideview';

namespace pl;

view wideview_view as
    select from (
        select from (
            select
                pl.ver,
                // pl.ver as pl_ver                     : String(20),
                ver_detail.tag,
                year,
                month,
                case
                    when src_type                           =                 'E'
                         and count( * )                     over(partition by year, prj_no, prj_detail.tag order by year, prj_no, prj_detail.tag) > 1
                         then true
                    else false
                end as erp_exclude_flag           : Boolean  @title: 'E/P 중복제거'  @description: '융복합여부 상관없이 src_type = E 와 P 가 동시에 존재하는 데이터는 E 실적을 제거하기 위한 플레그',
                src_type,
                pl.seq,
                pl.prj_no,
                prj_detail.prj_nm,
                prj_detail.if_source,
                prj_detail.rodr_ccorg_cd,
                prj_detail.sale_ccorg_cd,
                prj_detail.cstco_cd,
                prj_detail.cstco_nm,
                prj_detail.prj_prfm_str_dt,
                prj_detail.prj_prfm_end_dt,
                prj_detail.crov_div_yn,
                prj_detail.ovse_biz_yn,
                prj_detail.relsco_yn,
                prj_detail.prj_tp_cd,
                prj_detail.prj_tp_nm,
                prj_detail.itsm_div_yn,
                prj_detail.cnvg_biz_yn,
                prj_detail.quote_issue_no,
                prj_detail.quote_target_no,
                prj_detail.si_os_div_cd,
                prj_detail.biz_opp_no,
                prj_detail.biz_opp_nm,
                prj_detail.deal_stage_cd,
                prj_detail.sales_ratio,
                prj_detail.margin_rate,
                prj_detail.dgtr_task_cd,
                prj_detail.dgtr_task_nm,
                prj_detail.biz_tp_account_cd,
                prj_detail.biz_tp_account_nm,
                prj_detail.cls_rsn_tp_cd,
                prj_detail.cls_rsn_tp_nm,
                prj_detail.bd_n1_cd,
                prj_detail.bd_n2_cd,
                prj_detail.bd_n3_cd,
                prj_detail.bd_n4_cd,
                prj_detail.bd_n5_cd,
                prj_detail.bd_n6_cd,
                prj_detail.deal_stage_chg_dt,
                prj_detail.biz_opp_no_sfdc,
                prj_detail.expected_contract_date,
                prj_detail.cnrc_dt,
                prj_detail.dt_tp,
                prj_detail.tech_nm,
                prj_detail.brand_nm,
                prj_detail.exclude_actual_yn,
                prj_detail.exclude_forecast_yn,
                prj_detail.is_delivery,
                prj_detail.is_total_cc,
                prj_detail.org_tp,
                prj_detail.org_level,
                prj_detail.org_id,
                prj_detail.org_ccorg_cd,
                prj_detail.org_order,
                prj_detail.org_parent,
                prj_detail.org_name,
                prj_detail.lv1_id,
                prj_detail.lv1_name,
                prj_detail.lv1_ccorg_cd,
                prj_detail.lv2_id,
                prj_detail.lv2_name,
                prj_detail.lv2_ccorg_cd,
                prj_detail.lv3_id,
                prj_detail.lv3_name,
                prj_detail.lv3_ccorg_cd,
                prj_detail.div_id,
                prj_detail.div_name,
                prj_detail.div_ccorg_cd,
                prj_detail.hdqt_id,
                prj_detail.hdqt_name,
                prj_detail.hdqt_ccorg_cd,
                prj_detail.team_id,
                prj_detail.team_name,
                prj_detail.team_ccorg_cd,
                prj_detail.rodr_is_delivery,
                prj_detail.rodr_is_total_cc,
                prj_detail.rodr_org_tp,
                prj_detail.rodr_org_level,
                prj_detail.rodr_org_id,
                prj_detail.rodr_org_ccorg_cd,
                prj_detail.rodr_org_order,
                prj_detail.rodr_org_parent,
                prj_detail.rodr_org_name,
                prj_detail.rodr_lv1_id,
                prj_detail.rodr_lv1_name,
                prj_detail.rodr_lv1_ccorg_cd,
                prj_detail.rodr_lv2_id,
                prj_detail.rodr_lv2_name,
                prj_detail.rodr_lv2_ccorg_cd,
                prj_detail.rodr_lv3_id,
                prj_detail.rodr_lv3_name,
                prj_detail.rodr_lv3_ccorg_cd,
                prj_detail.rodr_div_id,
                prj_detail.rodr_div_name,
                prj_detail.rodr_div_ccorg_cd,
                prj_detail.rodr_hdqt_id,
                prj_detail.rodr_hdqt_name,
                prj_detail.rodr_hdqt_ccorg_cd,
                prj_detail.rodr_team_id,
                prj_detail.rodr_team_name,
                prj_detail.rodr_team_ccorg_cd,
                case
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_actual_yn   =                 true
                         and prj_detail.exclude_forecast_yn =                 true
                         then 0
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_actual_yn   =                 true
                         and prj_detail.exclude_forecast_yn =                 false
                         then sale_year_amt                 -                 sale_actual_year_amt
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_actual_yn   =                 false
                         and prj_detail.exclude_forecast_yn =                 true
                         then sale_year_amt                 -                 sale_forecast_year_amt
                    else sale_year_amt
                end as sale_year_amt              : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_actual_yn   =                 true
                         and prj_detail.exclude_forecast_yn =                 true
                         then 0
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_actual_yn   =                 true
                         and prj_detail.exclude_forecast_yn =                 false
                         then prj_prfm_year_amt             -                 prj_prfm_actual_year_amt
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_actual_yn   =                 false
                         and prj_detail.exclude_forecast_yn =                 true
                         then prj_prfm_year_amt             -                 prj_prfm_forecast_year_amt
                    else prj_prfm_year_amt
                end as prj_prfm_year_amt          : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_actual_yn   =                 true
                         and prj_detail.exclude_forecast_yn =                 true
                         then 0
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_actual_yn   =                 true
                         and prj_detail.exclude_forecast_yn =                 false
                         then margin_year_amt               -                 margin_actual_year_amt
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_actual_yn   =                 false
                         and prj_detail.exclude_forecast_yn =                 true
                         then margin_year_amt               -                 margin_forecast_year_amt
                    else margin_year_amt
                end as margin_year_amt            : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_actual_yn   =                 true
                         then 0
                    else sale_actual_year_amt
                end as sale_actual_year_amt       : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_forecast_yn =                 true
                         then 0
                    else sale_forecast_year_amt
                end as sale_forecast_year_amt     : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_actual_yn   =                 true
                         then 0
                    else prj_prfm_actual_year_amt
                end as prj_prfm_actual_year_amt   : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_forecast_yn =                 true
                         then 0
                    else prj_prfm_forecast_year_amt
                end as prj_prfm_forecast_year_amt : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_actual_yn   =                 true
                         then 0
                    else margin_actual_year_amt
                end as margin_actual_year_amt     : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and prj_detail.exclude_forecast_yn =                 true
                         then 0
                    else margin_forecast_year_amt
                end as margin_forecast_year_amt   : Decimal(18, 2),
                case
                    when src_type                           =                 'D'
                         and prj_detail.ver                 =                 pl.ver
                         and prj_detail.exclude_forecast_yn =                 false
                         then sale_forecast_year_amt
                    else 0
                end as sfdc_sale_year_amt         : Decimal(18, 2),
                case
                    when src_type                           =                 'D'
                         and prj_detail.ver                 =                 pl.ver
                         and prj_detail.exclude_forecast_yn =                 false
                         then margin_forecast_year_amt
                    else 0
                end as sfdc_margin_year_amt       : Decimal(18, 2),
                prj_detail.custom_yn,
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 1
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 1
                             )
                         )
                         then 0
                    when os_prj_detail.sale_m1_amt          is not            null
                         and to_integer(month)              <                 1
                         then os_prj_detail.sale_m1_amt
                    else sale_m1_amt
                end as sale_m1_amt                : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 2
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 2
                             )
                         )
                         then 0
                    when os_prj_detail.sale_m2_amt          is not            null
                         and to_integer(month)              <                 2
                         then os_prj_detail.sale_m2_amt
                    else sale_m2_amt
                end as sale_m2_amt                : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 3
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 3
                             )
                         )
                         then 0
                    when os_prj_detail.sale_m3_amt          is not            null
                         and to_integer(month)              <                 3
                         then os_prj_detail.sale_m3_amt
                    else sale_m3_amt
                end as sale_m3_amt                : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 4
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 4
                             )
                         )
                         then 0
                    when os_prj_detail.sale_m4_amt          is not            null
                         and to_integer(month)              <                 4
                         then os_prj_detail.sale_m4_amt
                    else sale_m4_amt
                end as sale_m4_amt                : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 5
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 5
                             )
                         )
                         then 0
                    when os_prj_detail.sale_m5_amt          is not            null
                         and to_integer(month)              <                 5
                         then os_prj_detail.sale_m5_amt
                    else sale_m5_amt
                end as sale_m5_amt                : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 6
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 6
                             )
                         )
                         then 0
                    when os_prj_detail.sale_m6_amt          is not            null
                         and to_integer(month)              <                 6
                         then os_prj_detail.sale_m6_amt
                    else sale_m6_amt
                end as sale_m6_amt                : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 7
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 7
                             )
                         )
                         then 0
                    when os_prj_detail.sale_m7_amt          is not            null
                         and to_integer(month)              <                 7
                         then os_prj_detail.sale_m7_amt
                    else sale_m7_amt
                end as sale_m7_amt                : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 8
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 8
                             )
                         )
                         then 0
                    when os_prj_detail.sale_m8_amt          is not            null
                         and to_integer(month)              <                 8
                         then os_prj_detail.sale_m8_amt
                    else sale_m8_amt
                end as sale_m8_amt                : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 9
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 9
                             )
                         )
                         then 0
                    when os_prj_detail.sale_m9_amt          is not            null
                         and to_integer(month)              <                 9
                         then os_prj_detail.sale_m9_amt
                    else sale_m9_amt
                end as sale_m9_amt                : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 10
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 10
                             )
                         )
                         then 0
                    when os_prj_detail.sale_m10_amt         is not            null
                         and to_integer(month)              <                 10
                         then os_prj_detail.sale_m10_amt
                    else sale_m10_amt
                end as sale_m10_amt               : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 11
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 11
                             )
                         )
                         then 0
                    when os_prj_detail.sale_m11_amt         is not            null
                         and to_integer(month)              <                 11
                         then os_prj_detail.sale_m11_amt
                    else sale_m11_amt
                end as sale_m11_amt               : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 12
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 12
                             )
                         )
                         then 0
                    when os_prj_detail.sale_m12_amt         is not            null
                         and to_integer(month)              <                 12
                         then os_prj_detail.sale_m12_amt
                    else sale_m12_amt
                end as sale_m12_amt               : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 1
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 1
                             )
                         )
                         then 0
                    when tc_prj_detail.prj_prfm_m1_amt      is not            null
                         and to_integer(month)              >=                1
                         then tc_prj_detail.prj_prfm_m1_amt
                    else prj_prfm_m1_amt
                end as prj_prfm_m1_amt            : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 2
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 2
                             )
                         )
                         then 0
                    when tc_prj_detail.prj_prfm_m2_amt      is not            null
                         and to_integer(month)              >=                2
                         then tc_prj_detail.prj_prfm_m2_amt
                    else prj_prfm_m2_amt
                end as prj_prfm_m2_amt            : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 3
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 3
                             )
                         )
                         then 0
                    when tc_prj_detail.prj_prfm_m3_amt      is not            null
                         and to_integer(month)              >=                3
                         then tc_prj_detail.prj_prfm_m3_amt
                    else prj_prfm_m3_amt
                end as prj_prfm_m3_amt            : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 4
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 4
                             )
                         )
                         then 0
                    when tc_prj_detail.prj_prfm_m4_amt      is not            null
                         and to_integer(month)              >=                4
                         then tc_prj_detail.prj_prfm_m4_amt
                    else prj_prfm_m4_amt
                end as prj_prfm_m4_amt            : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 5
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 5
                             )
                         )
                         then 0
                    when tc_prj_detail.prj_prfm_m5_amt      is not            null
                         and to_integer(month)              >=                5
                         then tc_prj_detail.prj_prfm_m5_amt
                    else prj_prfm_m5_amt
                end as prj_prfm_m5_amt            : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 6
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 6
                             )
                         )
                         then 0
                    when tc_prj_detail.prj_prfm_m6_amt      is not            null
                         and to_integer(month)              >=                6
                         then tc_prj_detail.prj_prfm_m6_amt
                    else prj_prfm_m6_amt
                end as prj_prfm_m6_amt            : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 7
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 7
                             )
                         )
                         then 0
                    when tc_prj_detail.prj_prfm_m7_amt      is not            null
                         and to_integer(month)              >=                7
                         then tc_prj_detail.prj_prfm_m7_amt
                    else prj_prfm_m7_amt
                end as prj_prfm_m7_amt            : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 8
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 8
                             )
                         )
                         then 0
                    when tc_prj_detail.prj_prfm_m8_amt      is not            null
                         and to_integer(month)              >=                8
                         then tc_prj_detail.prj_prfm_m8_amt
                    else prj_prfm_m8_amt
                end as prj_prfm_m8_amt            : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 9
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 9
                             )
                         )
                         then 0
                    when tc_prj_detail.prj_prfm_m9_amt      is not            null
                         and to_integer(month)              >=                9
                         then tc_prj_detail.prj_prfm_m9_amt
                    else prj_prfm_m9_amt
                end as prj_prfm_m9_amt            : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 10
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 10
                             )
                         )
                         then 0
                    when tc_prj_detail.prj_prfm_m10_amt     is not            null
                         and to_integer(month)              >=                10
                         then tc_prj_detail.prj_prfm_m10_amt
                    else prj_prfm_m10_amt
                end as prj_prfm_m10_amt           : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 11
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 11
                             )
                         )
                         then 0
                    when tc_prj_detail.prj_prfm_m11_amt     is not            null
                         and to_integer(month)              >=                11
                         then tc_prj_detail.prj_prfm_m11_amt
                    else prj_prfm_m11_amt
                end as prj_prfm_m11_amt           : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 12
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 12
                             )
                         )
                         then 0
                    when tc_prj_detail.prj_prfm_m12_amt     is not            null
                         and to_integer(month)              >=                12
                         then tc_prj_detail.prj_prfm_m12_amt
                    else prj_prfm_m12_amt
                end as prj_prfm_m12_amt           : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 1
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 1
                             )
                         )
                         then 0
                    when os_prj_detail.margin_m1_amt        is not            null
                         and to_integer(month)              <                 1
                         then os_prj_detail.margin_m1_amt
                    when tc_prj_detail.prj_prfm_m1_amt      is not            null
                         and to_integer(month)              >=                1
                         then sale_m1_amt                   -                 tc_prj_detail.prj_prfm_m1_amt
                    else margin_m1_amt
                end as margin_m1_amt              : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 2
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 2
                             )
                         )
                         then 0
                    when os_prj_detail.margin_m2_amt        is not            null
                         and to_integer(month)              <                 2
                         then os_prj_detail.margin_m2_amt
                    when tc_prj_detail.prj_prfm_m2_amt      is not            null
                         and to_integer(month)              >=                2
                         then sale_m2_amt                   -                 tc_prj_detail.prj_prfm_m2_amt
                    else margin_m2_amt
                end as margin_m2_amt              : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 3
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 3
                             )
                         )
                         then 0
                    when os_prj_detail.margin_m3_amt        is not            null
                         and to_integer(month)              <                 3
                         then os_prj_detail.margin_m3_amt
                    when tc_prj_detail.prj_prfm_m3_amt      is not            null
                         and to_integer(month)              >=                3
                         then sale_m3_amt                   -                 tc_prj_detail.prj_prfm_m3_amt
                    else margin_m3_amt
                end as margin_m3_amt              : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 4
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 4
                             )
                         )
                         then 0
                    when os_prj_detail.margin_m4_amt        is not            null
                         and to_integer(month)              <                 4
                         then os_prj_detail.margin_m4_amt
                    when tc_prj_detail.prj_prfm_m4_amt      is not            null
                         and to_integer(month)              >=                4
                         then sale_m4_amt                   -                 tc_prj_detail.prj_prfm_m4_amt
                    else margin_m4_amt
                end as margin_m4_amt              : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 5
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 5
                             )
                         )
                         then 0
                    when os_prj_detail.margin_m5_amt        is not            null
                         and to_integer(month)              <                 5
                         then os_prj_detail.margin_m5_amt
                    when tc_prj_detail.prj_prfm_m5_amt      is not            null
                         and to_integer(month)              >=                5
                         then sale_m5_amt                   -                 tc_prj_detail.prj_prfm_m5_amt
                    else margin_m5_amt
                end as margin_m5_amt              : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 6
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 6
                             )
                         )
                         then 0
                    when os_prj_detail.margin_m6_amt        is not            null
                         and to_integer(month)              <                 6
                         then os_prj_detail.margin_m6_amt
                    when tc_prj_detail.prj_prfm_m6_amt      is not            null
                         and to_integer(month)              >=                6
                         then sale_m6_amt                   -                 tc_prj_detail.prj_prfm_m6_amt
                    else margin_m6_amt
                end as margin_m6_amt              : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 7
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 7
                             )
                         )
                         then 0
                    when os_prj_detail.margin_m7_amt        is not            null
                         and to_integer(month)              <                 7
                         then os_prj_detail.margin_m7_amt
                    when tc_prj_detail.prj_prfm_m7_amt      is not            null
                         and to_integer(month)              >=                7
                         then sale_m7_amt                   -                 tc_prj_detail.prj_prfm_m7_amt
                    else margin_m7_amt
                end as margin_m7_amt              : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 8
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 8
                             )
                         )
                         then 0
                    when os_prj_detail.margin_m8_amt        is not            null
                         and to_integer(month)              <                 8
                         then os_prj_detail.margin_m8_amt
                    when tc_prj_detail.prj_prfm_m8_amt      is not            null
                         and to_integer(month)              >=                8
                         then sale_m8_amt                   -                 tc_prj_detail.prj_prfm_m8_amt
                    else margin_m8_amt
                end as margin_m8_amt              : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 9
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 9
                             )
                         )
                         then 0
                    when os_prj_detail.margin_m9_amt        is not            null
                         and to_integer(month)              <                 9
                         then os_prj_detail.margin_m9_amt
                    when tc_prj_detail.prj_prfm_m9_amt      is not            null
                         and to_integer(month)              >=                9
                         then sale_m9_amt                   -                 tc_prj_detail.prj_prfm_m9_amt
                    else margin_m9_amt
                end as margin_m9_amt              : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 10
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 10
                             )
                         )
                         then 0
                    when os_prj_detail.margin_m10_amt       is not            null
                         and to_integer(month)              <                 10
                         then os_prj_detail.margin_m10_amt
                    when tc_prj_detail.prj_prfm_m10_amt     is not            null
                         and to_integer(month)              >=                10
                         then sale_m10_amt                  -                 tc_prj_detail.prj_prfm_m10_amt
                    else margin_m10_amt
                end as margin_m10_amt             : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 11
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 11
                             )
                         )
                         then 0
                    when os_prj_detail.margin_m11_amt       is not            null
                         and to_integer(month)              <                 11
                         then os_prj_detail.margin_m11_amt
                    when tc_prj_detail.prj_prfm_m11_amt     is not            null
                         and to_integer(month)              >=                11
                         then sale_m11_amt                  -                 tc_prj_detail.prj_prfm_m11_amt
                    else margin_m11_amt
                end as margin_m11_amt             : Decimal(18, 2),
                case
                    when prj_detail.ver                     =                 pl.ver
                         and (
                             (
                                 prj_detail.exclude_actual_yn =  true
                                 and to_integer(month)        >= 12
                             )
                             or (
                                 prj_detail.exclude_forecast_yn = true
                                 and to_integer(month)          < 12
                             )
                         )
                         then 0
                    when os_prj_detail.margin_m12_amt       is not            null
                         and to_integer(month)              <                 12
                         then os_prj_detail.margin_m12_amt
                    when tc_prj_detail.prj_prfm_m12_amt     is not            null
                         and to_integer(month)              >=                12
                         then sale_m12_amt                  -                 tc_prj_detail.prj_prfm_m12_amt
                    else margin_m12_amt
                end as margin_m12_amt             : Decimal(18, 2)
            from pl_wideview as pl
            where
                pl.ver_detail.tag in (
                    'C', 'Y', 'P'
                )
        )
        where
            (
                    src_type         =  'E'
                and erp_exclude_flag =  false
            )
            or      src_type         <> 'E'
    );


// view wideview_view as
//     select from (
//         select from (
//             select
//                 *,
//                 sale_m1_amt + sale_m2_amt + sale_m3_amt + sale_m4_amt + sale_m5_amt + sale_m6_amt + sale_m7_amt + sale_m8_amt + sale_m9_amt + sale_m10_amt + sale_m11_amt + sale_m12_amt                                                 as sale_year_amt              : Decimal(18, 2),
//                 prj_prfm_m1_amt + prj_prfm_m2_amt + prj_prfm_m3_amt + prj_prfm_m4_amt + prj_prfm_m5_amt + prj_prfm_m6_amt + prj_prfm_m7_amt + prj_prfm_m8_amt + prj_prfm_m9_amt + prj_prfm_m10_amt + prj_prfm_m11_amt + prj_prfm_m12_amt as prj_prfm_year_amt          : Decimal(18, 2),
//                 margin_m1_amt + margin_m2_amt + margin_m3_amt + margin_m4_amt + margin_m5_amt + margin_m6_amt + margin_m7_amt + margin_m8_amt + margin_m9_amt + margin_m10_amt + margin_m11_amt + margin_m12_amt                         as margin_year_amt            : Decimal(18, 2),
//                 case
//                     when to_integer(month)                                                                                 >= 1
//                          then sale_m1_amt
//                     else 0
//                 end + case
//                           when to_integer(month)                                                                           >= 2
//                                then sale_m2_amt
//                           else 0
//                       end + case
//                                 when to_integer(month)                                                                     >= 3
//                                      then sale_m3_amt
//                                 else 0
//                             end + case
//                                       when to_integer(month)                                                               >= 4
//                                            then sale_m4_amt
//                                       else 0
//                                   end + case
//                                             when to_integer(month)                                                         >= 5
//                                                  then sale_m5_amt
//                                             else 0
//                                         end + case
//                                                   when to_integer(month)                                                   >= 6
//                                                        then sale_m6_amt
//                                                   else 0
//                                               end + case
//                                                         when to_integer(month)                                             >= 7
//                                                              then sale_m7_amt
//                                                         else 0
//                                                     end + case
//                                                               when to_integer(month)                                       >= 8
//                                                                    then sale_m8_amt
//                                                               else 0
//                                                           end + case
//                                                                     when to_integer(month)                                 >= 9
//                                                                          then sale_m9_amt
//                                                                     else 0
//                                                                 end + case
//                                                                           when to_integer(month)                           >= 10
//                                                                                then sale_m10_amt
//                                                                           else 0
//                                                                       end + case
//                                                                                 when to_integer(month)                     >= 11
//                                                                                      then sale_m11_amt
//                                                                                 else 0
//                                                                             end + case
//                                                                                       when to_integer(month)               >= 12
//                                                                                            then sale_m12_amt
//                                                                                       else 0
//                                                                                   end                                                                                                                                                    as sale_actual_year_amt       : Decimal(18, 2),
//                 case
//                     when to_integer(month)                                                                                 >= 1
//                          then margin_m1_amt
//                     else 0
//                 end + case
//                           when to_integer(month)                                                                           >= 2
//                                then margin_m2_amt
//                           else 0
//                       end + case
//                                 when to_integer(month)                                                                     >= 3
//                                      then margin_m3_amt
//                                 else 0
//                             end + case
//                                       when to_integer(month)                                                               >= 4
//                                            then margin_m4_amt
//                                       else 0
//                                   end + case
//                                             when to_integer(month)                                                         >= 5
//                                                  then margin_m5_amt
//                                             else 0
//                                         end + case
//                                                   when to_integer(month)                                                   >= 6
//                                                        then margin_m6_amt
//                                                   else 0
//                                               end + case
//                                                         when to_integer(month)                                             >= 7
//                                                              then margin_m7_amt
//                                                         else 0
//                                                     end + case
//                                                               when to_integer(month)                                       >= 8
//                                                                    then margin_m8_amt
//                                                               else 0
//                                                           end + case
//                                                                     when to_integer(month)                                 >= 9
//                                                                          then margin_m9_amt
//                                                                     else 0
//                                                                 end + case
//                                                                           when to_integer(month)                           >= 10
//                                                                                then margin_m10_amt
//                                                                           else 0
//                                                                       end + case
//                                                                                 when to_integer(month)                     >= 11
//                                                                                      then margin_m11_amt
//                                                                                 else 0
//                                                                             end + case
//                                                                                       when to_integer(month)               >= 12
//                                                                                            then margin_m12_amt
//                                                                                       else 0
//                                                                                   end                                                                                                                                                    as margin_actual_year_amt     : Decimal(18, 2),
//                 case
//                     when to_integer(month)                                                                                 >= 1
//                          then prj_prfm_m1_amt
//                     else 0
//                 end + case
//                           when to_integer(month)                                                                           >= 2
//                                then prj_prfm_m2_amt
//                           else 0
//                       end + case
//                                 when to_integer(month)                                                                     >= 3
//                                      then prj_prfm_m3_amt
//                                 else 0
//                             end + case
//                                       when to_integer(month)                                                               >= 4
//                                            then prj_prfm_m4_amt
//                                       else 0
//                                   end + case
//                                             when to_integer(month)                                                         >= 5
//                                                  then prj_prfm_m5_amt
//                                             else 0
//                                         end + case
//                                                   when to_integer(month)                                                   >= 6
//                                                        then prj_prfm_m6_amt
//                                                   else 0
//                                               end + case
//                                                         when to_integer(month)                                             >= 7
//                                                              then prj_prfm_m7_amt
//                                                         else 0
//                                                     end + case
//                                                               when to_integer(month)                                       >= 8
//                                                                    then prj_prfm_m8_amt
//                                                               else 0
//                                                           end + case
//                                                                     when to_integer(month)                                 >= 9
//                                                                          then prj_prfm_m9_amt
//                                                                     else 0
//                                                                 end + case
//                                                                           when to_integer(month)                           >= 10
//                                                                                then prj_prfm_m10_amt
//                                                                           else 0
//                                                                       end + case
//                                                                                 when to_integer(month)                     >= 11
//                                                                                      then prj_prfm_m11_amt
//                                                                                 else 0
//                                                                             end + case
//                                                                                       when to_integer(month)               >= 12
//                                                                                            then prj_prfm_m12_amt
//                                                                                       else 0
//                                                                                   end                                                                                                                                                    as prj_prfm_actual_year_amt   : Decimal(18, 2),
//                 case
//                     when to_integer(month)                                                                                 <  1
//                          then sale_m1_amt
//                     else 0
//                 end + case
//                           when to_integer(month)                                                                           <  2
//                                then sale_m2_amt
//                           else 0
//                       end + case
//                                 when to_integer(month)                                                                     <  3
//                                      then sale_m3_amt
//                                 else 0
//                             end + case
//                                       when to_integer(month)                                                               <  4
//                                            then sale_m4_amt
//                                       else 0
//                                   end + case
//                                             when to_integer(month)                                                         <  5
//                                                  then sale_m5_amt
//                                             else 0
//                                         end + case
//                                                   when to_integer(month)                                                   <  6
//                                                        then sale_m6_amt
//                                                   else 0
//                                               end + case
//                                                         when to_integer(month)                                             <  7
//                                                              then sale_m7_amt
//                                                         else 0
//                                                     end + case
//                                                               when to_integer(month)                                       <  8
//                                                                    then sale_m8_amt
//                                                               else 0
//                                                           end + case
//                                                                     when to_integer(month)                                 <  9
//                                                                          then sale_m9_amt
//                                                                     else 0
//                                                                 end + case
//                                                                           when to_integer(month)                           <  10
//                                                                                then sale_m10_amt
//                                                                           else 0
//                                                                       end + case
//                                                                                 when to_integer(month)                     <  11
//                                                                                      then sale_m11_amt
//                                                                                 else 0
//                                                                             end + case
//                                                                                       when to_integer(month)               <  12
//                                                                                            then sale_m12_amt
//                                                                                       else 0
//                                                                                   end                                                                                                                                                    as sale_forecast_year_amt     : Decimal(18, 2),
//                 case
//                     when to_integer(month)                                                                                 <  1
//                          then margin_m1_amt
//                     else 0
//                 end + case
//                           when to_integer(month)                                                                           <  2
//                                then margin_m2_amt
//                           else 0
//                       end + case
//                                 when to_integer(month)                                                                     <  3
//                                      then margin_m3_amt
//                                 else 0
//                             end + case
//                                       when to_integer(month)                                                               <  4
//                                            then margin_m4_amt
//                                       else 0
//                                   end + case
//                                             when to_integer(month)                                                         <  5
//                                                  then margin_m5_amt
//                                             else 0
//                                         end + case
//                                                   when to_integer(month)                                                   <  6
//                                                        then margin_m6_amt
//                                                   else 0
//                                               end + case
//                                                         when to_integer(month)                                             <  7
//                                                              then margin_m7_amt
//                                                         else 0
//                                                     end + case
//                                                               when to_integer(month)                                       <  8
//                                                                    then margin_m8_amt
//                                                               else 0
//                                                           end + case
//                                                                     when to_integer(month)                                 <  9
//                                                                          then margin_m9_amt
//                                                                     else 0
//                                                                 end + case
//                                                                           when to_integer(month)                           <  10
//                                                                                then margin_m10_amt
//                                                                           else 0
//                                                                       end + case
//                                                                                 when to_integer(month)                     <  11
//                                                                                      then margin_m11_amt
//                                                                                 else 0
//                                                                             end + case
//                                                                                       when to_integer(month)               <  12
//                                                                                            then margin_m12_amt
//                                                                                       else 0
//                                                                                   end                                                                                                                                                    as margin_forecast_year_amt   : Decimal(18, 2),
//                 case
//                     when to_integer(month)                                                                                 <  1
//                          then prj_prfm_m1_amt
//                     else 0
//                 end + case
//                           when to_integer(month)                                                                           <  2
//                                then prj_prfm_m2_amt
//                           else 0
//                       end + case
//                                 when to_integer(month)                                                                     <  3
//                                      then prj_prfm_m3_amt
//                                 else 0
//                             end + case
//                                       when to_integer(month)                                                               <  4
//                                            then prj_prfm_m4_amt
//                                       else 0
//                                   end + case
//                                             when to_integer(month)                                                         <  5
//                                                  then prj_prfm_m5_amt
//                                             else 0
//                                         end + case
//                                                   when to_integer(month)                                                   <  6
//                                                        then prj_prfm_m6_amt
//                                                   else 0
//                                               end + case
//                                                         when to_integer(month)                                             <  7
//                                                              then prj_prfm_m7_amt
//                                                         else 0
//                                                     end + case
//                                                               when to_integer(month)                                       <  8
//                                                                    then prj_prfm_m8_amt
//                                                               else 0
//                                                           end + case
//                                                                     when to_integer(month)                                 <  9
//                                                                          then prj_prfm_m9_amt
//                                                                     else 0
//                                                                 end + case
//                                                                           when to_integer(month)                           <  10
//                                                                                then prj_prfm_m10_amt
//                                                                           else 0
//                                                                       end + case
//                                                                                 when to_integer(month)                     <  11
//                                                                                      then prj_prfm_m11_amt
//                                                                                 else 0
//                                                                             end + case
//                                                                                       when to_integer(month)               <  12
//                                                                                            then prj_prfm_m12_amt
//                                                                                       else 0
//                                                                                   end                                                                                                                                                    as prj_prfm_forecast_year_amt : Decimal(18, 2),
//                 case
//                     when src_type                                                                                          =  'D'
//                          then case
//                                   when to_integer(month)                                                                   <  1
//                                        then sale_m1_amt
//                                   else 0
//                               end + case
//                                         when to_integer(month)                                                             <  2
//                                              then sale_m2_amt
//                                         else 0
//                                     end + case
//                                               when to_integer(month)                                                       <  3
//                                                    then sale_m3_amt
//                                               else 0
//                                           end + case
//                                                     when to_integer(month)                                                 <  4
//                                                          then sale_m4_amt
//                                                     else 0
//                                                 end + case
//                                                           when to_integer(month)                                           <  5
//                                                                then sale_m5_amt
//                                                           else 0
//                                                       end + case
//                                                                 when to_integer(month)                                     <  6
//                                                                      then sale_m6_amt
//                                                                 else 0
//                                                             end + case
//                                                                       when to_integer(month)                               <  7
//                                                                            then sale_m7_amt
//                                                                       else 0
//                                                                   end + case
//                                                                             when to_integer(month)                         <  8
//                                                                                  then sale_m8_amt
//                                                                             else 0
//                                                                         end + case
//                                                                                   when to_integer(month)                   <  9
//                                                                                        then sale_m9_amt
//                                                                                   else 0
//                                                                               end + case
//                                                                                         when to_integer(month)             <  10
//                                                                                              then sale_m10_amt
//                                                                                         else 0
//                                                                                     end + case
//                                                                                               when to_integer(month)       <  11
//                                                                                                    then sale_m11_amt
//                                                                                               else 0
//                                                                                           end + case
//                                                                                                     when to_integer(month) <  12
//                                                                                                          then sale_m12_amt
//                                                                                                     else 0
//                                                                                                 end
//                     else 0
//                 end                                                                                                                                                                                                                      as sfdc_sale_year_amt         : Decimal(18, 2),
//                 case
//                     when src_type                                                                                          =  'D'
//                          then case
//                                   when to_integer(month)                                                                   <  1
//                                        then margin_m1_amt
//                                   else 0
//                               end + case
//                                         when to_integer(month)                                                             <  2
//                                              then margin_m2_amt
//                                         else 0
//                                     end + case
//                                               when to_integer(month)                                                       <  3
//                                                    then margin_m3_amt
//                                               else 0
//                                           end + case
//                                                     when to_integer(month)                                                 <  4
//                                                          then margin_m4_amt
//                                                     else 0
//                                                 end + case
//                                                           when to_integer(month)                                           <  5
//                                                                then margin_m5_amt
//                                                           else 0
//                                                       end + case
//                                                                 when to_integer(month)                                     <  6
//                                                                      then margin_m6_amt
//                                                                 else 0
//                                                             end + case
//                                                                       when to_integer(month)                               <  7
//                                                                            then margin_m7_amt
//                                                                       else 0
//                                                                   end + case
//                                                                             when to_integer(month)                         <  8
//                                                                                  then margin_m8_amt
//                                                                             else 0
//                                                                         end + case
//                                                                                   when to_integer(month)                   <  9
//                                                                                        then margin_m9_amt
//                                                                                   else 0
//                                                                               end + case
//                                                                                         when to_integer(month)             <  10
//                                                                                              then margin_m10_amt
//                                                                                         else 0
//                                                                                     end + case
//                                                                                               when to_integer(month)       <  11
//                                                                                                    then margin_m11_amt
//                                                                                               else 0
//                                                                                           end + case
//                                                                                                     when to_integer(month) <  12
//                                                                                                          then margin_m12_amt
//                                                                                                     else 0
//                                                                                                 end
//                     else 0
//                 end                                                                                                                                                                                                                      as sfdc_margin_year_amt       : Decimal(18, 2)
//             from (
//                 select
//                     pl.ver,
//                     // pl.ver as pl_ver                     : String(20),
//                     ver_detail.tag,
//                     year,
//                     month,
//                     case
//                         when src_type                       =                 'E'
//                              and count( * )                 over(partition by year, prj_no, prj_detail.tag order by year, prj_no, prj_detail.tag) > 1
//                              then true
//                         else false
//                     end as erp_exclude_flag : Boolean  @title: 'E/P 중복제거'  @description: '융복합여부 상관없이 src_type = E 와 P 가 동시에 존재하는 데이터는 E 실적을 제거하기 위한 플레그',
//                     src_type,
//                     pl.seq,
//                     pl.prj_no,
//                     prj_detail.prj_nm,
//                     prj_detail.if_source,
//                     prj_detail.rodr_ccorg_cd,
//                     prj_detail.sale_ccorg_cd,
//                     prj_detail.cstco_cd,
//                     prj_detail.cstco_nm,
//                     prj_detail.prj_prfm_str_dt,
//                     prj_detail.prj_prfm_end_dt,
//                     prj_detail.crov_div_yn,
//                     prj_detail.ovse_biz_yn,
//                     prj_detail.relsco_yn,
//                     prj_detail.prj_tp_cd,
//                     prj_detail.prj_tp_nm,
//                     prj_detail.itsm_div_yn,
//                     prj_detail.cnvg_biz_yn,
//                     prj_detail.quote_issue_no,
//                     prj_detail.quote_target_no,
//                     prj_detail.si_os_div_cd,
//                     prj_detail.biz_opp_no,
//                     prj_detail.biz_opp_nm,
//                     prj_detail.deal_stage_cd,
//                     prj_detail.sales_ratio,
//                     prj_detail.margin_rate,
//                     prj_detail.dgtr_task_cd,
//                     prj_detail.dgtr_task_nm,
//                     prj_detail.biz_tp_account_cd,
//                     prj_detail.biz_tp_account_nm,
//                     prj_detail.cls_rsn_tp_cd,
//                     prj_detail.cls_rsn_tp_nm,
//                     prj_detail.bd_n1_cd,
//                     prj_detail.bd_n2_cd,
//                     prj_detail.bd_n3_cd,
//                     prj_detail.bd_n4_cd,
//                     prj_detail.bd_n5_cd,
//                     prj_detail.bd_n6_cd,
//                     prj_detail.deal_stage_chg_dt,
//                     prj_detail.biz_opp_no_sfdc,
//                     prj_detail.expected_contract_date,
//                     prj_detail.cnrc_dt,
//                     prj_detail.dt_tp,
//                     prj_detail.tech_nm,
//                     prj_detail.brand_nm,
//                     prj_detail.exclude_actual_yn,
//                     prj_detail.exclude_forecast_yn,
//                     prj_detail.is_delivery,
//                     prj_detail.is_total_cc,
//                     prj_detail.org_tp,
//                     prj_detail.org_level,
//                     prj_detail.org_id,
//                     prj_detail.org_ccorg_cd,
//                     prj_detail.org_order,
//                     prj_detail.org_parent,
//                     prj_detail.org_name,
//                     prj_detail.lv1_id,
//                     prj_detail.lv1_name,
//                     prj_detail.lv1_ccorg_cd,
//                     prj_detail.lv2_id,
//                     prj_detail.lv2_name,
//                     prj_detail.lv2_ccorg_cd,
//                     prj_detail.lv3_id,
//                     prj_detail.lv3_name,
//                     prj_detail.lv3_ccorg_cd,
//                     prj_detail.div_id,
//                     prj_detail.div_name,
//                     prj_detail.div_ccorg_cd,
//                     prj_detail.hdqt_id,
//                     prj_detail.hdqt_name,
//                     prj_detail.hdqt_ccorg_cd,
//                     prj_detail.team_id,
//                     prj_detail.team_name,
//                     prj_detail.team_ccorg_cd,
//                     prj_detail.rodr_is_delivery,
//                     prj_detail.rodr_is_total_cc,
//                     prj_detail.rodr_org_tp,
//                     prj_detail.rodr_org_level,
//                     prj_detail.rodr_org_id,
//                     prj_detail.rodr_org_ccorg_cd,
//                     prj_detail.rodr_org_order,
//                     prj_detail.rodr_org_parent,
//                     prj_detail.rodr_org_name,
//                     prj_detail.rodr_lv1_id,
//                     prj_detail.rodr_lv1_name,
//                     prj_detail.rodr_lv1_ccorg_cd,
//                     prj_detail.rodr_lv2_id,
//                     prj_detail.rodr_lv2_name,
//                     prj_detail.rodr_lv2_ccorg_cd,
//                     prj_detail.rodr_lv3_id,
//                     prj_detail.rodr_lv3_name,
//                     prj_detail.rodr_lv3_ccorg_cd,
//                     prj_detail.rodr_div_id,
//                     prj_detail.rodr_div_name,
//                     prj_detail.rodr_div_ccorg_cd,
//                     prj_detail.rodr_hdqt_id,
//                     prj_detail.rodr_hdqt_name,
//                     prj_detail.rodr_hdqt_ccorg_cd,
//                     prj_detail.rodr_team_id,
//                     prj_detail.rodr_team_name,
//                     prj_detail.rodr_team_ccorg_cd,
//                     prj_detail.custom_yn,
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 1
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 1
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.sale_m1_amt      is not            null
//                              and to_integer(month)          <                 1
//                              then os_prj_detail.sale_m1_amt
//                         else sale_m1_amt
//                     end as sale_m1_amt      : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 2
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 2
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.sale_m2_amt      is not            null
//                              and to_integer(month)          <                 2
//                              then os_prj_detail.sale_m2_amt
//                         else sale_m2_amt
//                     end as sale_m2_amt      : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 3
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 3
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.sale_m3_amt      is not            null
//                              and to_integer(month)          <                 3
//                              then os_prj_detail.sale_m3_amt
//                         else sale_m3_amt
//                     end as sale_m3_amt      : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 4
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 4
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.sale_m4_amt      is not            null
//                              and to_integer(month)          <                 4
//                              then os_prj_detail.sale_m4_amt
//                         else sale_m4_amt
//                     end as sale_m4_amt      : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 5
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 5
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.sale_m5_amt      is not            null
//                              and to_integer(month)          <                 5
//                              then os_prj_detail.sale_m5_amt
//                         else sale_m5_amt
//                     end as sale_m5_amt      : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 6
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 6
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.sale_m6_amt      is not            null
//                              and to_integer(month)          <                 6
//                              then os_prj_detail.sale_m6_amt
//                         else sale_m6_amt
//                     end as sale_m6_amt      : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 7
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 7
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.sale_m7_amt      is not            null
//                              and to_integer(month)          <                 7
//                              then os_prj_detail.sale_m7_amt
//                         else sale_m7_amt
//                     end as sale_m7_amt      : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 8
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 8
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.sale_m8_amt      is not            null
//                              and to_integer(month)          <                 8
//                              then os_prj_detail.sale_m8_amt
//                         else sale_m8_amt
//                     end as sale_m8_amt      : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 9
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 9
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.sale_m9_amt      is not            null
//                              and to_integer(month)          <                 9
//                              then os_prj_detail.sale_m9_amt
//                         else sale_m9_amt
//                     end as sale_m9_amt      : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 10
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 10
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.sale_m10_amt     is not            null
//                              and to_integer(month)          <                 10
//                              then os_prj_detail.sale_m10_amt
//                         else sale_m10_amt
//                     end as sale_m10_amt     : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 11
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 11
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.sale_m11_amt     is not            null
//                              and to_integer(month)          <                 11
//                              then os_prj_detail.sale_m11_amt
//                         else sale_m11_amt
//                     end as sale_m11_amt     : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 12
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 12
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.sale_m12_amt     is not            null
//                              and to_integer(month)          <                 12
//                              then os_prj_detail.sale_m12_amt
//                         else sale_m12_amt
//                     end as sale_m12_amt     : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 1
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 1
//                                  )
//                              )
//                              then 0
//                         when tc_prj_detail.prj_prfm_m1_amt  is not            null
//                              and to_integer(month)          >=                1
//                              then tc_prj_detail.prj_prfm_m1_amt
//                         else prj_prfm_m1_amt
//                     end as prj_prfm_m1_amt  : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 2
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 2
//                                  )
//                              )
//                              then 0
//                         when tc_prj_detail.prj_prfm_m2_amt  is not            null
//                              and to_integer(month)          >=                2
//                              then tc_prj_detail.prj_prfm_m2_amt
//                         else prj_prfm_m2_amt
//                     end as prj_prfm_m2_amt  : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 3
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 3
//                                  )
//                              )
//                              then 0
//                         when tc_prj_detail.prj_prfm_m3_amt  is not            null
//                              and to_integer(month)          >=                3
//                              then tc_prj_detail.prj_prfm_m3_amt
//                         else prj_prfm_m3_amt
//                     end as prj_prfm_m3_amt  : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 4
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 4
//                                  )
//                              )
//                              then 0
//                         when tc_prj_detail.prj_prfm_m4_amt  is not            null
//                              and to_integer(month)          >=                4
//                              then tc_prj_detail.prj_prfm_m4_amt
//                         else prj_prfm_m4_amt
//                     end as prj_prfm_m4_amt  : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 5
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 5
//                                  )
//                              )
//                              then 0
//                         when tc_prj_detail.prj_prfm_m5_amt  is not            null
//                              and to_integer(month)          >=                5
//                              then tc_prj_detail.prj_prfm_m5_amt
//                         else prj_prfm_m5_amt
//                     end as prj_prfm_m5_amt  : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 6
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 6
//                                  )
//                              )
//                              then 0
//                         when tc_prj_detail.prj_prfm_m6_amt  is not            null
//                              and to_integer(month)          >=                6
//                              then tc_prj_detail.prj_prfm_m6_amt
//                         else prj_prfm_m6_amt
//                     end as prj_prfm_m6_amt  : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 7
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 7
//                                  )
//                              )
//                              then 0
//                         when tc_prj_detail.prj_prfm_m7_amt  is not            null
//                              and to_integer(month)          >=                7
//                              then tc_prj_detail.prj_prfm_m7_amt
//                         else prj_prfm_m7_amt
//                     end as prj_prfm_m7_amt  : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 8
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 8
//                                  )
//                              )
//                              then 0
//                         when tc_prj_detail.prj_prfm_m8_amt  is not            null
//                              and to_integer(month)          >=                8
//                              then tc_prj_detail.prj_prfm_m8_amt
//                         else prj_prfm_m8_amt
//                     end as prj_prfm_m8_amt  : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 9
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 9
//                                  )
//                              )
//                              then 0
//                         when tc_prj_detail.prj_prfm_m9_amt  is not            null
//                              and to_integer(month)          >=                9
//                              then tc_prj_detail.prj_prfm_m9_amt
//                         else prj_prfm_m9_amt
//                     end as prj_prfm_m9_amt  : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 10
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 10
//                                  )
//                              )
//                              then 0
//                         when tc_prj_detail.prj_prfm_m10_amt is not            null
//                              and to_integer(month)          >=                10
//                              then tc_prj_detail.prj_prfm_m10_amt
//                         else prj_prfm_m10_amt
//                     end as prj_prfm_m10_amt : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 11
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 11
//                                  )
//                              )
//                              then 0
//                         when tc_prj_detail.prj_prfm_m11_amt is not            null
//                              and to_integer(month)          >=                11
//                              then tc_prj_detail.prj_prfm_m11_amt
//                         else prj_prfm_m11_amt
//                     end as prj_prfm_m11_amt : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 12
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 12
//                                  )
//                              )
//                              then 0
//                         when tc_prj_detail.prj_prfm_m12_amt is not            null
//                              and to_integer(month)          >=                12
//                              then tc_prj_detail.prj_prfm_m12_amt
//                         else prj_prfm_m12_amt
//                     end as prj_prfm_m12_amt : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 1
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 1
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.margin_m1_amt    is not            null
//                              and to_integer(month)          <                 1
//                              then os_prj_detail.margin_m1_amt
//                         when tc_prj_detail.prj_prfm_m1_amt  is not            null
//                              and to_integer(month)          >=                1
//                              then sale_m1_amt               -                 tc_prj_detail.prj_prfm_m1_amt
//                         else margin_m1_amt
//                     end as margin_m1_amt    : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 2
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 2
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.margin_m2_amt    is not            null
//                              and to_integer(month)          <                 2
//                              then os_prj_detail.margin_m2_amt
//                         when tc_prj_detail.prj_prfm_m2_amt  is not            null
//                              and to_integer(month)          >=                2
//                              then sale_m2_amt               -                 tc_prj_detail.prj_prfm_m2_amt
//                         else margin_m2_amt
//                     end as margin_m2_amt    : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 3
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 3
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.margin_m3_amt    is not            null
//                              and to_integer(month)          <                 3
//                              then os_prj_detail.margin_m3_amt
//                         when tc_prj_detail.prj_prfm_m3_amt  is not            null
//                              and to_integer(month)          >=                3
//                              then sale_m3_amt               -                 tc_prj_detail.prj_prfm_m3_amt
//                         else margin_m3_amt
//                     end as margin_m3_amt    : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 4
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 4
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.margin_m4_amt    is not            null
//                              and to_integer(month)          <                 4
//                              then os_prj_detail.margin_m4_amt
//                         when tc_prj_detail.prj_prfm_m4_amt  is not            null
//                              and to_integer(month)          >=                4
//                              then sale_m4_amt               -                 tc_prj_detail.prj_prfm_m4_amt
//                         else margin_m4_amt
//                     end as margin_m4_amt    : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 5
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 5
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.margin_m5_amt    is not            null
//                              and to_integer(month)          <                 5
//                              then os_prj_detail.margin_m5_amt
//                         when tc_prj_detail.prj_prfm_m5_amt  is not            null
//                              and to_integer(month)          >=                5
//                              then sale_m5_amt               -                 tc_prj_detail.prj_prfm_m5_amt
//                         else margin_m5_amt
//                     end as margin_m5_amt    : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 6
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 6
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.margin_m6_amt    is not            null
//                              and to_integer(month)          <                 6
//                              then os_prj_detail.margin_m6_amt
//                         when tc_prj_detail.prj_prfm_m6_amt  is not            null
//                              and to_integer(month)          >=                6
//                              then sale_m6_amt               -                 tc_prj_detail.prj_prfm_m6_amt
//                         else margin_m6_amt
//                     end as margin_m6_amt    : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 7
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 7
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.margin_m7_amt    is not            null
//                              and to_integer(month)          <                 7
//                              then os_prj_detail.margin_m7_amt
//                         when tc_prj_detail.prj_prfm_m7_amt  is not            null
//                              and to_integer(month)          >=                7
//                              then sale_m7_amt               -                 tc_prj_detail.prj_prfm_m7_amt
//                         else margin_m7_amt
//                     end as margin_m7_amt    : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 8
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 8
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.margin_m8_amt    is not            null
//                              and to_integer(month)          <                 8
//                              then os_prj_detail.margin_m8_amt
//                         when tc_prj_detail.prj_prfm_m8_amt  is not            null
//                              and to_integer(month)          >=                8
//                              then sale_m8_amt               -                 tc_prj_detail.prj_prfm_m8_amt
//                         else margin_m8_amt
//                     end as margin_m8_amt    : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 9
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 9
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.margin_m9_amt    is not            null
//                              and to_integer(month)          <                 9
//                              then os_prj_detail.margin_m9_amt
//                         when tc_prj_detail.prj_prfm_m9_amt  is not            null
//                              and to_integer(month)          >=                9
//                              then sale_m9_amt               -                 tc_prj_detail.prj_prfm_m9_amt
//                         else margin_m9_amt
//                     end as margin_m9_amt    : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 10
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 10
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.margin_m10_amt   is not            null
//                              and to_integer(month)          <                 10
//                              then os_prj_detail.margin_m10_amt
//                         when tc_prj_detail.prj_prfm_m10_amt is not            null
//                              and to_integer(month)          >=                10
//                              then sale_m10_amt              -                 tc_prj_detail.prj_prfm_m10_amt
//                         else margin_m10_amt
//                     end as margin_m10_amt   : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 11
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 11
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.margin_m11_amt   is not            null
//                              and to_integer(month)          <                 11
//                              then os_prj_detail.margin_m11_amt
//                         when tc_prj_detail.prj_prfm_m11_amt is not            null
//                              and to_integer(month)          >=                11
//                              then sale_m11_amt              -                 tc_prj_detail.prj_prfm_m11_amt
//                         else margin_m11_amt
//                     end as margin_m11_amt   : Decimal(18, 2),
//                     case
//                         when prj_detail.ver                 =                 pl.ver
//                              and (
//                                  (
//                                      prj_detail.exclude_actual_yn =  true
//                                      and to_integer(month)        >= 12
//                                  )
//                                  or (
//                                      prj_detail.exclude_forecast_yn = true
//                                      and to_integer(month)          < 12
//                                  )
//                              )
//                              then 0
//                         when os_prj_detail.margin_m12_amt   is not            null
//                              and to_integer(month)          <                 12
//                              then os_prj_detail.margin_m12_amt
//                         when tc_prj_detail.prj_prfm_m12_amt is not            null
//                              and to_integer(month)          >=                12
//                              then sale_m12_amt              -                 tc_prj_detail.prj_prfm_m12_amt
//                         else margin_m12_amt
//                     end as margin_m12_amt   : Decimal(18, 2)
//                 from pl_wideview as pl
//                 where
//                     pl.ver_detail.tag in (
//                         'C', 'Y', 'P'
//                     )
//             )
//         )
//         where
//             (
//                     src_type         =  'E'
//                 and erp_exclude_flag =  false
//             )
//             or      src_type         <> 'E'
//     );
