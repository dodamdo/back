using common.project as common_project from '../project';

namespace common;

view project_view as
     select
          ver,
          ver_detail.year  as prj_year,
          ver_detail.month as prj_month,
          ver_detail.tag,
          seq,
          prj_no,
          prj_nm,
          if_source,
          case
               when os_prj_detail.rodr_ccorg_cd is not null
                    then os_prj_detail.rodr_ccorg_cd
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_ccorg_cd
               else rodr_ccorg_cd
          end              as rodr_ccorg_cd      : String(20),
          case
               when os_prj_detail.sale_ccorg_cd is not null
                    then os_prj_detail.sale_ccorg_cd
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_ccorg_cd
               else sale_ccorg_cd
          end              as sale_ccorg_cd      : String(20),
          cstco_cd,
          case
               when cstco_account_map_detail.cstco_nm is null
                    then cstco_detail.name
               else cstco_account_map_detail.cstco_nm
          end              as cstco_nm           : String(100),
          prj_prfm_str_dt,
          prj_prfm_end_dt,
          crov_div_yn,
          ovse_biz_yn,
          case
               when relsco_yn is null
                    then cstco_detail.relsco_yn
               when if_source = 'WG'
                    then true
               else relsco_yn
          end              as relsco_yn          : Boolean,
          case
               when prj_map_detail.prj_tp_cd is not null
                    then prj_map_detail.prj_tp_cd
               when prj_tp_cd is not null
                    then prj_tp_cd
               when sfdc_detail.prj_tp_cd is not null
                    then sfdc_detail.prj_tp_cd
               else prj_tp_cd
          end              as prj_tp_cd          : String(20),
          case
               when prj_map_detail.prj_tp_cd is not null
                    then prj_map_detail.prj_tp_detail.prj_tp_nm
               when prj_tp_cd is not null
                    and prj_tp_nm is null
                    then prj_tp_detail.prj_tp_nm
               when sfdc_detail.prj_tp_nm is not null
                    and sfdc_detail.prj_tp_nm <> ''
                    then sfdc_detail.prj_tp_nm
               else prj_tp_nm
          end              as prj_tp_nm          : String(20),
          itsm_div_yn,
          cnvg_biz_yn,
          quote_issue_no,
          quote_target_no,
          si_os_div_cd,
          case
               when biz_opp_no is null
                    then sfdc_detail.biz_opp_no
               else biz_opp_no
          end              as biz_opp_no         : String(30),
          sfdc_detail.biz_opp_nm,
          sfdc_detail.deal_stage_cd,
          sfdc_detail.sales_ratio,
          sfdc_detail.margin_rate,
          case
               when prj_map_detail.dgtr_task_cd is not null
                    then prj_map_detail.dgtr_task_cd
               else sfdc_detail.dgtr_task_cd
          end              as dgtr_task_cd       : String(30),
          case
               when prj_map_detail.dgtr_task_cd is not null
                    and prj_map_detail.dgtr_task_detail.tag = ver_detail.tag
                    then prj_map_detail.dgtr_task_detail.dgtr_task_nm
               else sfdc_detail.dgtr_task_nm
          end              as dgtr_task_nm       : String(30),
          case
               when cstco_detail.biz_tp_account_cd is not null
                    then cstco_detail.biz_tp_account_cd
               when (
                         sfdc_detail.biz_tp_account_cd    is null
                         or sfdc_detail.biz_tp_account_cd =  ''
                    )
                    then cstco_account_map_detail.biz_tp_account_cd
               else sfdc_detail.biz_tp_account_cd
          end              as biz_tp_account_cd  : String(30),
          case
               when cstco_detail.biz_tp_account_nm is not null
                    then cstco_detail.biz_tp_account_nm
               when (
                         sfdc_detail.biz_tp_account_cd    is null
                         or sfdc_detail.biz_tp_account_cd =  ''
                    )
                    then cstco_account_map_detail.biz_tp_account_nm
               else sfdc_detail.biz_tp_account_nm
          end              as biz_tp_account_nm  : String(30),
          sfdc_detail.cls_rsn_tp_cd,
          sfdc_detail.cls_rsn_tp_nm,
          case
               when prj_map_detail.bd_n1_cd is not null
                    then prj_map_detail.bd_n1_cd
               when prj_tp_detail.bd_n1_cd is not null
                    then prj_tp_detail.bd_n1_cd
               when sfdc_detail.prj_tp_cd is not null
                    then sfdc_detail.prj_tp_detail.bd_n1_cd
               else prj_tp_detail.bd_n1_cd
          end              as bd_n1_cd           : String(20),
          case
               when prj_map_detail.bd_n2_cd is not null
                    then prj_map_detail.bd_n2_cd
               when prj_tp_detail.bd_n2_cd is not null
                    then prj_tp_detail.bd_n2_cd
               when sfdc_detail.bd_n2_cd is not null
                    and sfdc_detail.bd_n2_cd <> ''
                    then sfdc_detail.bd_n2_cd
               when sfdc_detail.prj_tp_cd is not null
                    then sfdc_detail.prj_tp_detail.bd_n2_cd
               else prj_tp_detail.bd_n2_cd
          end              as bd_n2_cd           : String(20)  @title: 'BD2'  @description: '[1순위] SFDC 인터페이스 정보<br>[2순위] 프로젝트 마스터 커스터마이징<br>[3순위] 프로젝트 타입 기준',
          prj_map_detail.bd_n3_cd,
          prj_map_detail.bd_n4_cd,
          prj_map_detail.bd_n5_cd,
          prj_map_detail.bd_n6_cd,
          sfdc_detail.deal_stage_chg_dt,
          sfdc_detail.biz_opp_no_sfdc,
          sfdc_detail.expected_contract_date,
          cnrc_dt,
          dt_tp,
          tech_nm,
          brand_nm,
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.is_delivery
               else sale_org_detail.is_delivery
          end              as is_delivery        : Boolean,
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.is_total_cc
               else sale_org_detail.is_total_cc
          end              as is_total_cc        : Boolean,
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.org_tp
               else sale_org_detail.org_tp
          end              as org_tp             : String(20),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.org_level
               else sale_org_detail.org_level
          end              as org_level          : String(10),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.org_id
               else sale_org_detail.org_id
          end              as org_id             : String(20),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.org_ccorg_cd
               else sale_org_detail.org_ccorg_cd
          end              as org_ccorg_cd       : String(8),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.org_order
               else sale_org_detail.org_order
          end              as org_order          : String(100),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.org_parent
               else sale_org_detail.org_parent
          end              as org_parent         : String(10),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.org_name
               else sale_org_detail.org_name
          end              as org_name           : String(50),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.lv1_id
               else sale_org_detail.lv1_id
          end              as lv1_id             : String(20),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.lv1_name
               else sale_org_detail.lv1_name
          end              as lv1_name           : String(50),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.lv1_ccorg_cd
               else sale_org_detail.lv1_ccorg_cd
          end              as lv1_ccorg_cd       : String(8),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.lv2_id
               else sale_org_detail.lv2_id
          end              as lv2_id             : String(20),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.lv2_name
               else sale_org_detail.lv2_name
          end              as lv2_name           : String(50),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.lv2_ccorg_cd
               else sale_org_detail.lv2_ccorg_cd
          end              as lv2_ccorg_cd       : String(8),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.lv3_id
               else sale_org_detail.lv3_id
          end              as lv3_id             : String(20),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.lv3_name
               else sale_org_detail.lv3_name
          end              as lv3_name           : String(50),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.lv3_ccorg_cd
               else sale_org_detail.lv3_ccorg_cd
          end              as lv3_ccorg_cd       : String(8),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.div_id
               else sale_org_detail.div_id
          end              as div_id             : String(20),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.div_name
               else sale_org_detail.div_name
          end              as div_name           : String(50),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.div_ccorg_cd
               else sale_org_detail.div_ccorg_cd
          end              as div_ccorg_cd       : String(8),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.hdqt_id
               else sale_org_detail.hdqt_id
          end              as hdqt_id            : String(20),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.hdqt_name
               else sale_org_detail.hdqt_name
          end              as hdqt_name          : String(50),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.hdqt_ccorg_cd
               else sale_org_detail.hdqt_ccorg_cd
          end              as hdqt_ccorg_cd      : String(8),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.team_id
               else sale_org_detail.team_id
          end              as team_id            : String(20),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.team_name
               else sale_org_detail.team_name
          end              as team_name          : String(50),
          case
               when prj_ccorg_map_detail.sale_ccorg_cd is not null
                    then prj_ccorg_map_detail.sale_org_detail.team_ccorg_cd
               else sale_org_detail.team_ccorg_cd
          end              as team_ccorg_cd      : String(8),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.is_delivery
               else rodr_org_detail.is_delivery
          end              as rodr_is_delivery   : Boolean,
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.is_total_cc
               else rodr_org_detail.is_total_cc
          end              as rodr_is_total_cc   : Boolean,
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.org_tp
               else rodr_org_detail.org_tp
          end              as rodr_org_tp        : String(20),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.org_level
               else rodr_org_detail.org_level
          end              as rodr_org_level     : String(10),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.org_id
               else rodr_org_detail.org_id
          end              as rodr_org_id        : String(20),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.org_ccorg_cd
               else rodr_org_detail.org_ccorg_cd
          end              as rodr_org_ccorg_cd  : String(8),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.org_order
               else rodr_org_detail.org_order
          end              as rodr_org_order     : String(100),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.org_parent
               else rodr_org_detail.org_parent
          end              as rodr_org_parent    : String(10),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.org_name
               else rodr_org_detail.org_name
          end              as rodr_org_name      : String(50),

          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.lv1_id
               else rodr_org_detail.lv1_id
          end              as rodr_lv1_id        : String(20),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.lv1_name
               else rodr_org_detail.lv1_name
          end              as rodr_lv1_name      : String(50),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.lv1_ccorg_cd
               else rodr_org_detail.lv1_ccorg_cd
          end              as rodr_lv1_ccorg_cd  : String(8),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.lv2_id
               else rodr_org_detail.lv2_id
          end              as rodr_lv2_id        : String(20),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.lv2_name
               else rodr_org_detail.lv2_name
          end              as rodr_lv2_name      : String(50),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.lv2_ccorg_cd
               else rodr_org_detail.lv2_ccorg_cd
          end              as rodr_lv2_ccorg_cd  : String(8),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.lv3_id
               else rodr_org_detail.lv3_id
          end              as rodr_lv3_id        : String(20),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.lv3_name
               else rodr_org_detail.lv3_name
          end              as rodr_lv3_name      : String(50),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.lv3_ccorg_cd
               else rodr_org_detail.lv3_ccorg_cd
          end              as rodr_lv3_ccorg_cd  : String(8),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.div_id
               else rodr_org_detail.div_id
          end              as rodr_div_id        : String(20),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.div_name
               else rodr_org_detail.div_name
          end              as rodr_div_name      : String(50),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.div_ccorg_cd
               else rodr_org_detail.div_ccorg_cd
          end              as rodr_div_ccorg_cd  : String(8),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.hdqt_id
               else rodr_org_detail.hdqt_id
          end              as rodr_hdqt_id       : String(20),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.hdqt_name
               else rodr_org_detail.hdqt_name
          end              as rodr_hdqt_name     : String(50),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.hdqt_ccorg_cd
               else rodr_org_detail.hdqt_ccorg_cd
          end              as rodr_hdqt_ccorg_cd : String(8),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.team_id
               else rodr_org_detail.team_id
          end              as rodr_team_id       : String(20),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.team_name
               else rodr_org_detail.team_name
          end              as rodr_team_name     : String(50),
          case
               when prj_ccorg_map_detail.rodr_ccorg_cd is not null
                    then prj_ccorg_map_detail.rodr_org_detail.team_ccorg_cd
               else rodr_org_detail.team_ccorg_cd
          end              as rodr_team_ccorg_cd : String(8)
     from common_project
     where
                                       ver_detail.tag                       in (
               'C', 'Y', 'P'
          )
          and (
                                       prj_map_detail.dgtr_task_detail.ver  is null
               or (
                    (
                                       prj_map_detail.dgtr_task_detail.ver  =  ver_detail.ver
                         and           prj_map_detail.dgtr_task_detail.tag  =  'P'
                    )
                    or (
                         (
                                       prj_map_detail.dgtr_task_detail.ver  =  ver_detail.ver
                              or (
                                       prj_map_detail.dgtr_task_detail.ver  <> ver_detail.ver
                                   and prj_map_detail.dgtr_task_detail.year <> substr(
                                        ver_detail.ver, 2, 4
                                   )
                              )
                         )
                         and           prj_map_detail.dgtr_task_detail.tag  =  'C'
                    )
               )
          );
