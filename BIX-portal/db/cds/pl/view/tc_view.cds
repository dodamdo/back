using pl.tc as pl_tc from '../tc';
using common.org_full_level_view as common_org_full_level_view from '../../common/view/org_full_level_view';

namespace pl;

view tc_view as
    select
        key ver,
        key year,
        key month,
        key prj_no,
            prj_nm,
            rodr_ccorg_cd,
            sale_ccorg_cd,
            is_delivery,
            is_total_cc,
            org_tp,
            org_level,
            org_id,
            org_ccorg_cd,
            org_order,
            org_parent,
            org_name,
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
            team_ccorg_cd,
            rodr_org_detail.is_delivery   as rodr_is_delivery,
            rodr_org_detail.is_total_cc   as rodr_is_total_cc,
            rodr_org_detail.org_tp        as rodr_org_tp,
            rodr_org_detail.org_level     as rodr_org_level,
            rodr_org_detail.org_id        as rodr_org_id,
            rodr_org_detail.org_ccorg_cd  as rodr_org_ccorg_cd,
            rodr_org_detail.org_order     as rodr_org_order,
            rodr_org_detail.org_parent    as rodr_org_parent,
            rodr_org_detail.org_name      as rodr_org_name,
            rodr_org_detail.lv1_id        as rodr_lv1_id,
            rodr_org_detail.lv1_name      as rodr_lv1_name,
            rodr_org_detail.lv1_ccorg_cd  as rodr_lv1_ccorg_cd,
            rodr_org_detail.lv2_id        as rodr_lv2_id,
            rodr_org_detail.lv2_name      as rodr_lv2_name,
            rodr_org_detail.lv2_ccorg_cd  as rodr_lv2_ccorg_cd,
            rodr_org_detail.lv3_id        as rodr_lv3_id,
            rodr_org_detail.lv3_name      as rodr_lv3_name,
            rodr_org_detail.lv3_ccorg_cd  as rodr_lv3_ccorg_cd,
            rodr_org_detail.div_id        as rodr_div_id,
            rodr_org_detail.div_name      as rodr_div_name,
            rodr_org_detail.div_ccorg_cd  as rodr_div_ccorg_cd,
            rodr_org_detail.hdqt_id       as rodr_hdqt_id,
            rodr_org_detail.hdqt_name     as rodr_hdqt_name,
            rodr_org_detail.hdqt_ccorg_cd as rodr_hdqt_ccorg_cd,
            rodr_org_detail.team_id       as rodr_team_id,
            rodr_org_detail.team_name     as rodr_team_name,
            rodr_org_detail.team_ccorg_cd as rodr_team_ccorg_cd,
            sale_m1_amt,
            sale_m2_amt,
            sale_m3_amt,
            sale_m4_amt,
            sale_m5_amt,
            sale_m6_amt,
            sale_m7_amt,
            sale_m8_amt,
            sale_m9_amt,
            sale_m10_amt,
            sale_m11_amt,
            sale_m12_amt,
            prj_prfm_m1_amt,
            prj_prfm_m2_amt,
            prj_prfm_m3_amt,
            prj_prfm_m4_amt,
            prj_prfm_m5_amt,
            prj_prfm_m6_amt,
            prj_prfm_m7_amt,
            prj_prfm_m8_amt,
            prj_prfm_m9_amt,
            prj_prfm_m10_amt,
            prj_prfm_m11_amt,
            prj_prfm_m12_amt,
            margin_m1_amt,
            margin_m2_amt,
            margin_m3_amt,
            margin_m4_amt,
            margin_m5_amt,
            margin_m6_amt,
            margin_m7_amt,
            margin_m8_amt,
            margin_m9_amt,
            margin_m10_amt,
            margin_m11_amt,
            margin_m12_amt
    from (
        select
            *,
            prj_detail.prj_nm,
            tc_detail.rodr_ccorg_cd,
            prj_detail.sale_ccorg_cd,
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
            rodr_org_detail : Association to one common_org_full_level_view
                                  on                  rodr_org_detail.org_ccorg_cd =  $self.rodr_ccorg_cd
                                  and (
                                      (
                                                      rodr_org_detail.org_ver      =  $self.ver
                                          and         rodr_org_detail.org_tag      =  'P'
                                      )
                                      or (
                                          (
                                                      rodr_org_detail.org_ver      =  $self.ver
                                              or (
                                                      rodr_org_detail.org_ver      <> $self.ver
                                                  and rodr_org_detail.org_year     <> substr(
                                                      $self.ver, 2, 4
                                                  )
                                              )
                                          )
                                          and         rodr_org_detail.org_tag      =  'C'
                                      )
                                  )
        from pl_tc
    );
