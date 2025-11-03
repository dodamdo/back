// using common.project as common_project from '../project';
// using common.org_full_level_view as common_org_full_level_view from './org_full_level_view';

// namespace common;

// view project_view as
//      select
//           key ver,
//           key seq,
//           key prj_no,
//               prj_nm,
//               prj_year,
//               prj_month,
//               if_source,
//               rodr_ccorg_cd,
//               sale_ccorg_cd,
//               cstco_cd,
//               cstco_nm,
//               prj_prfm_str_dt,
//               prj_prfm_end_dt,
//               crov_div_yn,
//               ovse_biz_yn,
//               relsco_yn,
//               prj_tp_cd,
//               prj_tp_nm,
//               itsm_div_yn,
//               cnvg_biz_yn,
//               quote_issue_no,
//               quote_target_no,
//               si_os_div_cd,
//               biz_opp_no,
//               biz_opp_nm,
//               deal_stage_cd,
//               sales_ratio,
//               margin_rate,
//               dgtr_task_cd,
//               dgtr_task_nm,
//               biz_tp_account_cd,
//               biz_tp_account_nm,
//               cls_rsn_tp_cd,
//               cls_rsn_tp_nm,
//               bd_n1_cd,
//               bd_n2_cd,
//               bd_n3_cd,
//               bd_n4_cd,
//               bd_n5_cd,
//               bd_n6_cd,
//               deal_stage_chg_dt,
//               biz_opp_no_sfdc,
//               expected_contract_date,
//               cnrc_dt,
//               dt_tp,
//               tech_nm,
//               brand_nm,
//               sale_org_detail.is_delivery,
//               sale_org_detail.is_total_cc,
//               sale_org_detail.org_tp,
//               sale_org_detail.org_level,
//               sale_org_detail.org_id,
//               sale_org_detail.org_ccorg_cd,
//               sale_org_detail.org_order,
//               sale_org_detail.org_parent,
//               sale_org_detail.org_name,
//               sale_org_detail.lv1_id,
//               sale_org_detail.lv1_name,
//               sale_org_detail.lv1_ccorg_cd,
//               sale_org_detail.lv2_id,
//               sale_org_detail.lv2_name,
//               sale_org_detail.lv2_ccorg_cd,
//               sale_org_detail.lv3_id,
//               sale_org_detail.lv3_name,
//               sale_org_detail.lv3_ccorg_cd,
//               sale_org_detail.div_id,
//               sale_org_detail.div_name,
//               sale_org_detail.div_ccorg_cd,
//               sale_org_detail.hdqt_id,
//               sale_org_detail.hdqt_name,
//               sale_org_detail.hdqt_ccorg_cd,
//               sale_org_detail.team_id,
//               sale_org_detail.team_name,
//               sale_org_detail.team_ccorg_cd,
//               rodr_org_detail.is_delivery   as rodr_is_delivery,
//               rodr_org_detail.is_total_cc   as rodr_is_total_cc,
//               rodr_org_detail.org_tp        as rodr_org_tp,
//               rodr_org_detail.org_level     as rodr_org_level,
//               rodr_org_detail.org_id        as rodr_org_id,
//               rodr_org_detail.org_ccorg_cd  as rodr_org_ccorg_cd,
//               rodr_org_detail.org_order     as rodr_org_order,
//               rodr_org_detail.org_parent    as rodr_org_parent,
//               rodr_org_detail.org_name      as rodr_org_name,
//               rodr_org_detail.lv1_id        as rodr_lv1_id,
//               rodr_org_detail.lv1_name      as rodr_lv1_name,
//               rodr_org_detail.lv1_ccorg_cd  as rodr_lv1_ccorg_cd,
//               rodr_org_detail.lv2_id        as rodr_lv2_id,
//               rodr_org_detail.lv2_name      as rodr_lv2_name,
//               rodr_org_detail.lv2_ccorg_cd  as rodr_lv2_ccorg_cd,
//               rodr_org_detail.lv3_id        as rodr_lv3_id,
//               rodr_org_detail.lv3_name      as rodr_lv3_name,
//               rodr_org_detail.lv3_ccorg_cd  as rodr_lv3_ccorg_cd,
//               rodr_org_detail.div_id        as rodr_div_id,
//               rodr_org_detail.div_name      as rodr_div_name,
//               rodr_org_detail.div_ccorg_cd  as rodr_div_ccorg_cd,
//               rodr_org_detail.hdqt_id       as rodr_hdqt_id,
//               rodr_org_detail.hdqt_name     as rodr_hdqt_name,
//               rodr_org_detail.hdqt_ccorg_cd as rodr_hdqt_ccorg_cd,
//               rodr_org_detail.team_id       as rodr_team_id,
//               rodr_org_detail.team_name     as rodr_team_name,
//               rodr_org_detail.team_ccorg_cd as rodr_team_ccorg_cd
//      from (
//           select
//                *,
//                rodr_org_detail : Association to one common_org_full_level_view
//                                       on rodr_org_detail.org_ccorg_cd = $self.rodr_ccorg_cd,
//                sale_org_detail : Association to one common_org_full_level_view
//                                       on sale_org_detail.org_ccorg_cd = $self.sale_ccorg_cd
//           from (
//                select
//                     ver,
//                     ver_detail.year  as prj_year,
//                     ver_detail.month as prj_month,
//                     seq,
//                     prj_no,
//                     prj_nm,
//                     if_source,
//                     case
//                          when prj_ccorg_map_detail.rodr_ccorg_cd is not null
//                               then prj_ccorg_map_detail.rodr_ccorg_cd
//                          else rodr_ccorg_cd
//                     end              as rodr_ccorg_cd     : String(20),
//                     case
//                          when prj_ccorg_map_detail.sale_ccorg_cd is not null
//                               then prj_ccorg_map_detail.sale_ccorg_cd
//                          else sale_ccorg_cd
//                     end              as sale_ccorg_cd     : String(20),
//                     cstco_cd,
//                     case
//                          when cstco_account_map_detail.cstco_nm  is     null
//                               then cstco_detail.name
//                          else cstco_account_map_detail.cstco_nm
//                     end              as cstco_nm          : String(100),
//                     prj_prfm_str_dt,
//                     prj_prfm_end_dt,
//                     crov_div_yn,
//                     ovse_biz_yn,
//                     case
//                          when relsco_yn                          is     null
//                               then cstco_detail.relsco_yn
//                          else relsco_yn
//                     end              as relsco_yn         : Boolean,
//                     case
//                          when prj_map_detail.prj_tp_cd           is not null
//                               then prj_map_detail.prj_tp_cd
//                          when sfdc_detail.prj_tp_cd              is not null
//                               then sfdc_detail.prj_tp_cd
//                          else prj_tp_cd
//                     end              as prj_tp_cd         : String(20),
//                     case
//                          when prj_map_detail.prj_tp_cd           is not null
//                               then prj_map_detail.prj_tp_detail.prj_tp_nm
//                          when sfdc_detail.prj_tp_nm              is not null
//                               and sfdc_detail.prj_tp_nm          <>     ''
//                               then sfdc_detail.prj_tp_nm
//                          when prj_tp_nm                          is     null
//                               then prj_tp_detail.prj_tp_nm
//                          else prj_tp_nm
//                     end              as prj_tp_nm         : String(20),
//                     itsm_div_yn,
//                     cnvg_biz_yn,
//                     quote_issue_no,
//                     quote_target_no,
//                     si_os_div_cd,
//                     sfdc_detail.biz_opp_no,
//                     sfdc_detail.biz_opp_nm,
//                     sfdc_detail.deal_stage_cd,
//                     sfdc_detail.sales_ratio,
//                     sfdc_detail.margin_rate,
//                     case
//                          when prj_map_detail.dgtr_task_cd        is not null
//                               then prj_map_detail.dgtr_task_cd
//                          else sfdc_detail.dgtr_task_cd
//                     end              as dgtr_task_cd      : String(30),
//                     case
//                          when prj_map_detail.dgtr_task_cd        is not null
//                               then prj_map_detail.dgtr_task_detail.dgtr_task_nm
//                          else sfdc_detail.dgtr_task_nm
//                     end              as dgtr_task_nm      : String(30),
//                     case
//                          when cstco_detail.biz_tp_account_cd     is not null
//                               then cstco_detail.biz_tp_account_cd
//                          when (
//                                    sfdc_detail.biz_tp_account_cd    is null
//                                    or sfdc_detail.biz_tp_account_cd =  ''
//                               )
//                               then cstco_account_map_detail.biz_tp_account_cd
//                          else sfdc_detail.biz_tp_account_cd
//                     end              as biz_tp_account_cd : String(30),
//                     case
//                          when cstco_detail.biz_tp_account_nm     is not null
//                               then cstco_detail.biz_tp_account_nm
//                          when (
//                                    sfdc_detail.biz_tp_account_cd    is null
//                                    or sfdc_detail.biz_tp_account_cd =  ''
//                               )
//                               then cstco_account_map_detail.biz_tp_account_nm
//                          else sfdc_detail.biz_tp_account_nm
//                     end              as biz_tp_account_nm : String(30),
//                     sfdc_detail.cls_rsn_tp_cd,
//                     sfdc_detail.cls_rsn_tp_nm,
//                     case
//                          when prj_map_detail.bd_n1_cd            is not null
//                               then prj_map_detail.bd_n1_cd
//                          else prj_tp_detail.bd_n1_cd
//                     end              as bd_n1_cd          : String(20),
//                     case
//                          when sfdc_detail.bd_n2_cd               is not null
//                               and sfdc_detail.bd_n2_cd           <>     ''
//                               then sfdc_detail.bd_n2_cd
//                          when prj_map_detail.bd_n2_cd            is not null
//                               then prj_map_detail.bd_n2_cd
//                          else prj_tp_detail.bd_n2_cd
//                     end              as bd_n2_cd          : String(20)  @title: 'BD2'  @description: '[1순위] SFDC 인터페이스 정보<br>[2순위] 프로젝트 마스터 커스터마이징<br>[3순위] 프로젝트 타입 기준',
//                     prj_map_detail.bd_n3_cd,
//                     prj_map_detail.bd_n4_cd,
//                     prj_map_detail.bd_n5_cd,
//                     prj_map_detail.bd_n6_cd,
//                     sfdc_detail.deal_stage_chg_dt,
//                     sfdc_detail.biz_opp_no_sfdc,
//                     sfdc_detail.expected_contract_date,
//                     cnrc_dt,
//                     dt_tp,
//                     tech_nm,
//                     brand_nm
//                from common_project
//                where
//                     ver_detail.tag in (
//                          'C', 'Y'
//                     )
//           )
//      );



// // using common.project as common_project from '../project';
// // using common.org_full_level_view as common_org_full_level_view from './org_full_level_view';

// // namespace common;

// // view project_view as
// //      select
// //           key ver,
// //           key seq,
// //           key prj_no,
// //               prj_nm,
// //               prj_year,
// //               prj_month,
// //               if_source,
// //               rodr_ccorg_cd,
// //               sale_ccorg_cd,
// //               cstco_cd,
// //               cstco_nm,
// //               prj_prfm_str_dt,
// //               prj_prfm_end_dt,
// //               crov_div_yn,
// //               ovse_biz_yn,
// //               relsco_yn,
// //               prj_tp_cd,
// //               prj_tp_nm,
// //               itsm_div_yn,
// //               cnvg_biz_yn,
// //               quote_issue_no,
// //               quote_target_no,
// //               si_os_div_cd,
// //               biz_opp_no,
// //               biz_opp_nm,
// //               deal_stage_cd,
// //               sales_ratio,
// //               margin_rate,
// //               dgtr_task_cd,
// //               dgtr_task_nm,
// //               biz_tp_account_cd,
// //               biz_tp_account_nm,
// //               cls_rsn_tp_cd,
// //               cls_rsn_tp_nm,
// //               bd_n1_cd,
// //               bd_n2_cd,
// //               bd_n3_cd,
// //               bd_n4_cd,
// //               bd_n5_cd,
// //               bd_n6_cd,
// //               deal_stage_chg_dt,
// //               biz_opp_no_sfdc,
// //               expected_contract_date,
// //               cnrc_dt,
// //               dt_tp,
// //               tech_nm,
// //               brand_nm,
// //               sale_org_detail.is_delivery,
// //               sale_org_detail.is_total_cc,
// //               sale_org_detail.org_tp,
// //               sale_org_detail.org_level,
// //               sale_org_detail.org_id,
// //               sale_org_detail.org_ccorg_cd,
// //               sale_org_detail.org_order,
// //               sale_org_detail.org_parent,
// //               sale_org_detail.org_name,
// //               sale_org_detail.lv1_id,
// //               sale_org_detail.lv1_name,
// //               sale_org_detail.lv1_ccorg_cd,
// //               sale_org_detail.lv2_id,
// //               sale_org_detail.lv2_name,
// //               sale_org_detail.lv2_ccorg_cd,
// //               sale_org_detail.lv3_id,
// //               sale_org_detail.lv3_name,
// //               sale_org_detail.lv3_ccorg_cd,
// //               sale_org_detail.div_id,
// //               sale_org_detail.div_name,
// //               sale_org_detail.div_ccorg_cd,
// //               sale_org_detail.hdqt_id,
// //               sale_org_detail.hdqt_name,
// //               sale_org_detail.hdqt_ccorg_cd,
// //               sale_org_detail.team_id,
// //               sale_org_detail.team_name,
// //               sale_org_detail.team_ccorg_cd,
// //               rodr_org_detail.is_delivery   as rodr_is_delivery,
// //               rodr_org_detail.is_total_cc   as rodr_is_total_cc,
// //               rodr_org_detail.org_tp        as rodr_org_tp,
// //               rodr_org_detail.org_level     as rodr_org_level,
// //               rodr_org_detail.org_id        as rodr_org_id,
// //               rodr_org_detail.org_ccorg_cd  as rodr_org_ccorg_cd,
// //               rodr_org_detail.org_order     as rodr_org_order,
// //               rodr_org_detail.org_parent    as rodr_org_parent,
// //               rodr_org_detail.org_name      as rodr_org_name,
// //               rodr_org_detail.lv1_id        as rodr_lv1_id,
// //               rodr_org_detail.lv1_name      as rodr_lv1_name,
// //               rodr_org_detail.lv1_ccorg_cd  as rodr_lv1_ccorg_cd,
// //               rodr_org_detail.lv2_id        as rodr_lv2_id,
// //               rodr_org_detail.lv2_name      as rodr_lv2_name,
// //               rodr_org_detail.lv2_ccorg_cd  as rodr_lv2_ccorg_cd,
// //               rodr_org_detail.lv3_id        as rodr_lv3_id,
// //               rodr_org_detail.lv3_name      as rodr_lv3_name,
// //               rodr_org_detail.lv3_ccorg_cd  as rodr_lv3_ccorg_cd,
// //               rodr_org_detail.div_id        as rodr_div_id,
// //               rodr_org_detail.div_name      as rodr_div_name,
// //               rodr_org_detail.div_ccorg_cd  as rodr_div_ccorg_cd,
// //               rodr_org_detail.hdqt_id       as rodr_hdqt_id,
// //               rodr_org_detail.hdqt_name     as rodr_hdqt_name,
// //               rodr_org_detail.hdqt_ccorg_cd as rodr_hdqt_ccorg_cd,
// //               rodr_org_detail.team_id       as rodr_team_id,
// //               rodr_org_detail.team_name     as rodr_team_name,
// //               rodr_org_detail.team_ccorg_cd as rodr_team_ccorg_cd
// //      from (
// //           select
// //                *,
// //                rodr_org_detail : Association to one common_org_full_level_view
// //                                       on rodr_org_detail.org_ccorg_cd = $self.rodr_ccorg_cd,
// //                sale_org_detail : Association to one common_org_full_level_view
// //                                       on sale_org_detail.org_ccorg_cd = $self.sale_ccorg_cd
// //           from (
// //                select
// //                     ver,
// //                     ver_detail.year  as prj_year,
// //                     ver_detail.month as prj_month,
// //                     seq,
// //                     prj_no,
// //                     prj_nm,
// //                     if_source,
// //                     case
// //                          when prj_ccorg_map_detail.rodr_ccorg_cd is not null
// //                               then prj_ccorg_map_detail.rodr_ccorg_cd
// //                          else rodr_ccorg_cd
// //                     end              as rodr_ccorg_cd     : String(20),
// //                     case
// //                          when prj_ccorg_map_detail.sale_ccorg_cd is not null
// //                               then prj_ccorg_map_detail.sale_ccorg_cd
// //                          else sale_ccorg_cd
// //                     end              as sale_ccorg_cd     : String(20),
// //                     cstco_cd,
// //                     case
// //                          when cstco_account_map_detail.cstco_nm  is     null
// //                               then cstco_detail.name
// //                          else cstco_account_map_detail.cstco_nm
// //                     end              as cstco_nm          : String(100),
// //                     prj_prfm_str_dt,
// //                     prj_prfm_end_dt,
// //                     crov_div_yn,
// //                     ovse_biz_yn,
// //                     case
// //                          when relsco_yn                          is     null
// //                               then cstco_detail.relsco_yn
// //                          else relsco_yn
// //                     end              as relsco_yn         : Boolean,
// //                     case
// //                          when prj_map_detail.prj_tp_cd           is not null
// //                               then prj_map_detail.prj_tp_cd
// //                          when sfdc_detail.prj_tp_cd              is not null
// //                               then sfdc_detail.prj_tp_cd
// //                          else prj_tp_cd
// //                     end              as prj_tp_cd         : String(20),
// //                     case
// //                          when prj_map_detail.prj_tp_cd           is not null
// //                               then prj_map_detail.prj_tp_detail.prj_tp_nm
// //                          when sfdc_detail.prj_tp_nm              is not null
// //                               and sfdc_detail.prj_tp_nm          <>     ''
// //                               then sfdc_detail.prj_tp_nm
// //                          when prj_tp_nm                          is     null
// //                               then prj_tp_detail.prj_tp_nm
// //                          else prj_tp_nm
// //                     end              as prj_tp_nm         : String(20),
// //                     itsm_div_yn,
// //                     cnvg_biz_yn,
// //                     quote_issue_no,
// //                     quote_target_no,
// //                     si_os_div_cd,
// //                     sfdc_detail.biz_opp_no,
// //                     sfdc_detail.biz_opp_nm,
// //                     sfdc_detail.deal_stage_cd,
// //                     sfdc_detail.sales_ratio,
// //                     sfdc_detail.margin_rate,
// //                     case
// //                          when prj_map_detail.dgtr_task_cd        is not null
// //                               then prj_map_detail.dgtr_task_cd
// //                          else sfdc_detail.dgtr_task_cd
// //                     end              as dgtr_task_cd      : String(30),
// //                     case
// //                          when prj_map_detail.dgtr_task_cd        is not null
// //                               then prj_map_detail.dgtr_task_detail.dgtr_task_nm
// //                          else sfdc_detail.dgtr_task_nm
// //                     end              as dgtr_task_nm      : String(30),
// //                     case
// //                          when cstco_detail.biz_tp_account_cd     is not null
// //                               then cstco_detail.biz_tp_account_cd
// //                          when (
// //                                    sfdc_detail.biz_tp_account_cd    is null
// //                                    or sfdc_detail.biz_tp_account_cd =  ''
// //                               )
// //                               then cstco_account_map_detail.biz_tp_account_cd
// //                          else sfdc_detail.biz_tp_account_cd
// //                     end              as biz_tp_account_cd : String(30),
// //                     case
// //                          when cstco_detail.biz_tp_account_nm     is not null
// //                               then cstco_detail.biz_tp_account_nm
// //                          when (
// //                                    sfdc_detail.biz_tp_account_cd    is null
// //                                    or sfdc_detail.biz_tp_account_cd =  ''
// //                               )
// //                               then cstco_account_map_detail.biz_tp_account_nm
// //                          else sfdc_detail.biz_tp_account_nm
// //                     end              as biz_tp_account_nm : String(30),
// //                     sfdc_detail.cls_rsn_tp_cd,
// //                     sfdc_detail.cls_rsn_tp_nm,
// //                     case
// //                          when prj_map_detail.bd_n1_cd            is not null
// //                               then prj_map_detail.bd_n1_cd
// //                          else prj_tp_detail.bd_n1_cd
// //                     end              as bd_n1_cd          : String(20),
// //                     case
// //                          when sfdc_detail.bd_n2_cd               is not null
// //                               and sfdc_detail.bd_n2_cd           <>     ''
// //                               then sfdc_detail.bd_n2_cd
// //                          when prj_map_detail.bd_n2_cd            is not null
// //                               then prj_map_detail.bd_n2_cd
// //                          else prj_tp_detail.bd_n2_cd
// //                     end              as bd_n2_cd          : String(20)  @title: 'BD2'  @description: '[1순위] SFDC 인터페이스 정보<br>[2순위] 프로젝트 마스터 커스터마이징<br>[3순위] 프로젝트 타입 기준',
// //                     prj_map_detail.bd_n3_cd,
// //                     prj_map_detail.bd_n4_cd,
// //                     prj_map_detail.bd_n5_cd,
// //                     prj_map_detail.bd_n6_cd,
// //                     sfdc_detail.deal_stage_chg_dt,
// //                     sfdc_detail.biz_opp_no_sfdc,
// //                     sfdc_detail.expected_contract_date,
// //                     cnrc_dt,
// //                     dt_tp,
// //                     tech_nm,
// //                     brand_nm
// //                from common_project
// //                where
// //                     ver_detail.tag in (
// //                          'C', 'Y'
// //                     )
// //           )
// //      );
