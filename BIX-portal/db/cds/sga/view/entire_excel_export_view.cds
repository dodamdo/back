using sga.expense as sga_expense from '../expense';
using sga.expense_co as sga_expense_co from '../expense_co';
using sga.investment as sga_investment from '../investment';
using sc.labor as sc_labor from '../../sc/labor';
using sc.expense as sc_expense from '../../sc/expense';
using rsp.opp_labor as rsp_opp_labor from '../../rsp/opp_labor';
using rsp.org_total_labor as rsp_org_total_labor from '../../rsp/org_total_labor';
using rsp.org_b_labor_origin_view as rsp_org_b_labor_origin_view from '../../rsp/view/org_b_labor_view';
using common.gl_account_view as common_gl_account_view from '../../common/view/gl_account_view';
using common.commitment_item_view as common_commitment_item_view from '../../common/view/commitment_item_view';
using common.org_full_level_view as common_org_full_level_view from '../../common/view/org_full_level_view';
using common.org_conversion_view as common_org_conversion_view from '../../common/view/org_conversion_view';
using common.org_type as common_org_type from '../../common/org_type';
using common.erp_cc_view as common_erp_cc_view from '../../common/view/erp_cc_view';

namespace sga;

/**
 * SG&A 항목 전체
 */
view entire_excel_export_view as
        select
            key company,
            key actual_yn,
            key sga.ver,
            key sga.year,
            key month,
            key case
                    when convert.convert_ccorg_cd is not null
                         then convert.convert_ccorg_cd
                    else sga.ccorg_cd
                end          as ccorg_cd,
                case
                    when org.org_name is null
                         then erp_cc.name
                    else org.org_name
                end          as org_name    : String(50),
                sga.ccorg_cd as origin_ccorg_cd,
                case
                    when convert.convert_ccorg_cd = '999990'
                         and org_tp.is_total_cc = true
                         then '전사'
                    when org.lv3_name is not null
                         and org.div_name is null
                         then org.lv3_name
                    else org.div_name
                end          as div_name,
                case
                    when org.lv3_ccorg_cd is not null
                         and org.div_ccorg_cd is null
                         then org.lv3_ccorg_cd
                    else org.div_ccorg_cd
                end          as div_ccorg_cd,
                org.hdqt_name,
                org.hdqt_ccorg_cd,
                org.team_name,
                org.team_ccorg_cd,
            key sga.gl_account,
                case
                    when sga.gl_name is not null
                         then sga.gl_name
                    else gl.name
                end          as gl_name,
                sga.commitment_item,
                case
                    when sga.comm_name is not null
                         then sga.comm_name
                    else comm.description
                end          as comm_name,
            key type,
                case
                    when org.org_ccorg_cd is null
                         and erp_cc.name is null
                         then true
                    else false
                end          as org_no_info : Boolean, // HR & ERP 코스트센터 정보가 둘 다 없을 경우 TRUE
                m1_amt,
                m2_amt,
                m3_amt,
                m4_amt,
                m5_amt,
                m6_amt,
                m7_amt,
                m8_amt,
                m9_amt,
                m10_amt,
                m11_amt,
                m12_amt,
                org.is_total_cc
        from (
            select
                '본사'             as company,
                '미확보'            as actual_yn,
                ver,
                year,
                month,
                ccorg_cd,
                '800001'         as gl_account,
                '사내인건비'          as gl_name,
                'C701101'        as commitment_item,
                null             as comm_name,
                '인건비'            as type,
                -1 * opp_m1_amt  as m1_amt,
                -1 * opp_m2_amt  as m2_amt,
                -1 * opp_m3_amt  as m3_amt,
                -1 * opp_m4_amt  as m4_amt,
                -1 * opp_m5_amt  as m5_amt,
                -1 * opp_m6_amt  as m6_amt,
                -1 * opp_m7_amt  as m7_amt,
                -1 * opp_m8_amt  as m8_amt,
                -1 * opp_m9_amt  as m9_amt,
                -1 * opp_m10_amt as m10_amt,
                -1 * opp_m11_amt as m11_amt,
                -1 * opp_m12_amt as m12_amt
            from rsp_opp_labor
            where
                ver_detail.tag in (
                    'C', 'P'
                )
        union all
            select
                '자회사'         as company,
                '확보'          as actual_yn,
                ver,
                year,
                month,
                ccorg_cd,
                null          as gl_account,
                '자회사인건비'      as gl_name,
                'C701101'     as commitment_item,
                null          as comm_name,
                '인건비'         as type,
                labor_m1_amt  as m1_amt,
                labor_m2_amt  as m2_amt,
                labor_m3_amt  as m3_amt,
                labor_m4_amt  as m4_amt,
                labor_m5_amt  as m5_amt,
                labor_m6_amt  as m6_amt,
                labor_m7_amt  as m7_amt,
                labor_m8_amt  as m8_amt,
                labor_m9_amt  as m9_amt,
                labor_m10_amt as m10_amt,
                labor_m11_amt as m11_amt,
                labor_m12_amt as m12_amt
            from sc_labor
            where
                ver_detail.tag in (
                    'C', 'P', 'Y'
                )
        union all
            select
                '자회사'       as company,
                '확보'        as actual_yn,
                ver,
                year,
                month,
                ccorg_cd,
                null        as gl_account,
                '자회사경비'     as gl_name,
                null        as commitment_item,
                null        as comm_name,
                '경비'        as type,
                exp_m1_amt  as m1_amt,
                exp_m2_amt  as m2_amt,
                exp_m3_amt  as m3_amt,
                exp_m4_amt  as m4_amt,
                exp_m5_amt  as m5_amt,
                exp_m6_amt  as m6_amt,
                exp_m7_amt  as m7_amt,
                exp_m8_amt  as m8_amt,
                exp_m9_amt  as m9_amt,
                exp_m10_amt as m10_amt,
                exp_m11_amt as m11_amt,
                exp_m12_amt as m12_amt
            from sc_expense
            where
                ver_detail.tag in (
                    'C', 'P', 'Y'
                )
        union all
            select
                '본사'        as company,
                '확보'        as actual_yn,
                ver,
                year,
                month,
                ccorg_cd,
                gl_account,
                null        as gl_name,
                commitment_item,
                null        as comm_name,
                '경비'        as type,
                exp_m1_amt  as m1_amt,
                exp_m2_amt  as m2_amt,
                exp_m3_amt  as m3_amt,
                exp_m4_amt  as m4_amt,
                exp_m5_amt  as m5_amt,
                exp_m6_amt  as m6_amt,
                exp_m7_amt  as m7_amt,
                exp_m8_amt  as m8_amt,
                exp_m9_amt  as m9_amt,
                exp_m10_amt as m10_amt,
                exp_m11_amt as m11_amt,
                exp_m12_amt as m12_amt
            from sga_expense
            where
                ver_detail.tag in (
                    'C', 'P', 'Y'
                )
        union all
            select
                '본사' as company,
                '확보' as actual_yn,
                ver,
                year,
                month,
                ccorg_cd,
                gl_account,
                null as gl_name,
                commitment_item,
                case
                    when gl_account    =  '900000'
                         then '위임성경비'
                    else null
                end  as comm_name,
                case
                    when gl_account    =  '900000'
                         then '위임성'
                    else 'IB'
                end  as type,
                case
                    when (
                             gl_account            =  '702201'
                             and to_integer(month) >= 1
                         )
                         or gl_account <> '702201'
                         then co_m1_amt
                    else 0
                end  as co_m1_amt,
                case
                    when (
                             gl_account            =  '702201'
                             and to_integer(month) >= 2
                         )
                         or gl_account <> '702201'
                         then co_m2_amt
                    else 0
                end  as co_m2_amt,
                case
                    when (
                             gl_account            =  '702201'
                             and to_integer(month) >= 3
                         )
                         or gl_account <> '702201'
                         then co_m3_amt
                    else 0
                end  as co_m3_amt,
                case
                    when (
                             gl_account            =  '702201'
                             and to_integer(month) >= 4
                         )
                         or gl_account <> '702201'
                         then co_m4_amt
                    else 0
                end  as co_m4_amt,
                case
                    when (
                             gl_account            =  '702201'
                             and to_integer(month) >= 5
                         )
                         or gl_account <> '702201'
                         then co_m5_amt
                    else 0
                end  as co_m5_amt,
                case
                    when (
                             gl_account            =  '702201'
                             and to_integer(month) >= 6
                         )
                         or gl_account <> '702201'
                         then co_m6_amt
                    else 0
                end  as co_m6_amt,
                case
                    when (
                             gl_account            =  '702201'
                             and to_integer(month) >= 7
                         )
                         or gl_account <> '702201'
                         then co_m7_amt
                    else 0
                end  as co_m7_amt,
                case
                    when (
                             gl_account            =  '702201'
                             and to_integer(month) >= 8
                         )
                         or gl_account <> '702201'
                         then co_m8_amt
                    else 0
                end  as co_m8_amt,
                case
                    when (
                             gl_account            =  '702201'
                             and to_integer(month) >= 9
                         )
                         or gl_account <> '702201'
                         then co_m9_amt
                    else 0
                end  as co_m9_amt,
                case
                    when (
                             gl_account            =  '702201'
                             and to_integer(month) >= 10
                         )
                         or gl_account <> '702201'
                         then co_m10_amt
                    else 0
                end  as co_m10_amt,
                case
                    when (
                             gl_account            =  '702201'
                             and to_integer(month) >= 11
                         )
                         or gl_account <> '702201'
                         then co_m11_amt
                    else 0
                end  as co_m11_amt,
                case
                    when (
                             gl_account            =  '702201'
                             and to_integer(month) >= 12
                         )
                         or gl_account <> '702201'
                         then co_m12_amt
                    else 0
                end  as co_m12_amt
            from sga_expense_co
            where
                ver_detail.tag in (
                    'C', 'P', 'Y'
                )
        union all
            select
                '본사'            as company,
                '확보'            as actual_yn,
                ver,
                year,
                month,
                ccorg_cd,
                gl_account,
                null            as gl_name,
                commitment_item,
                null            as comm_name,
                '투자비'           as type,
                iv_cost_m1_amt  as m1_amt,
                iv_cost_m2_amt  as m2_amt,
                iv_cost_m3_amt  as m3_amt,
                iv_cost_m4_amt  as m4_amt,
                iv_cost_m5_amt  as m5_amt,
                iv_cost_m6_amt  as m6_amt,
                iv_cost_m7_amt  as m7_amt,
                iv_cost_m8_amt  as m8_amt,
                iv_cost_m9_amt  as m9_amt,
                iv_cost_m10_amt as m10_amt,
                iv_cost_m11_amt as m11_amt,
                iv_cost_m12_amt as m12_amt
            from sga_investment
            where
                ver_detail.tag in (
                    'C', 'P', 'Y'
                )
        union all
            select
                '본사'          as company,
                '확보'          as actual_yn,
                ver,
                year,
                month,
                ccorg_cd,
                null          as gl_account,
                '총인건비'        as gl_name,
                'C701101'     as commitment_item,
                null          as comm_name,
                '인건비'         as type,
                total_m1_amt  as m1_amt,
                total_m2_amt  as m2_amt,
                total_m3_amt  as m3_amt,
                total_m4_amt  as m4_amt,
                total_m5_amt  as m5_amt,
                total_m6_amt  as m6_amt,
                total_m7_amt  as m7_amt,
                total_m8_amt  as m8_amt,
                total_m9_amt  as m9_amt,
                total_m10_amt as m10_amt,
                total_m11_amt as m11_amt,
                total_m12_amt as m12_amt
            from rsp_org_total_labor
            where
                ver_detail.tag in (
                    'C', 'P', 'Y'
                )
        union all
            select
                '본사'               as company,
                '확보'               as actual_yn,
                ver,
                year,
                month,
                ccorg_cd,
                null               as gl_account,
                'RoHC 총인건비'        as gl_name,
                'C701101'          as commitment_item,
                null               as comm_name,
                'RoHC'             as type,
                rohc_labor_m1_amt  as m1_amt,
                rohc_labor_m2_amt  as m2_amt,
                rohc_labor_m3_amt  as m3_amt,
                rohc_labor_m4_amt  as m4_amt,
                rohc_labor_m5_amt  as m5_amt,
                rohc_labor_m6_amt  as m6_amt,
                rohc_labor_m7_amt  as m7_amt,
                rohc_labor_m8_amt  as m8_amt,
                rohc_labor_m9_amt  as m9_amt,
                rohc_labor_m10_amt as m10_amt,
                rohc_labor_m11_amt as m11_amt,
                rohc_labor_m12_amt as m12_amt
            from rsp_org_total_labor
            where
                ver_detail.tag in (
                    'C', 'P', 'Y'
                )
        union all
            select
                '본사'              as company,
                '확보'              as actual_yn,
                ver,
                year,
                month,
                ccorg_cd,
                '800001'          as gl_account,
                '사내인건비'           as gl_name,
                'C701101'         as commitment_item,
                null              as comm_name,
                '인건비'             as type,
                -1 * bill_m1_amt  as m1_amt,
                -1 * bill_m2_amt  as m2_amt,
                -1 * bill_m3_amt  as m3_amt,
                -1 * bill_m4_amt  as m4_amt,
                -1 * bill_m5_amt  as m5_amt,
                -1 * bill_m6_amt  as m6_amt,
                -1 * bill_m7_amt  as m7_amt,
                -1 * bill_m8_amt  as m8_amt,
                -1 * bill_m9_amt  as m9_amt,
                -1 * bill_m10_amt as m10_amt,
                -1 * bill_m11_amt as m11_amt,
                -1 * bill_m12_amt as m12_amt
            from rsp_org_b_labor_origin_view
            where
                ver_detail.tag in (
                    'C', 'P', 'Y'
                )
        union all
            select
                '본사'                   as company,
                '확보'                   as actual_yn,
                ver,
                year,
                month,
                ccorg_cd,
                '800003'               as gl_account,
                '사내간접비'                as gl_name,
                'C701101'              as commitment_item,
                null                   as comm_name,
                '경비'                   as type,
                -1 * indirect_cost_m1  as m1_amt,
                -1 * indirect_cost_m2  as m2_amt,
                -1 * indirect_cost_m3  as m3_amt,
                -1 * indirect_cost_m4  as m4_amt,
                -1 * indirect_cost_m5  as m5_amt,
                -1 * indirect_cost_m6  as m6_amt,
                -1 * indirect_cost_m7  as m7_amt,
                -1 * indirect_cost_m8  as m8_amt,
                -1 * indirect_cost_m9  as m9_amt,
                -1 * indirect_cost_m10 as m10_amt,
                -1 * indirect_cost_m11 as m11_amt,
                -1 * indirect_cost_m12 as m12_amt
            from rsp_org_b_labor_origin_view
            where
                ver_detail.tag in (
                    'C', 'P', 'Y'
                )
        ) as sga
        left join common_org_conversion_view as convert
            on  convert.origin_ccorg_cd = sga.ccorg_cd
            and convert.ratio           = 1
        left join common_org_full_level_view as org
            on                  case
                                    when convert.convert_ccorg_cd is not null
                                         then convert.convert_ccorg_cd
                                    else sga.ccorg_cd
                                end                               =      org.org_ccorg_cd
            and (
                (
                                org.org_ver                       =      sga.ver
                    and         org.org_tag                       =      'P'
                )
                or (
                    (
                                org.org_ver                       =      sga.ver
                        or (
                                org.org_ver                       <>     sga.ver
                            and org.org_year                      <>     substr(
                                sga.ver, 2, 4
                            )
                        )
                    )
                    and         org.org_tag                       =      'C'
                )
            )
        left join common_org_type as org_tp
            on sga.ccorg_cd = org_tp.ccorg_cd
        left join common_gl_account_view as gl
            on                  sga.gl_account =  gl.gl_account
            and (
                (
                                gl.ver         =  sga.ver
                    and         gl.tag         =  'P'
                )
                or (
                    (
                                gl.ver         =  sga.ver
                        or (
                                gl.ver         <> sga.ver
                            and gl.year        <> substr(
                                sga.ver, 2, 4
                            )
                        )
                    )
                    and         gl.tag         =  'C'
                )
            )
        left join common_commitment_item_view as comm
            on                  sga.commitment_item =  comm.commitment_item
            and (
                (
                                comm.ver            =  sga.ver
                    and         comm.tag            =  'P'
                )
                or (
                    (
                                comm.ver            =  sga.ver
                        or (
                                comm.ver            <> sga.ver
                            and comm.year           <> substr(
                                sga.ver, 2, 4
                            )
                        )
                    )
                    and         comm.tag            =  'C'
                )
            )
        left join common_erp_cc_view as erp_cc
            on                  sga.ccorg_cd           =  erp_cc.ccorg_cd
            and (
                (
                                erp_cc.ver             =  sga.ver
                    and         erp_cc.tag  =  'P'
                )
                or (
                    (
                                erp_cc.ver             =  sga.ver
                        or (
                                erp_cc.ver             <> sga.ver
                            and erp_cc.year <> substr(
                                sga.ver, 2, 4
                            )
                        )
                    )
                    and         erp_cc.tag  =  'C'
                )
            );
