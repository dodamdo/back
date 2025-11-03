using sga.expense as sga_expense from '../expense';
using sga.expense_co_view as sga_expense_co_view from '../view/expense_co_view';
using rsp.org_b_labor_view as rsp_org_b_labor_view from '../../rsp/view/org_b_labor_view';
using common.gl_account_view as common_gl_account_view from '../../common/view/gl_account_view';
using common.commitment_item_view as common_commitment_item_view from '../../common/view/commitment_item_view';
using common.org_full_level_view as common_org_full_level_view from '../../common/view/org_full_level_view';
using common.org_type as common_org_type from '../../common/org_type';

namespace sga;

/**
 * SG&A 경비 데이터
 *
 * 세부 항목은 중계정 기준 + 할당 안될시 GL 계정 기준 (25.06.23)
 *
 * [ERP] SGA_EXPENSE <br>
 * [ERP] SGA_EXPENSE_CO (900000/관리회계(위임성)) <br>
 * [PROMIS] RSP_ORG_B_LABOR_VIEW (80003/간접비)
 */
view expense_view as
        select from (
            select
                expense.ver,
                expense.year,
                expense.month,
                expense.ccorg_cd,
                expense.gl_account,
                expense.commitment_item,
                exp_m1_amt,
                exp_m2_amt,
                exp_m3_amt,
                exp_m4_amt,
                exp_m5_amt,
                exp_m6_amt,
                exp_m7_amt,
                exp_m8_amt,
                exp_m9_amt,
                exp_m10_amt,
                exp_m11_amt,
                exp_m12_amt,
                exp_m1_amt + exp_m2_amt + exp_m3_amt + exp_m4_amt + exp_m5_amt + exp_m6_amt + exp_m7_amt + exp_m8_amt + exp_m9_amt + exp_m10_amt + exp_m11_amt + exp_m12_amt as exp_year_amt : Decimal(18, 2),
                shared_exp_yn,
                case
                    when expense.gl_account =  '800003'
                         then '간접비'
                    when expense.gl_account =  '900000'
                         then '관리회계(위임성)'
                    when commit.description is null
                         then gl.name
                    else commit.description
                end                                                                                                                                                          as description  : String(40) @title: 'GL 계정이름',
                org.org_ccorg_cd,
                org.org_order,
                org.org_parent,
                org.org_name,
                org.is_delivery,
                ifnull(
                    org.is_total_cc, org_type.is_total_cc
                )                                                                                                                                                            as is_total_cc  : Boolean,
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
                    ver,
                    year,
                    month,
                    ccorg_cd,
                    gl_account,
                    commitment_item,
                    sum(exp_m1_amt)  as exp_m1_amt    : Decimal(18, 2),
                    sum(exp_m2_amt)  as exp_m2_amt    : Decimal(18, 2),
                    sum(exp_m3_amt)  as exp_m3_amt    : Decimal(18, 2),
                    sum(exp_m4_amt)  as exp_m4_amt    : Decimal(18, 2),
                    sum(exp_m5_amt)  as exp_m5_amt    : Decimal(18, 2),
                    sum(exp_m6_amt)  as exp_m6_amt    : Decimal(18, 2),
                    sum(exp_m7_amt)  as exp_m7_amt    : Decimal(18, 2),
                    sum(exp_m8_amt)  as exp_m8_amt    : Decimal(18, 2),
                    sum(exp_m9_amt)  as exp_m9_amt    : Decimal(18, 2),
                    sum(exp_m10_amt) as exp_m10_amt   : Decimal(18, 2),
                    sum(exp_m11_amt) as exp_m11_amt   : Decimal(18, 2),
                    sum(exp_m12_amt) as exp_m12_amt   : Decimal(18, 2),
                    false            as shared_exp_yn : Boolean
                from (
                    select
                        ver,
                        seq,
                        year,
                        month,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.convert_ccorg_cd
                            else exp.ccorg_cd
                        end as ccorg_cd : String(10) @title: 'ERP Cost Center',
                        gl_account,
                        commitment_item,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.exp_ratio   *      exp_m1_amt
                            else exp_m1_amt
                        end as exp_m1_amt,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.exp_ratio   *      exp_m2_amt
                            else exp_m2_amt
                        end as exp_m2_amt,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.exp_ratio   *      exp_m3_amt
                            else exp_m3_amt
                        end as exp_m3_amt,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.exp_ratio   *      exp_m4_amt
                            else exp_m4_amt
                        end as exp_m4_amt,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.exp_ratio   *      exp_m5_amt
                            else exp_m5_amt
                        end as exp_m5_amt,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.exp_ratio   *      exp_m6_amt
                            else exp_m6_amt
                        end as exp_m6_amt,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.exp_ratio   *      exp_m7_amt
                            else exp_m7_amt
                        end as exp_m7_amt,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.exp_ratio   *      exp_m8_amt
                            else exp_m8_amt
                        end as exp_m8_amt,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.exp_ratio   *      exp_m9_amt
                            else exp_m9_amt
                        end as exp_m9_amt,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.exp_ratio   *      exp_m10_amt
                            else exp_m10_amt
                        end as exp_m10_amt,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.exp_ratio   *      exp_m11_amt
                            else exp_m11_amt
                        end as exp_m11_amt,
                        case
                            when convert_org_detail.convert_ccorg_cd is not null
                                 then convert_org_detail.exp_ratio   *      exp_m12_amt
                            else exp_m12_amt
                        end as exp_m12_amt,
                        shared_exp_yn
                    from sga_expense as exp
                    where
                        ver_detail.tag in (
                            'C', 'Y', 'P'
                        )
                union all
                    select
                        ver,
                        0                      as seq,
                        year,
                        // case 버전이 12월 (12월 마감) 일 경우만 +1 처리 [temp]'
                        case
                            when month                               =      '12'
                                 then '13'
                            else month
                        end                    as month           : String(2), // 마감월(promis) / 추정월(erp) 기준 조정
                        ccorg_cd,
                        '800003'               as gl_account      : String(10),
                        '800003'               as commitment_item : String(24),
                        -1 * indirect_cost_m1  as exp_m1_amt      : Decimal(18, 2),
                        -1 * indirect_cost_m2  as exp_m2_amt      : Decimal(18, 2),
                        -1 * indirect_cost_m3  as exp_m3_amt      : Decimal(18, 2),
                        -1 * indirect_cost_m4  as exp_m4_amt      : Decimal(18, 2),
                        -1 * indirect_cost_m5  as exp_m5_amt      : Decimal(18, 2),
                        -1 * indirect_cost_m6  as exp_m6_amt      : Decimal(18, 2),
                        -1 * indirect_cost_m7  as exp_m7_amt      : Decimal(18, 2),
                        -1 * indirect_cost_m8  as exp_m8_amt      : Decimal(18, 2),
                        -1 * indirect_cost_m9  as exp_m9_amt      : Decimal(18, 2),
                        -1 * indirect_cost_m10 as exp_m10_amt     : Decimal(18, 2),
                        -1 * indirect_cost_m11 as exp_m11_amt     : Decimal(18, 2),
                        -1 * indirect_cost_m12 as exp_m12_amt     : Decimal(18, 2),
                        false                  as shared_exp_yn   : Boolean
                    from rsp_org_b_labor_view
                union all
                    select
                        ver,
                        0          as seq,
                        year,
                        // case 버전이 12월 (12월 마감) 일 경우만 +1 처리 [temp]'
                        case
                            when month                               =      '12'
                                 then '13'
                            else month
                        end        as month         : String(2), // 마감월(promis) / 추정월(erp) 기준 조정
                        ccorg_cd,
                        gl_account,
                        commitment_item,
                        co_m1_amt  as exp_m1_amt    : Decimal(18, 2),
                        co_m2_amt  as exp_m2_amt    : Decimal(18, 2),
                        co_m3_amt  as exp_m3_amt    : Decimal(18, 2),
                        co_m4_amt  as exp_m4_amt    : Decimal(18, 2),
                        co_m5_amt  as exp_m5_amt    : Decimal(18, 2),
                        co_m6_amt  as exp_m6_amt    : Decimal(18, 2),
                        co_m7_amt  as exp_m7_amt    : Decimal(18, 2),
                        co_m8_amt  as exp_m8_amt    : Decimal(18, 2),
                        co_m9_amt  as exp_m9_amt    : Decimal(18, 2),
                        co_m10_amt as exp_m10_amt   : Decimal(18, 2),
                        co_m11_amt as exp_m11_amt   : Decimal(18, 2),
                        co_m12_amt as exp_m12_amt   : Decimal(18, 2),
                        false      as shared_exp_yn : Boolean
                    from sga_expense_co_view
                    where
                        gl_account = '900000'
                )
                group by
                    ver,
                    year,
                    month,
                    ccorg_cd,
                    gl_account,
                    commitment_item
            ) as expense
            left join common_commitment_item_view as commit
                on          expense.commitment_item =  commit.commitment_item
                and (
                    (
                            expense.ver             =  commit.ver
                        and expense.year            =  commit.year
                    )
                    or (
                            expense.year            <> commit.year
                        and commit.tag              =  'C'
                    )
                )
            left join common_gl_account_view as gl
                on          expense.gl_account =  gl.gl_account
                and (
                    (
                            expense.ver        =  gl.ver
                        and expense.year       =  gl.year
                    )
                    or (
                            expense.year       <> gl.year
                        and gl.tag             =  'C'
                    )
                )
            left join common_org_full_level_view as org
                on                  expense.ccorg_cd =  org.org_ccorg_cd
                and (
                    (
                                    org.org_ver      =  expense.ver
                        and         org.org_tag      =  'P'
                    )
                    or (
                        (
                                    org.org_ver      =  expense.ver
                            or (
                                    org.org_ver      <> expense.ver
                                and org.org_year     <> substr(
                                    expense.ver, 2, 4
                                )
                            )
                        )
                        and         org.org_tag      =  'C'
                    )
                )
            left join common_org_type as org_type
                on expense.ccorg_cd = org_type.ccorg_cd
        ) {
            key ver,
            key year,
            key month,
            key ccorg_cd,
            key gl_account,
                commitment_item,
                description,
                exp_m1_amt,
                exp_m2_amt,
                exp_m3_amt,
                exp_m4_amt,
                exp_m5_amt,
                exp_m6_amt,
                exp_m7_amt,
                exp_m8_amt,
                exp_m9_amt,
                exp_m10_amt,
                exp_m11_amt,
                exp_m12_amt,
                exp_year_amt,
                shared_exp_yn,
                org_ccorg_cd,
                org_order,
                org_parent,
                org_name,
                is_delivery,
                is_total_cc,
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
