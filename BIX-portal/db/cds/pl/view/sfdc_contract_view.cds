using pl.sfdc_contract as pl_sfdc_contract from '../sfdc_contract';

namespace pl;

view sfdc_contract_view as
    select
        sfdc_contract.*,
        case
            when ver_sfdc_detail.ver_sfdc is not null
                 then true
            else false
        end                           as weekly_yn : Boolean,
        sale_org_detail.is_delivery,
        sale_org_detail.is_total_cc,
        sale_org_detail.org_tp,
        sale_org_detail.org_id,
        sale_org_detail.org_ccorg_cd,
        sale_org_detail.org_order,
        sale_org_detail.org_parent,
        sale_org_detail.org_name,
        sale_org_detail.lv1_id,
        sale_org_detail.lv1_name,
        sale_org_detail.lv1_ccorg_cd,
        sale_org_detail.lv2_id,
        sale_org_detail.lv2_name,
        sale_org_detail.lv2_ccorg_cd,
        sale_org_detail.lv3_id,
        sale_org_detail.lv3_name,
        sale_org_detail.lv3_ccorg_cd,
        sale_org_detail.div_id,
        sale_org_detail.div_name,
        sale_org_detail.div_ccorg_cd,
        sale_org_detail.hdqt_id,
        sale_org_detail.hdqt_name,
        sale_org_detail.hdqt_ccorg_cd,
        sale_org_detail.team_id,
        sale_org_detail.team_name,
        sale_org_detail.team_ccorg_cd,
        rodr_org_detail.is_delivery   as rodr_is_delivery,
        rodr_org_detail.is_total_cc   as rodr_is_total_cc,
        rodr_org_detail.org_tp        as rodr_org_tp,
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
        ver_detail.tag
    from pl_sfdc_contract as sfdc_contract
    where
           ver_detail.tag      in (
            'C', 'P'
        )
        or ver_sfdc_detail.tag =  'C';
