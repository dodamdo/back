using rsp.prj_labor as rsp_prj_labor from '../prj_labor';
using common.org_full_level_view as common_org_full_level_view from '../../common/view/org_full_level_view';

namespace rsp;

/**
 * 프로젝트 투입 인건비 중 SFDC 데이터 엑셀 export 용 뷰...
 */
view prj_labor_view as
    select
        key ver,
        key prj_no,
        key year,
        key month,
        key ccorg_cd,
            if_source,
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
            org_detail.div_ccorg_cd,
            org_detail.div_name,
            org_detail.hdqt_ccorg_cd,
            org_detail.hdqt_name,
            org_detail.team_ccorg_cd,
            org_detail.team_name
    from (
        select
            key ver,
            key prj_no,
            key year,
            key month,
            key ccorg_cd,
                if_source,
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
                                 )
        from rsp_prj_labor
        where
            ver_detail.tag in (
                'C', 'Y', 'P'
            )
    );

view prj_labor_excel_view as
        select
            key company,
            key actual_yn,
            key ver,
            key year,
            key month,
            key ccorg_cd,
                div_name,
                div_ccorg_cd,
                hdqt_name,
                hdqt_ccorg_cd,
                team_name,
                team_ccorg_cd,
            key gl_account,
                gl_name,
                commitment_item,
                comm_name,
            key type,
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
                m12_amt
        from (
            select
                '본사'              as company,
                '미확보'             as actual_yn,
                ver,
                year,
                month,
                ccorg_cd,
                div_name,
                div_ccorg_cd,
                hdqt_name,
                hdqt_ccorg_cd,
                team_name,
                team_ccorg_cd,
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
            from prj_labor_view
            where
                if_source = 'SFDC'
        union all
            select
                '본사'                   as company,
                '미확보'                  as actual_yn,
                ver,
                year,
                month,
                ccorg_cd,
                div_name,
                div_ccorg_cd,
                hdqt_name,
                hdqt_ccorg_cd,
                team_name,
                team_ccorg_cd,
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
            from prj_labor_view
            where
                if_source = 'SFDC'
        );
