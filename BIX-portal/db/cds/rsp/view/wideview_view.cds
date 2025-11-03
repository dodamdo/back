using sga.expense_co_view as sga_expense_co_view from '../../sga/view/expense_co_view';
using rsp.org_b_labor_view as rsp_org_b_labor_view from '../../rsp/view/org_b_labor_view';
using rsp.org_mm_view as rsp_org_mm_view from '../../rsp/view/org_mm_view';
using rsp.opp_labor_view as rsp_opp_labor_view from '../../rsp/view/opp_labor_view';
using rsp.org_total_labor_view as rsp_org_total_labor_view from '../../rsp/view/org_total_labor_view';
using common.org_full_level_view as common_org_full_level_view from '../../common/view/org_full_level_view';
using common.org_type as common_org_type from '../../common/org_type';

namespace rsp;

/**
 * 조직별 인건비 장판지 데이터
 *
 * 모든 인건비 관련 테이블을 조직(CCORG_CD) 단위로 묶어놓은 장판지 뷰
 *
 * [조직별 총 인건비] RSP_ORG_TOTAL_LABOR_VIEW [ERP] <br/>
 * [조직별 프로젝트 투입 인건비] RSP_ORG_LABOR_VIEW (RSP_PJR_LABOR 프로젝트 투입 인건비의 조직별 집계) [PROMIS] <br/>
 * [위임 경비 중 종업원급여/IB배부금] SGA_EXPENSE_CO - gl_account = '702202' '702201'(실적월 only) [수기] <br/>
 * [조직별 계획 인건비] RSP_ORG_MM_VIEW [PROMIS] <br/>
 * [사업기회, 조직별 미확보 인건비] RSP_OPP_LABOR_VIEW [SFDC] <br/>
 */
view wideview_view as
          select from (
               select
                    case
                         when sga_labor.ver      is not null
                              then sga_labor.ver
                         when org_mm.ver         is not null
                              then org_mm.ver
                         when opp.ver            is not null
                              then opp.ver
                    end as ver,
                    case
                         when sga_labor.year     is not null
                              then sga_labor.year
                         when org_mm.year        is not null
                              then org_mm.year
                         when opp.year           is not null
                              then opp.year
                    end as year,
                    case
                         when sga_labor.month    is not null
                              then sga_labor.month
                         when org_mm.month       is not null
                              and org_mm.month   =      '12'
                              and substr(
                                   org_mm.ver, 6, 2
                              )                  =      '13'
                              then '13'
                         when org_mm.month       is not null
                              then org_mm.month
                         when opp.month          is not null
                              and opp.month      =      '12'
                              and substr(
                                   opp.ver, 6, 2
                              )                  =      '13'
                              then '13'
                         when opp.month          is not null
                              then opp.month
                    end as month,
                    case
                         when sga_labor.ccorg_cd is not null
                              then sga_labor.ccorg_cd
                         when org_mm.ccorg_cd    is not null
                              then org_mm.ccorg_cd
                         when opp.ccorg_cd       is not null
                              then opp.ccorg_cd
                    end as ccorg_cd,
                    ifnull(
                         total_m1_amt, 0
                    )   as total_m1_amt,
                    ifnull(
                         total_m2_amt, 0
                    )   as total_m2_amt,
                    ifnull(
                         total_m3_amt, 0
                    )   as total_m3_amt,
                    ifnull(
                         total_m4_amt, 0
                    )   as total_m4_amt,
                    ifnull(
                         total_m5_amt, 0
                    )   as total_m5_amt,
                    ifnull(
                         total_m6_amt, 0
                    )   as total_m6_amt,
                    ifnull(
                         total_m7_amt, 0
                    )   as total_m7_amt,
                    ifnull(
                         total_m8_amt, 0
                    )   as total_m8_amt,
                    ifnull(
                         total_m9_amt, 0
                    )   as total_m9_amt,
                    ifnull(
                         total_m10_amt, 0
                    )   as total_m10_amt,
                    ifnull(
                         total_m11_amt, 0
                    )   as total_m11_amt,
                    ifnull(
                         total_m12_amt, 0
                    )   as total_m12_amt,
                    ifnull(
                         rohc_labor_m1_amt, 0
                    )   as rohc_labor_m1_amt,
                    ifnull(
                         rohc_labor_m2_amt, 0
                    )   as rohc_labor_m2_amt,
                    ifnull(
                         rohc_labor_m3_amt, 0
                    )   as rohc_labor_m3_amt,
                    ifnull(
                         rohc_labor_m4_amt, 0
                    )   as rohc_labor_m4_amt,
                    ifnull(
                         rohc_labor_m5_amt, 0
                    )   as rohc_labor_m5_amt,
                    ifnull(
                         rohc_labor_m6_amt, 0
                    )   as rohc_labor_m6_amt,
                    ifnull(
                         rohc_labor_m7_amt, 0
                    )   as rohc_labor_m7_amt,
                    ifnull(
                         rohc_labor_m8_amt, 0
                    )   as rohc_labor_m8_amt,
                    ifnull(
                         rohc_labor_m9_amt, 0
                    )   as rohc_labor_m9_amt,
                    ifnull(
                         rohc_labor_m10_amt, 0
                    )   as rohc_labor_m10_amt,
                    ifnull(
                         rohc_labor_m11_amt, 0
                    )   as rohc_labor_m11_amt,
                    ifnull(
                         rohc_labor_m12_amt, 0
                    )   as rohc_labor_m12_amt,
                    ifnull(
                         total_m1_emp, 0
                    )   as total_m1_emp,
                    ifnull(
                         total_m2_emp, 0
                    )   as total_m2_emp,
                    ifnull(
                         total_m3_emp, 0
                    )   as total_m3_emp,
                    ifnull(
                         total_m4_emp, 0
                    )   as total_m4_emp,
                    ifnull(
                         total_m5_emp, 0
                    )   as total_m5_emp,
                    ifnull(
                         total_m6_emp, 0
                    )   as total_m6_emp,
                    ifnull(
                         total_m7_emp, 0
                    )   as total_m7_emp,
                    ifnull(
                         total_m8_emp, 0
                    )   as total_m8_emp,
                    ifnull(
                         total_m9_emp, 0
                    )   as total_m9_emp,
                    ifnull(
                         total_m10_emp, 0
                    )   as total_m10_emp,
                    ifnull(
                         total_m11_emp, 0
                    )   as total_m11_emp,
                    ifnull(
                         total_m12_emp, 0
                    )   as total_m12_emp,
                    ifnull(
                         avg_m1_amt, 0
                    )   as avg_m1_amt,
                    ifnull(
                         avg_m2_amt, 0
                    )   as avg_m2_amt,
                    ifnull(
                         avg_m3_amt, 0
                    )   as avg_m3_amt,
                    ifnull(
                         avg_m4_amt, 0
                    )   as avg_m4_amt,
                    ifnull(
                         avg_m5_amt, 0
                    )   as avg_m5_amt,
                    ifnull(
                         avg_m6_amt, 0
                    )   as avg_m6_amt,
                    ifnull(
                         avg_m7_amt, 0
                    )   as avg_m7_amt,
                    ifnull(
                         avg_m8_amt, 0
                    )   as avg_m8_amt,
                    ifnull(
                         avg_m9_amt, 0
                    )   as avg_m9_amt,
                    ifnull(
                         avg_m10_amt, 0
                    )   as avg_m10_amt,
                    ifnull(
                         avg_m11_amt, 0
                    )   as avg_m11_amt,
                    ifnull(
                         avg_m12_amt, 0
                    )   as avg_m12_amt,
                    ifnull(
                         bill_m1_amt, 0
                    )   as bill_m1_amt,
                    ifnull(
                         bill_m2_amt, 0
                    )   as bill_m2_amt,
                    ifnull(
                         bill_m3_amt, 0
                    )   as bill_m3_amt,
                    ifnull(
                         bill_m4_amt, 0
                    )   as bill_m4_amt,
                    ifnull(
                         bill_m5_amt, 0
                    )   as bill_m5_amt,
                    ifnull(
                         bill_m6_amt, 0
                    )   as bill_m6_amt,
                    ifnull(
                         bill_m7_amt, 0
                    )   as bill_m7_amt,
                    ifnull(
                         bill_m8_amt, 0
                    )   as bill_m8_amt,
                    ifnull(
                         bill_m9_amt, 0
                    )   as bill_m9_amt,
                    ifnull(
                         bill_m10_amt, 0
                    )   as bill_m10_amt,
                    ifnull(
                         bill_m11_amt, 0
                    )   as bill_m11_amt,
                    ifnull(
                         bill_m12_amt, 0
                    )   as bill_m12_amt,
                    ifnull(
                         indirect_cost_m1, 0
                    )   as indirect_cost_m1,
                    ifnull(
                         indirect_cost_m2, 0
                    )   as indirect_cost_m2,
                    ifnull(
                         indirect_cost_m3, 0
                    )   as indirect_cost_m3,
                    ifnull(
                         indirect_cost_m4, 0
                    )   as indirect_cost_m4,
                    ifnull(
                         indirect_cost_m5, 0
                    )   as indirect_cost_m5,
                    ifnull(
                         indirect_cost_m6, 0
                    )   as indirect_cost_m6,
                    ifnull(
                         indirect_cost_m7, 0
                    )   as indirect_cost_m7,
                    ifnull(
                         indirect_cost_m8, 0
                    )   as indirect_cost_m8,
                    ifnull(
                         indirect_cost_m9, 0
                    )   as indirect_cost_m9,
                    ifnull(
                         indirect_cost_m10, 0
                    )   as indirect_cost_m10,
                    ifnull(
                         indirect_cost_m11, 0
                    )   as indirect_cost_m11,
                    ifnull(
                         indirect_cost_m12, 0
                    )   as indirect_cost_m12,
                    ifnull(
                         co_m1_amt, 0
                    )   as co_m1_amt,
                    ifnull(
                         co_m2_amt, 0
                    )   as co_m2_amt,
                    ifnull(
                         co_m3_amt, 0
                    )   as co_m3_amt,
                    ifnull(
                         co_m4_amt, 0
                    )   as co_m4_amt,
                    ifnull(
                         co_m5_amt, 0
                    )   as co_m5_amt,
                    ifnull(
                         co_m6_amt, 0
                    )   as co_m6_amt,
                    ifnull(
                         co_m7_amt, 0
                    )   as co_m7_amt,
                    ifnull(
                         co_m8_amt, 0
                    )   as co_m8_amt,
                    ifnull(
                         co_m9_amt, 0
                    )   as co_m9_amt,
                    ifnull(
                         co_m10_amt, 0
                    )   as co_m10_amt,
                    ifnull(
                         co_m11_amt, 0
                    )   as co_m11_amt,
                    ifnull(
                         co_m12_amt, 0
                    )   as co_m12_amt,
                    ifnull(
                         bun_mm_m1_amt, 0
                    )   as bun_mm_m1_amt,
                    ifnull(
                         bun_mm_m2_amt, 0
                    )   as bun_mm_m2_amt,
                    ifnull(
                         bun_mm_m3_amt, 0
                    )   as bun_mm_m3_amt,
                    ifnull(
                         bun_mm_m4_amt, 0
                    )   as bun_mm_m4_amt,
                    ifnull(
                         bun_mm_m5_amt, 0
                    )   as bun_mm_m5_amt,
                    ifnull(
                         bun_mm_m6_amt, 0
                    )   as bun_mm_m6_amt,
                    ifnull(
                         bun_mm_m7_amt, 0
                    )   as bun_mm_m7_amt,
                    ifnull(
                         bun_mm_m8_amt, 0
                    )   as bun_mm_m8_amt,
                    ifnull(
                         bun_mm_m9_amt, 0
                    )   as bun_mm_m9_amt,
                    ifnull(
                         bun_mm_m10_amt, 0
                    )   as bun_mm_m10_amt,
                    ifnull(
                         bun_mm_m11_amt, 0
                    )   as bun_mm_m11_amt,
                    ifnull(
                         bun_mm_m12_amt, 0
                    )   as bun_mm_m12_amt,
                    ifnull(
                         bun_secured_mm_m1_amt, 0
                    )   as bun_secured_mm_m1_amt,
                    ifnull(
                         bun_secured_mm_m2_amt, 0
                    )   as bun_secured_mm_m2_amt,
                    ifnull(
                         bun_secured_mm_m3_amt, 0
                    )   as bun_secured_mm_m3_amt,
                    ifnull(
                         bun_secured_mm_m4_amt, 0
                    )   as bun_secured_mm_m4_amt,
                    ifnull(
                         bun_secured_mm_m5_amt, 0
                    )   as bun_secured_mm_m5_amt,
                    ifnull(
                         bun_secured_mm_m6_amt, 0
                    )   as bun_secured_mm_m6_amt,
                    ifnull(
                         bun_secured_mm_m7_amt, 0
                    )   as bun_secured_mm_m7_amt,
                    ifnull(
                         bun_secured_mm_m8_amt, 0
                    )   as bun_secured_mm_m8_amt,
                    ifnull(
                         bun_secured_mm_m9_amt, 0
                    )   as bun_secured_mm_m9_amt,
                    ifnull(
                         bun_secured_mm_m10_amt, 0
                    )   as bun_secured_mm_m10_amt,
                    ifnull(
                         bun_secured_mm_m11_amt, 0
                    )   as bun_secured_mm_m11_amt,
                    ifnull(
                         bun_secured_mm_m12_amt, 0
                    )   as bun_secured_mm_m12_amt,
                    ifnull(
                         bun_unsecured_mm_m1_amt, 0
                    )   as bun_unsecured_mm_m1_amt,
                    ifnull(
                         bun_unsecured_mm_m2_amt, 0
                    )   as bun_unsecured_mm_m2_amt,
                    ifnull(
                         bun_unsecured_mm_m3_amt, 0
                    )   as bun_unsecured_mm_m3_amt,
                    ifnull(
                         bun_unsecured_mm_m4_amt, 0
                    )   as bun_unsecured_mm_m4_amt,
                    ifnull(
                         bun_unsecured_mm_m5_amt, 0
                    )   as bun_unsecured_mm_m5_amt,
                    ifnull(
                         bun_unsecured_mm_m6_amt, 0
                    )   as bun_unsecured_mm_m6_amt,
                    ifnull(
                         bun_unsecured_mm_m7_amt, 0
                    )   as bun_unsecured_mm_m7_amt,
                    ifnull(
                         bun_unsecured_mm_m8_amt, 0
                    )   as bun_unsecured_mm_m8_amt,
                    ifnull(
                         bun_unsecured_mm_m9_amt, 0
                    )   as bun_unsecured_mm_m9_amt,
                    ifnull(
                         bun_unsecured_mm_m10_amt, 0
                    )   as bun_unsecured_mm_m10_amt,
                    ifnull(
                         bun_unsecured_mm_m11_amt, 0
                    )   as bun_unsecured_mm_m11_amt,
                    ifnull(
                         bun_unsecured_mm_m12_amt, 0
                    )   as bun_unsecured_mm_m12_amt,
                    ifnull(
                         bun_secured_mm_amt_sum, 0
                    )   as bun_secured_mm_amt_sum,
                    ifnull(
                         bun_unsecured_mm_amt_sum, 0
                    )   as bun_unsecured_mm_amt_sum,
                    ifnull(
                         bun_mm_amt_sum, 0
                    )   as bun_mm_amt_sum,
                    ifnull(
                         b_mm_m1_amt, 0
                    )   as b_mm_m1_amt,
                    ifnull(
                         b_mm_m2_amt, 0
                    )   as b_mm_m2_amt,
                    ifnull(
                         b_mm_m3_amt, 0
                    )   as b_mm_m3_amt,
                    ifnull(
                         b_mm_m4_amt, 0
                    )   as b_mm_m4_amt,
                    ifnull(
                         b_mm_m5_amt, 0
                    )   as b_mm_m5_amt,
                    ifnull(
                         b_mm_m6_amt, 0
                    )   as b_mm_m6_amt,
                    ifnull(
                         b_mm_m7_amt, 0
                    )   as b_mm_m7_amt,
                    ifnull(
                         b_mm_m8_amt, 0
                    )   as b_mm_m8_amt,
                    ifnull(
                         b_mm_m9_amt, 0
                    )   as b_mm_m9_amt,
                    ifnull(
                         b_mm_m10_amt, 0
                    )   as b_mm_m10_amt,
                    ifnull(
                         b_mm_m11_amt, 0
                    )   as b_mm_m11_amt,
                    ifnull(
                         b_mm_m12_amt, 0
                    )   as b_mm_m12_amt,

                    ifnull(
                         b_secured_mm_m1_amt, 0
                    )   as b_secured_mm_m1_amt,
                    ifnull(
                         b_secured_mm_m2_amt, 0
                    )   as b_secured_mm_m2_amt,
                    ifnull(
                         b_secured_mm_m3_amt, 0
                    )   as b_secured_mm_m3_amt,
                    ifnull(
                         b_secured_mm_m4_amt, 0
                    )   as b_secured_mm_m4_amt,
                    ifnull(
                         b_secured_mm_m5_amt, 0
                    )   as b_secured_mm_m5_amt,
                    ifnull(
                         b_secured_mm_m6_amt, 0
                    )   as b_secured_mm_m6_amt,
                    ifnull(
                         b_secured_mm_m7_amt, 0
                    )   as b_secured_mm_m7_amt,
                    ifnull(
                         b_secured_mm_m8_amt, 0
                    )   as b_secured_mm_m8_amt,
                    ifnull(
                         b_secured_mm_m9_amt, 0
                    )   as b_secured_mm_m9_amt,
                    ifnull(
                         b_secured_mm_m10_amt, 0
                    )   as b_secured_mm_m10_amt,
                    ifnull(
                         b_secured_mm_m11_amt, 0
                    )   as b_secured_mm_m11_amt,
                    ifnull(
                         b_secured_mm_m12_amt, 0
                    )   as b_secured_mm_m12_amt,
                    ifnull(
                         b_unsecured_mm_m1_amt, 0
                    )   as b_unsecured_mm_m1_amt,
                    ifnull(
                         b_unsecured_mm_m2_amt, 0
                    )   as b_unsecured_mm_m2_amt,
                    ifnull(
                         b_unsecured_mm_m3_amt, 0
                    )   as b_unsecured_mm_m3_amt,
                    ifnull(
                         b_unsecured_mm_m4_amt, 0
                    )   as b_unsecured_mm_m4_amt,
                    ifnull(
                         b_unsecured_mm_m5_amt, 0
                    )   as b_unsecured_mm_m5_amt,
                    ifnull(
                         b_unsecured_mm_m6_amt, 0
                    )   as b_unsecured_mm_m6_amt,
                    ifnull(
                         b_unsecured_mm_m7_amt, 0
                    )   as b_unsecured_mm_m7_amt,
                    ifnull(
                         b_unsecured_mm_m8_amt, 0
                    )   as b_unsecured_mm_m8_amt,
                    ifnull(
                         b_unsecured_mm_m9_amt, 0
                    )   as b_unsecured_mm_m9_amt,
                    ifnull(
                         b_unsecured_mm_m10_amt, 0
                    )   as b_unsecured_mm_m10_amt,
                    ifnull(
                         b_unsecured_mm_m11_amt, 0
                    )   as b_unsecured_mm_m11_amt,
                    ifnull(
                         b_unsecured_mm_m12_amt, 0
                    )   as b_unsecured_mm_m12_amt,
                    ifnull(
                         b_secured_mm_amt_sum, 0
                    )   as b_secured_mm_amt_sum,
                    ifnull(
                         b_unsecured_mm_amt_sum, 0
                    )   as b_unsecured_mm_amt_sum,
                    ifnull(
                         b_mm_amt_sum, 0
                    )   as b_mm_amt_sum,
                    ifnull(
                         opp_factor, 0
                    )   as opp_factor,
                    ifnull(
                         opp_m1_amt, 0
                    )   as opp_m1_amt,
                    ifnull(
                         opp_m2_amt, 0
                    )   as opp_m2_amt,
                    ifnull(
                         opp_m3_amt, 0
                    )   as opp_m3_amt,
                    ifnull(
                         opp_m4_amt, 0
                    )   as opp_m4_amt,
                    ifnull(
                         opp_m5_amt, 0
                    )   as opp_m5_amt,
                    ifnull(
                         opp_m6_amt, 0
                    )   as opp_m6_amt,
                    ifnull(
                         opp_m7_amt, 0
                    )   as opp_m7_amt,
                    ifnull(
                         opp_m8_amt, 0
                    )   as opp_m8_amt,
                    ifnull(
                         opp_m9_amt, 0
                    )   as opp_m9_amt,
                    ifnull(
                         opp_m10_amt, 0
                    )   as opp_m10_amt,
                    ifnull(
                         opp_m11_amt, 0
                    )   as opp_m11_amt,
                    ifnull(
                         opp_m12_amt, 0
                    )   as opp_m12_amt,
                    ifnull(
                         opp_year_amt, 0
                    )   as opp_year_amt,
                    ifnull(
                         est_avg_year_amt, 0
                    )   as est_avg_year_amt,
                    ifnull(
                         est_total_year_emp, 0
                    )   as est_total_year_emp,
                    ifnull(
                         est_total_year_amt, 0
                    )   as est_total_year_amt,
                    ifnull(
                         total_year_emp, 0
                    )   as total_year_emp,
                    ifnull(
                         total_year_amt, 0
                    )   as total_year_amt,
                    ifnull(
                         avg_year_amt, 0
                    )   as avg_year_amt,
                    ifnull(
                         bill_year_amt, 0
                    )   as bill_year_amt,
                    ifnull(
                         indirect_cost_year, 0
                    )   as indirect_cost_year,
                    ifnull(
                         co_year_amt, 0
                    )   as co_year_amt,
                    org.is_delivery,
                    ifnull(
                         org.is_total_cc, org_type.is_total_cc
                    )   as is_total_cc : Boolean,
                    org.org_id,
                    org.org_ccorg_cd,
                    org.org_order,
                    org.org_parent,
                    org.org_name,
                    org.org_tp,
                    org.lv1_id,
                    org.lv1_name,
                    org.lv1_ccorg_cd,
                    org.lv2_id,
                    org.lv2_name,
                    org.lv2_ccorg_cd,
                    org.lv3_id,
                    org.lv3_name,
                    org.lv3_ccorg_cd,
                    org.div_id,
                    org.div_name,
                    org.div_ccorg_cd,
                    org.hdqt_id,
                    org.hdqt_name,
                    org.hdqt_ccorg_cd,
                    org.team_id,
                    org.team_name,
                    org.team_ccorg_cd
               from (
                    select
                         case
                              when total_labor.ver      is not null
                                   then total_labor.ver
                              when org_b.ver            is not null
                                   then org_b.ver
                              when co.ver               is not null
                                   then co.ver
                         end                                                                                                                                                                                                                                  as ver,
                         case
                              when total_labor.year     is not null
                                   then total_labor.year
                              when org_b.year           is not null
                                   then org_b.year
                              when co.year              is not null
                                   then co.year
                         end                                                                                                                                                                                                                                  as year,
                         case
                              when total_labor.month    is not null
                                   then total_labor.month
                              when org_b.month          is not null
                                   and org_b.month      =      '12'
                                   and substr(
                                        org_b.ver, 6, 2
                                   )                    =      '13'
                                   then '13'
                              when org_b.month          is not null
                                   then org_b.month
                              when co.month             is not null
                                   then co.month
                         end                                                                                                                                                                                                                                  as month,
                         case
                              when total_labor.ccorg_cd is not null
                                   then total_labor.ccorg_cd
                              when org_b.ccorg_cd       is not null
                                   then org_b.ccorg_cd
                              when co.ccorg_cd          is not null
                                   then co.ccorg_cd
                         end                                                                                                                                                                                                                                  as ccorg_cd,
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
                         bill_m1_amt,
                         bill_m2_amt,
                         bill_m3_amt,
                         bill_m4_amt,
                         bill_m5_amt,
                         bill_m6_amt,
                         bill_m7_amt,
                         bill_m8_amt,
                         bill_m9_amt,
                         bill_m10_amt,
                         bill_m11_amt,
                         bill_m12_amt,
                         indirect_cost_m1,
                         indirect_cost_m2,
                         indirect_cost_m3,
                         indirect_cost_m4,
                         indirect_cost_m5,
                         indirect_cost_m6,
                         indirect_cost_m7,
                         indirect_cost_m8,
                         indirect_cost_m9,
                         indirect_cost_m10,
                         indirect_cost_m11,
                         indirect_cost_m12,
                         co_m1_amt,
                         co_m2_amt,
                         co_m3_amt,
                         co_m4_amt,
                         co_m5_amt,
                         co_m6_amt,
                         co_m7_amt,
                         co_m8_amt,
                         co_m9_amt,
                         co_m10_amt,
                         co_m11_amt,
                         co_m12_amt,
                         est_avg_year_amt,
                         est_total_year_emp,
                         est_total_year_amt,
                         total_year_emp,
                         total_year_amt,
                         avg_year_amt,
                         bill_m1_amt + bill_m2_amt + bill_m3_amt + bill_m4_amt + bill_m5_amt + bill_m6_amt + bill_m7_amt + bill_m8_amt + bill_m9_amt + bill_m10_amt + bill_m11_amt + bill_m12_amt                                                             as bill_year_amt      : Decimal(18, 2),
                         indirect_cost_m1 + indirect_cost_m2 + indirect_cost_m3 + indirect_cost_m4 + indirect_cost_m5 + indirect_cost_m6 + indirect_cost_m7 + indirect_cost_m8 + indirect_cost_m9 + indirect_cost_m10 + indirect_cost_m11 + indirect_cost_m12 as indirect_cost_year : Decimal(18, 2),
                         co_year_amt
                    from rsp_org_total_labor_view as total_labor
                    full outer join rsp_org_b_labor_view as org_b
                         on  total_labor.ver             = org_b.ver
                         and total_labor.year            = org_b.year
                         and case
                                  when total_labor.month = '13'
                                       then '12'
                                  else total_labor.month
                             end = org_b.month
                         and total_labor.ccorg_cd        = org_b.ccorg_cd
                    full outer join (
                         select
                              ver,
                              year,
                              month,
                              ccorg_cd,
                              gl_account,
                              commitment_item,
                              sum(co_m1_amt)                                                                                                                                        as co_m1_amt,
                              sum(co_m2_amt)                                                                                                                                        as co_m2_amt,
                              sum(co_m3_amt)                                                                                                                                        as co_m3_amt,
                              sum(co_m4_amt)                                                                                                                                        as co_m4_amt,
                              sum(co_m5_amt)                                                                                                                                        as co_m5_amt,
                              sum(co_m6_amt)                                                                                                                                        as co_m6_amt,
                              sum(co_m7_amt)                                                                                                                                        as co_m7_amt,
                              sum(co_m8_amt)                                                                                                                                        as co_m8_amt,
                              sum(co_m9_amt)                                                                                                                                        as co_m9_amt,
                              sum(co_m10_amt)                                                                                                                                       as co_m10_amt,
                              sum(co_m11_amt)                                                                                                                                       as co_m11_amt,
                              sum(co_m12_amt)                                                                                                                                       as co_m12_amt,
                              sum(co_m1_amt + co_m2_amt + co_m3_amt + co_m4_amt + co_m5_amt + co_m6_amt + co_m7_amt + co_m8_amt + co_m9_amt + co_m10_amt + co_m11_amt + co_m12_amt) as co_year_amt
                         from (
                              select
                                   ver,
                                   year,
                                   month,
                                   ccorg_cd,
                                   gl_account,
                                   commitment_item,
                                   co_m1_amt,
                                   co_m2_amt,
                                   co_m3_amt,
                                   co_m4_amt,
                                   co_m5_amt,
                                   co_m6_amt,
                                   co_m7_amt,
                                   co_m8_amt,
                                   co_m9_amt,
                                   co_m10_amt,
                                   co_m11_amt,
                                   co_m12_amt
                              from sga_expense_co_view
                              where
                                   gl_account = '702202'

                         union all

                              // 702201, 702202를 IB 배부금이라는 항목으로 통합해서 관리하기 위해 702201을 702202로 같이 관리함
                              select
                                   ver,
                                   year,
                                   month,
                                   ccorg_cd,
                                   '702202' as gl_account,
                                   commitment_item,
                                   case
                                        when gl_account            =  '702201'
                                             and to_integer(month) >= 1
                                             then co_m1_amt
                                        else 0
                                   end      as co_m1_amt,
                                   case
                                        when gl_account            =  '702201'
                                             and to_integer(month) >= 2
                                             then co_m2_amt
                                        else 0
                                   end      as co_m2_amt,
                                   case
                                        when gl_account            =  '702201'
                                             and to_integer(month) >= 3
                                             then co_m3_amt
                                        else 0
                                   end      as co_m3_amt,
                                   case
                                        when gl_account            =  '702201'
                                             and to_integer(month) >= 4
                                             then co_m4_amt
                                        else 0
                                   end      as co_m4_amt,
                                   case
                                        when gl_account            =  '702201'
                                             and to_integer(month) >= 5
                                             then co_m5_amt
                                        else 0
                                   end      as co_m5_amt,
                                   case
                                        when gl_account            =  '702201'
                                             and to_integer(month) >= 6
                                             then co_m6_amt
                                        else 0
                                   end      as co_m6_amt,
                                   case
                                        when gl_account            =  '702201'
                                             and to_integer(month) >= 7
                                             then co_m7_amt
                                        else 0
                                   end      as co_m7_amt,
                                   case
                                        when gl_account            =  '702201'
                                             and to_integer(month) >= 8
                                             then co_m8_amt
                                        else 0
                                   end      as co_m8_amt,
                                   case
                                        when gl_account            =  '702201'
                                             and to_integer(month) >= 9
                                             then co_m9_amt
                                        else 0
                                   end      as co_m9_amt,
                                   case
                                        when gl_account            =  '702201'
                                             and to_integer(month) >= 10
                                             then co_m10_amt
                                        else 0
                                   end      as co_m10_amt,
                                   case
                                        when gl_account            =  '702201'
                                             and to_integer(month) >= 11
                                             then co_m11_amt
                                        else 0
                                   end      as co_m11_amt,
                                   case
                                        when gl_account            =  '702201'
                                             and to_integer(month) >= 12
                                             then co_m12_amt
                                        else 0
                                   end      as co_m12_amt
                              from sga_expense_co_view
                              where
                                   gl_account = '702201'
                         )
                         group by
                              ver,
                              year,
                              month,
                              ccorg_cd,
                              gl_account,
                              commitment_item
                    ) as co
                         on (
                                  total_labor.ver      = co.ver
                              and total_labor.year     = co.year
                              and total_labor.month    = co.month
                              and total_labor.ccorg_cd = co.ccorg_cd
                              and co.gl_account        = '702202'
                         )
                         or (
                                  org_b.ver            = co.ver
                              and org_b.year           = co.year
                              and org_b.month          = case
                                                              when co.month = '13'
                                                                   then '12'
                                                              else co.month
                                                         end
                              and org_b.ccorg_cd       = co.ccorg_cd
                              and co.gl_account        = '702202'
                         )
                    where
                            co.gl_account =  '702202'
                         or co.gl_account is null
               ) as sga_labor
               full outer join (
                    select
                         ver,
                         year,
                         month,
                         ccorg_cd,
                         sum(mm_m1_amt)            as bun_mm_m1_amt,
                         sum(mm_m2_amt)            as bun_mm_m2_amt,
                         sum(mm_m3_amt)            as bun_mm_m3_amt,
                         sum(mm_m4_amt)            as bun_mm_m4_amt,
                         sum(mm_m5_amt)            as bun_mm_m5_amt,
                         sum(mm_m6_amt)            as bun_mm_m6_amt,
                         sum(mm_m7_amt)            as bun_mm_m7_amt,
                         sum(mm_m8_amt)            as bun_mm_m8_amt,
                         sum(mm_m9_amt)            as bun_mm_m9_amt,
                         sum(mm_m10_amt)           as bun_mm_m10_amt,
                         sum(mm_m11_amt)           as bun_mm_m11_amt,
                         sum(mm_m12_amt)           as bun_mm_m12_amt,
                         sum(secured_mm_m1_amt)    as bun_secured_mm_m1_amt,
                         sum(secured_mm_m2_amt)    as bun_secured_mm_m2_amt,
                         sum(secured_mm_m3_amt)    as bun_secured_mm_m3_amt,
                         sum(secured_mm_m4_amt)    as bun_secured_mm_m4_amt,
                         sum(secured_mm_m5_amt)    as bun_secured_mm_m5_amt,
                         sum(secured_mm_m6_amt)    as bun_secured_mm_m6_amt,
                         sum(secured_mm_m7_amt)    as bun_secured_mm_m7_amt,
                         sum(secured_mm_m8_amt)    as bun_secured_mm_m8_amt,
                         sum(secured_mm_m9_amt)    as bun_secured_mm_m9_amt,
                         sum(secured_mm_m10_amt)   as bun_secured_mm_m10_amt,
                         sum(secured_mm_m11_amt)   as bun_secured_mm_m11_amt,
                         sum(secured_mm_m12_amt)   as bun_secured_mm_m12_amt,
                         sum(unsecured_mm_m1_amt)  as bun_unsecured_mm_m1_amt,
                         sum(unsecured_mm_m2_amt)  as bun_unsecured_mm_m2_amt,
                         sum(unsecured_mm_m3_amt)  as bun_unsecured_mm_m3_amt,
                         sum(unsecured_mm_m4_amt)  as bun_unsecured_mm_m4_amt,
                         sum(unsecured_mm_m5_amt)  as bun_unsecured_mm_m5_amt,
                         sum(unsecured_mm_m6_amt)  as bun_unsecured_mm_m6_amt,
                         sum(unsecured_mm_m7_amt)  as bun_unsecured_mm_m7_amt,
                         sum(unsecured_mm_m8_amt)  as bun_unsecured_mm_m8_amt,
                         sum(unsecured_mm_m9_amt)  as bun_unsecured_mm_m9_amt,
                         sum(unsecured_mm_m10_amt) as bun_unsecured_mm_m10_amt,
                         sum(unsecured_mm_m11_amt) as bun_unsecured_mm_m11_amt,
                         sum(unsecured_mm_m12_amt) as bun_unsecured_mm_m12_amt,
                         sum(secured_mm_amt_sum)   as bun_secured_mm_amt_sum,
                         sum(unsecured_mm_amt_sum) as bun_unsecured_mm_amt_sum,
                         sum(mm_amt_sum)           as bun_mm_amt_sum
                    from rsp_org_mm_view
                    group by
                         ver,
                         year,
                         month,
                         ccorg_cd
               ) as org_mm
                    on (
                             sga_labor.ver             = org_mm.ver
                         and sga_labor.year            = org_mm.year
                         and case
                                  when sga_labor.month = '13'
                                       then '12'
                                  else sga_labor.month
                             end = org_mm.month
                         and sga_labor.ccorg_cd        = org_mm.ccorg_cd
                    )
               full outer join (
                    select
                         ver,
                         year,
                         month,
                         ccorg_cd,
                         sum(mm_m1_amt)            as b_mm_m1_amt,
                         sum(mm_m2_amt)            as b_mm_m2_amt,
                         sum(mm_m3_amt)            as b_mm_m3_amt,
                         sum(mm_m4_amt)            as b_mm_m4_amt,
                         sum(mm_m5_amt)            as b_mm_m5_amt,
                         sum(mm_m6_amt)            as b_mm_m6_amt,
                         sum(mm_m7_amt)            as b_mm_m7_amt,
                         sum(mm_m8_amt)            as b_mm_m8_amt,
                         sum(mm_m9_amt)            as b_mm_m9_amt,
                         sum(mm_m10_amt)           as b_mm_m10_amt,
                         sum(mm_m11_amt)           as b_mm_m11_amt,
                         sum(mm_m12_amt)           as b_mm_m12_amt,
                         sum(secured_mm_m1_amt)    as b_secured_mm_m1_amt,
                         sum(secured_mm_m2_amt)    as b_secured_mm_m2_amt,
                         sum(secured_mm_m3_amt)    as b_secured_mm_m3_amt,
                         sum(secured_mm_m4_amt)    as b_secured_mm_m4_amt,
                         sum(secured_mm_m5_amt)    as b_secured_mm_m5_amt,
                         sum(secured_mm_m6_amt)    as b_secured_mm_m6_amt,
                         sum(secured_mm_m7_amt)    as b_secured_mm_m7_amt,
                         sum(secured_mm_m8_amt)    as b_secured_mm_m8_amt,
                         sum(secured_mm_m9_amt)    as b_secured_mm_m9_amt,
                         sum(secured_mm_m10_amt)   as b_secured_mm_m10_amt,
                         sum(secured_mm_m11_amt)   as b_secured_mm_m11_amt,
                         sum(secured_mm_m12_amt)   as b_secured_mm_m12_amt,
                         sum(unsecured_mm_m1_amt)  as b_unsecured_mm_m1_amt,
                         sum(unsecured_mm_m2_amt)  as b_unsecured_mm_m2_amt,
                         sum(unsecured_mm_m3_amt)  as b_unsecured_mm_m3_amt,
                         sum(unsecured_mm_m4_amt)  as b_unsecured_mm_m4_amt,
                         sum(unsecured_mm_m5_amt)  as b_unsecured_mm_m5_amt,
                         sum(unsecured_mm_m6_amt)  as b_unsecured_mm_m6_amt,
                         sum(unsecured_mm_m7_amt)  as b_unsecured_mm_m7_amt,
                         sum(unsecured_mm_m8_amt)  as b_unsecured_mm_m8_amt,
                         sum(unsecured_mm_m9_amt)  as b_unsecured_mm_m9_amt,
                         sum(unsecured_mm_m10_amt) as b_unsecured_mm_m10_amt,
                         sum(unsecured_mm_m11_amt) as b_unsecured_mm_m11_amt,
                         sum(unsecured_mm_m12_amt) as b_unsecured_mm_m12_amt,
                         sum(secured_mm_amt_sum)   as b_secured_mm_amt_sum,
                         sum(unsecured_mm_amt_sum) as b_unsecured_mm_amt_sum,
                         sum(mm_amt_sum)           as b_mm_amt_sum
                    from rsp_org_mm_view
                    where
                         bun_tp = 'B'
                    group by
                         ver,
                         year,
                         month,
                         ccorg_cd
               ) as org_mm_b
                    on (
                             sga_labor.ver             = org_mm_b.ver
                         and sga_labor.year            = org_mm_b.year
                         and case
                                  when sga_labor.month = '13'
                                       then '12'
                                  else sga_labor.month
                             end = org_mm_b.month
                         and sga_labor.ccorg_cd        = org_mm_b.ccorg_cd
                    )
                    or (
                             org_mm.ver                = org_mm_b.ver
                         and org_mm.year               = org_mm_b.year
                         and org_mm.month              = org_mm_b.month
                         and org_mm.ccorg_cd           = org_mm_b.ccorg_cd
                    )
               full outer join (
                    select
                         ver,
                         year,
                         month,
                         ccorg_cd,
                         sum(mm_m1_amt)  as bn_mm_m1_amt,
                         sum(mm_m2_amt)  as bn_mm_m2_amt,
                         sum(mm_m3_amt)  as bn_mm_m3_amt,
                         sum(mm_m4_amt)  as bn_mm_m4_amt,
                         sum(mm_m5_amt)  as bn_mm_m5_amt,
                         sum(mm_m6_amt)  as bn_mm_m6_amt,
                         sum(mm_m7_amt)  as bn_mm_m7_amt,
                         sum(mm_m8_amt)  as bn_mm_m8_amt,
                         sum(mm_m9_amt)  as bn_mm_m9_amt,
                         sum(mm_m10_amt) as bn_mm_m10_amt,
                         sum(mm_m11_amt) as bn_mm_m11_amt,
                         sum(mm_m12_amt) as bn_mm_m12_amt,
                         sum(mm_amt_sum) as bn_mm_amt_sum
                    from rsp_org_mm_view
                    where
                         bun_tp in (
                              'B', 'N'
                         )
                    group by
                         ver,
                         year,
                         month,
                         ccorg_cd
               ) as org_mm_bn
                    on (
                             sga_labor.ver             = org_mm_bn.ver
                         and sga_labor.year            = org_mm_bn.year
                         and case
                                  when sga_labor.month = '13'
                                       then '12'
                                  else sga_labor.month
                             end = org_mm_bn.month
                         and sga_labor.ccorg_cd        = org_mm_bn.ccorg_cd
                    )
                    or (
                             org_mm.ver                = org_mm_bn.ver
                         and org_mm.year               = org_mm_bn.year
                         and org_mm.month              = org_mm_bn.month
                         and org_mm.ccorg_cd           = org_mm_bn.ccorg_cd
                    )
                    or (
                             org_mm_b.ver              = org_mm_bn.ver
                         and org_mm_b.year             = org_mm_bn.year
                         and org_mm_b.month            = org_mm_bn.month
                         and org_mm_b.ccorg_cd         = org_mm_bn.ccorg_cd
                    )
               full outer join (
                    select
                         ver,
                         year,
                         month,
                         ccorg_cd,
                         opp_factor,
                         sum(opp_m1_amt)   as opp_m1_amt,
                         sum(opp_m2_amt)   as opp_m2_amt,
                         sum(opp_m3_amt)   as opp_m3_amt,
                         sum(opp_m4_amt)   as opp_m4_amt,
                         sum(opp_m5_amt)   as opp_m5_amt,
                         sum(opp_m6_amt)   as opp_m6_amt,
                         sum(opp_m7_amt)   as opp_m7_amt,
                         sum(opp_m8_amt)   as opp_m8_amt,
                         sum(opp_m9_amt)   as opp_m9_amt,
                         sum(opp_m10_amt)  as opp_m10_amt,
                         sum(opp_m11_amt)  as opp_m11_amt,
                         sum(opp_m12_amt)  as opp_m12_amt,
                         sum(opp_year_amt) as opp_year_amt

                         // sum(opp_m1_amt) + sum(opp_m2_amt) + sum(opp_m3_amt) + sum(opp_m4_amt) + sum(opp_m5_amt) + sum(opp_m6_amt) + sum(opp_m7_amt) + sum(opp_m8_amt) + sum(opp_m9_amt) + sum(opp_m10_amt) + sum(opp_m11_amt) + sum(opp_m12_amt) as opp_year_amt : Decimal(18, 2)
                    from rsp_opp_labor_view
                    where
                         year = substr(
                              ver, 2, 4
                         )
                    group by
                         ver,
                         year,
                         month,
                         ccorg_cd,
                         opp_factor
               ) as opp
                    on (
                             sga_labor.ver             = opp.ver
                         and sga_labor.year            = opp.year
                         and case
                                  when sga_labor.month = '13'
                                       then '12'
                                  else sga_labor.month
                             end = opp.month
                         and sga_labor.ccorg_cd        = opp.ccorg_cd
                    )
                    or (
                             org_mm_b.ver              = opp.ver
                         and org_mm_b.year             = opp.year
                         and org_mm_b.month            = opp.month
                         and org_mm_b.ccorg_cd         = opp.ccorg_cd
                    )
                    or (
                             org_mm.ver                = opp.ver
                         and org_mm.year               = opp.year
                         and org_mm.month              = opp.month
                         and org_mm.ccorg_cd           = opp.ccorg_cd
                    )
                    or (
                             org_mm_bn.ver             = opp.ver
                         and org_mm_bn.year            = opp.year
                         and org_mm_bn.month           = opp.month
                         and org_mm_bn.ccorg_cd        = opp.ccorg_cd
                    )
               left join common_org_full_level_view as org
                    on                      case
                                                 when sga_labor.ccorg_cd is not null
                                                      then sga_labor.ccorg_cd
                                                 when org_mm.ccorg_cd    is not null
                                                      then org_mm.ccorg_cd
                                                 when opp.ccorg_cd       is not null
                                                      then opp.ccorg_cd
                                            end                          =      org.org_ccorg_cd
                    and (
                         (
                                            org.org_ver                  =      case
                                                                                     when sga_labor.ver is not null
                                                                                          then sga_labor.ver
                                                                                     when org_mm.ver is not null
                                                                                          then org_mm.ver
                                                                                     when opp.ver is not null
                                                                                          then opp.ver
                                                                                end
                              and           org.org_tag                  =      'P'
                         )
                         or (
                              (
                                            org.org_ver                  =      case
                                                                                     when sga_labor.ver is not null
                                                                                          then sga_labor.ver
                                                                                     when org_mm.ver is not null
                                                                                          then org_mm.ver
                                                                                     when opp.ver is not null
                                                                                          then opp.ver
                                                                                end
                                   or (
                                            org.org_ver                  <>     case
                                                                                     when sga_labor.ver is not null
                                                                                          then sga_labor.ver
                                                                                     when org_mm.ver is not null
                                                                                          then org_mm.ver
                                                                                     when opp.ver is not null
                                                                                          then opp.ver
                                                                                end
                                        and org.org_year                 <>     substr(
                                             case
                                                  when sga_labor.ver     is not null
                                                       then sga_labor.ver
                                                  when org_mm.ver        is not null
                                                       then org_mm.ver
                                                  when opp.ver           is not null
                                                       then opp.ver
                                             end, 2, 4
                                        )
                                   )
                              )
                              and           org.org_tag                  =      'C'
                         )
                    )
               left join common_org_type as org_type
                    on case
                            when sga_labor.ccorg_cd is not null
                                 then sga_labor.ccorg_cd
                            when org_mm.ccorg_cd    is not null
                                 then org_mm.ccorg_cd
                            when opp.ccorg_cd       is not null
                                 then opp.ccorg_cd
                       end                          =      org_type.ccorg_cd
          ) {
               key ver,
               key year,
               key month,
               key ccorg_cd,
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
                   bill_m1_amt,
                   bill_m2_amt,
                   bill_m3_amt,
                   bill_m4_amt,
                   bill_m5_amt,
                   bill_m6_amt,
                   bill_m7_amt,
                   bill_m8_amt,
                   bill_m9_amt,
                   bill_m10_amt,
                   bill_m11_amt,
                   bill_m12_amt,
                   indirect_cost_m1,
                   indirect_cost_m2,
                   indirect_cost_m3,
                   indirect_cost_m4,
                   indirect_cost_m5,
                   indirect_cost_m6,
                   indirect_cost_m7,
                   indirect_cost_m8,
                   indirect_cost_m9,
                   indirect_cost_m10,
                   indirect_cost_m11,
                   indirect_cost_m12,
                   co_m1_amt,
                   co_m2_amt,
                   co_m3_amt,
                   co_m4_amt,
                   co_m5_amt,
                   co_m6_amt,
                   co_m7_amt,
                   co_m8_amt,
                   co_m9_amt,
                   co_m10_amt,
                   co_m11_amt,
                   co_m12_amt,
                   bun_mm_m1_amt,
                   bun_mm_m2_amt,
                   bun_mm_m3_amt,
                   bun_mm_m4_amt,
                   bun_mm_m5_amt,
                   bun_mm_m6_amt,
                   bun_mm_m7_amt,
                   bun_mm_m8_amt,
                   bun_mm_m9_amt,
                   bun_mm_m10_amt,
                   bun_mm_m11_amt,
                   bun_mm_m12_amt,
                   bun_secured_mm_m1_amt,
                   bun_secured_mm_m2_amt,
                   bun_secured_mm_m3_amt,
                   bun_secured_mm_m4_amt,
                   bun_secured_mm_m5_amt,
                   bun_secured_mm_m6_amt,
                   bun_secured_mm_m7_amt,
                   bun_secured_mm_m8_amt,
                   bun_secured_mm_m9_amt,
                   bun_secured_mm_m10_amt,
                   bun_secured_mm_m11_amt,
                   bun_secured_mm_m12_amt,
                   bun_unsecured_mm_m1_amt,
                   bun_unsecured_mm_m2_amt,
                   bun_unsecured_mm_m3_amt,
                   bun_unsecured_mm_m4_amt,
                   bun_unsecured_mm_m5_amt,
                   bun_unsecured_mm_m6_amt,
                   bun_unsecured_mm_m7_amt,
                   bun_unsecured_mm_m8_amt,
                   bun_unsecured_mm_m9_amt,
                   bun_unsecured_mm_m10_amt,
                   bun_unsecured_mm_m11_amt,
                   bun_unsecured_mm_m12_amt,
                   bun_secured_mm_amt_sum,
                   bun_unsecured_mm_amt_sum,
                   bun_mm_amt_sum,
                   b_mm_m1_amt,
                   b_mm_m2_amt,
                   b_mm_m3_amt,
                   b_mm_m4_amt,
                   b_mm_m5_amt,
                   b_mm_m6_amt,
                   b_mm_m7_amt,
                   b_mm_m8_amt,
                   b_mm_m9_amt,
                   b_mm_m10_amt,
                   b_mm_m11_amt,
                   b_mm_m12_amt,
                   b_secured_mm_m1_amt,
                   b_secured_mm_m2_amt,
                   b_secured_mm_m3_amt,
                   b_secured_mm_m4_amt,
                   b_secured_mm_m5_amt,
                   b_secured_mm_m6_amt,
                   b_secured_mm_m7_amt,
                   b_secured_mm_m8_amt,
                   b_secured_mm_m9_amt,
                   b_secured_mm_m10_amt,
                   b_secured_mm_m11_amt,
                   b_secured_mm_m12_amt,
                   b_unsecured_mm_m1_amt,
                   b_unsecured_mm_m2_amt,
                   b_unsecured_mm_m3_amt,
                   b_unsecured_mm_m4_amt,
                   b_unsecured_mm_m5_amt,
                   b_unsecured_mm_m6_amt,
                   b_unsecured_mm_m7_amt,
                   b_unsecured_mm_m8_amt,
                   b_unsecured_mm_m9_amt,
                   b_unsecured_mm_m10_amt,
                   b_unsecured_mm_m11_amt,
                   b_unsecured_mm_m12_amt,
                   b_secured_mm_amt_sum,
                   b_unsecured_mm_amt_sum,
                   b_mm_amt_sum,
                   opp_factor,
                   opp_m1_amt,
                   opp_m2_amt,
                   opp_m3_amt,
                   opp_m4_amt,
                   opp_m5_amt,
                   opp_m6_amt,
                   opp_m7_amt,
                   opp_m8_amt,
                   opp_m9_amt,
                   opp_m10_amt,
                   opp_m11_amt,
                   opp_m12_amt,
                   opp_year_amt,
                   est_avg_year_amt,
                   est_total_year_emp,
                   est_total_year_amt,
                   total_year_emp,
                   total_year_amt,
                   avg_year_amt,
                   bill_year_amt,
                   indirect_cost_year,
                   co_year_amt,
                   is_delivery,
                   is_total_cc,
                   org_id,
                   org_ccorg_cd,
                   org_order,
                   org_parent,
                   org_name,
                   org_tp,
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
          };
