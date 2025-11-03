using common.project_view as common_project_view from '../view/project_view';
using common.project_master_cust_map as common_project_master_cust_map from '../project_master_cust_map';
using common.version as common_version from '../version';
using pl.wideview_view as pl_wideview_view from '../../pl/view/wideview_view';
using common.org_full_level_view as common_org_full_level_view from '../../common/view/org_full_level_view';

namespace common;


/**
 * 프로젝트 수기관리 화면 조회용 뷰
 */
view project_master_cust_map_view as
     select
              // key ver,
              //     case
              //          when map.prj_no is null
              //               then false
              //          else true
              //     end as map_yn            : Boolean, // project_master_cust_map에 있는 프로젝트일 때 true
              //     prj_year,
              //     prj_month,
              // key seq,
          key prj.ver,
          key prj.prj_year,
          key prj.prj_month,
          key prj.tag,
          key prj.seq,
          key prj.prj_no,
          key prj.if_source,
          key map.platform_cstco_cd,
          key map.platform_biz_opp_no,
          key map.platform_quote_issue_no,
          key map.platform_quote_target_no,
              @Common.Editable: true
              map.memo,
              ifnull(
                   map.prj_nm, prj.prj_nm
              ) as prj_nm             : String(300),

              ifnull(
                   map.rodr_ccorg_cd, prj.rodr_ccorg_cd
              ) as rodr_ccorg_cd      : String(20),

              @Common.Editable: true
              ifnull(
                   map.sale_ccorg_cd, prj.sale_ccorg_cd
              ) as sale_ccorg_cd      : String(20),

              @Common.Editable: true
              ifnull(
                   map.cstco_cd, prj.cstco_cd
              ) as cstco_cd           : String(20),

              @Common.Editable: true
              ifnull(
                   map.cstco_nm, prj.cstco_nm
              ) as cstco_nm           : String(100),

              @Common.Editable: true
              ifnull(
                   map.prj_prfm_str_dt, prj.prj_prfm_str_dt
              ) as prj_prfm_str_dt    : Date,

              @Common.Editable: true
              ifnull(
                   map.prj_prfm_end_dt, prj.prj_prfm_end_dt
              ) as prj_prfm_end_dt    : Date,

              crov_div_yn,

              @Common.Editable: true
              ifnull(
                   map.ovse_biz_yn, prj.ovse_biz_yn
              ) as ovse_biz_yn        : Boolean,

              @Common.Editable: true
              ifnull(
                   map.relsco_yn, prj.relsco_yn
              ) as relsco_yn          : Boolean,

              @Common.Editable: true
              ifnull(
                   map.prj_tp_cd, prj.prj_tp_cd
              ) as prj_tp_cd          : String(20),

              @Common.Editable: true
              ifnull(
                   map.prj_tp_nm, prj.prj_tp_nm
              ) as prj_tp_nm          : String(20),

              @Common.Editable: true
              ifnull(
                   map.itsm_div_yn, prj.itsm_div_yn
              ) as itsm_div_yn        : Boolean,

              @Common.Editable: true
              ifnull(
                   map.cnvg_biz_yn, prj.cnvg_biz_yn
              ) as cnvg_biz_yn        : Boolean,

              @Common.Editable: true
              ifnull(
                   map.quote_issue_no, prj.quote_issue_no
              ) as quote_issue_no     : String(20),

              @Common.Editable: true
              ifnull(
                   map.quote_target_no, prj.quote_target_no
              ) as quote_target_no    : String(20),

              @Common.Editable: true
              ifnull(
                   map.si_os_div_cd, prj.si_os_div_cd
              ) as si_os_div_cd       : String(20),

              @Common.Editable: true
              ifnull(
                   map.biz_opp_no, prj.biz_opp_no
              ) as biz_opp_no         : String(30),

              @Common.Editable: true
              ifnull(
                   map.biz_opp_nm, prj.biz_opp_nm
              ) as biz_opp_nm         : String(120),

              @Common.Editable: true
              ifnull(
                   map.deal_stage_cd, prj.deal_stage_cd
              ) as deal_stage_cd      : String(20),

              sales_ratio,

              @Common.Editable: true
              ifnull(
                   map.margin_rate, prj.margin_rate
              ) as margin_rate        : Decimal(5, 2),

              @Common.Editable: true
              ifnull(
                   map.dgtr_task_cd, prj.dgtr_task_cd
              ) as dgtr_task_cd       : String(30),

              @Common.Editable: true
              ifnull(
                   map.dgtr_task_nm, prj.dgtr_task_nm
              ) as dgtr_task_nm       : String(30),

              @Common.Editable: true
              ifnull(
                   map.biz_tp_account_cd, prj.biz_tp_account_cd
              ) as biz_tp_account_cd  : String(30),

              @Common.Editable: true
              ifnull(
                   map.biz_tp_account_nm, prj.biz_tp_account_nm
              ) as biz_tp_account_nm  : String(120),

              @Common.Editable: true
              ifnull(
                   map.cls_rsn_tp_cd, prj.cls_rsn_tp_cd
              ) as cls_rsn_tp_cd      : String(30),

              @Common.Editable: true
              ifnull(
                   map.cls_rsn_tp_nm, prj.cls_rsn_tp_nm
              ) as cls_rsn_tp_nm      : String(30),

              @Common.Editable: true
              ifnull(
                   map.bd_n1_cd, prj.bd_n1_cd
              ) as bd_n1_cd           : String(20),

              @Common.Editable: true
              ifnull(
                   map.bd_n2_cd, prj.bd_n2_cd
              ) as bd_n2_cd           : String(20),

              @Common.Editable: true
              ifnull(
                   map.bd_n3_cd, prj.bd_n3_cd
              ) as bd_n3_cd           : String(20),

              @Common.Editable: true
              ifnull(
                   map.bd_n4_cd, prj.bd_n4_cd
              ) as bd_n4_cd           : String(20),

              @Common.Editable: true
              ifnull(
                   map.bd_n5_cd, prj.bd_n5_cd
              ) as bd_n5_cd           : String(20),

              @Common.Editable: true
              ifnull(
                   map.bd_n6_cd, prj.bd_n6_cd
              ) as bd_n6_cd           : String(20),

              deal_stage_chg_dt,

              biz_opp_no_sfdc,

              expected_contract_date,

              @Common.Editable: true
              ifnull(
                   map.cnrc_dt, prj.cnrc_dt
              ) as cnrc_dt            : Date,

              @Common.Editable: true
              ifnull(
                   map.dt_tp, prj.dt_tp
              ) as dt_tp              : String(20),

              @Common.Editable: true
              ifnull(
                   map.tech_nm, prj.tech_nm
              ) as tech_nm            : String(20),

              @Common.Editable: true
              ifnull(
                   map.brand_nm, prj.brand_nm
              ) as brand_nm           : String(100),
              exclude_actual_yn,
              exclude_forecast_yn,
              //     platform_cstco_cd,
              //     platform_biz_opp_no,
              //     platform_quote_issue_no,
              //     platform_quote_target_no,
              ifnull(
                   map_sale_org.is_delivery, prj.is_delivery
              ) as is_delivery        : Boolean,
              ifnull(
                   map_sale_org.is_total_cc, prj.is_total_cc
              ) as is_total_cc        : Boolean,
              ifnull(
                   map_sale_org.org_tp, prj.org_tp
              ) as org_tp             : String(20),
              ifnull(
                   map_sale_org.org_level, prj.org_level
              ) as org_level          : String(10),
              ifnull(
                   map_sale_org.org_id, prj.org_id
              ) as org_id             : String(20),
              ifnull(
                   map_sale_org.org_ccorg_cd, prj.org_ccorg_cd
              ) as org_ccorg_cd       : String(8),
              ifnull(
                   map_sale_org.org_order, prj.org_order
              ) as org_order          : String(100),
              ifnull(
                   map_sale_org.org_parent, prj.org_parent
              ) as org_parent         : String(10),
              ifnull(
                   map_sale_org.org_name, prj.org_name
              ) as org_name           : String(50),
              ifnull(
                   map_sale_org.lv1_id, prj.lv1_id
              ) as lv1_id             : String(20),
              ifnull(
                   map_sale_org.lv1_name, prj.lv1_name
              ) as lv1_name           : String(50),
              ifnull(
                   map_sale_org.lv1_ccorg_cd, prj.lv1_ccorg_cd
              ) as lv1_ccorg_cd       : String(8),
              ifnull(
                   map_sale_org.lv2_id, prj.lv2_id
              ) as lv2_id             : String(20),
              ifnull(
                   map_sale_org.lv2_name, prj.lv2_name
              ) as lv2_name           : String(50),
              ifnull(
                   map_sale_org.lv2_ccorg_cd, prj.lv2_ccorg_cd
              ) as lv2_ccorg_cd       : String(8),
              ifnull(
                   map_sale_org.lv3_id, prj.lv3_id
              ) as lv3_id             : String(20),
              ifnull(
                   map_sale_org.lv3_name, prj.lv3_name
              ) as lv3_name           : String(50),
              ifnull(
                   map_sale_org.lv3_ccorg_cd, prj.lv3_ccorg_cd
              ) as lv3_ccorg_cd       : String(8),
              ifnull(
                   map_sale_org.div_id, prj.div_id
              ) as div_id             : String(20),
              ifnull(
                   map_sale_org.div_name, prj.div_name
              ) as div_name           : String(50),
              ifnull(
                   map_sale_org.div_ccorg_cd, prj.div_ccorg_cd
              ) as div_ccorg_cd       : String(8),
              ifnull(
                   map_sale_org.hdqt_id, prj.hdqt_id
              ) as hdqt_id            : String(20),
              ifnull(
                   map_sale_org.hdqt_name, prj.hdqt_name
              ) as hdqt_name          : String(50),
              ifnull(
                   map_sale_org.hdqt_ccorg_cd, prj.hdqt_ccorg_cd
              ) as hdqt_ccorg_cd      : String(8),
              ifnull(
                   map_sale_org.team_id, prj.team_id
              ) as team_id            : String(20),
              ifnull(
                   map_sale_org.team_name, prj.team_name
              ) as team_name          : String(50),
              ifnull(
                   map_sale_org.team_ccorg_cd, prj.team_ccorg_cd
              ) as team_ccorg_cd      : String(8),
              ifnull(
                   map_rodr_org.is_delivery, prj.rodr_is_delivery
              ) as rodr_is_delivery   : Boolean,
              ifnull(
                   map_rodr_org.is_total_cc, prj.rodr_is_total_cc
              ) as rodr_is_total_cc   : Boolean,
              ifnull(
                   map_rodr_org.org_tp, prj.rodr_org_tp
              ) as rodr_org_tp        : String(20),
              ifnull(
                   map_rodr_org.org_level, prj.rodr_org_level
              ) as rodr_org_level     : String(10),
              ifnull(
                   map_rodr_org.org_id, prj.rodr_org_id
              ) as rodr_org_id        : String(20),
              ifnull(
                   map_rodr_org.org_ccorg_cd, prj.rodr_org_ccorg_cd
              ) as rodr_org_ccorg_cd  : String(8),
              ifnull(
                   map_rodr_org.org_order, prj.rodr_org_order
              ) as rodr_org_order     : String(100),
              ifnull(
                   map_rodr_org.org_parent, prj.rodr_org_parent
              ) as rodr_org_parent    : String(10),
              ifnull(
                   map_rodr_org.org_name, prj.rodr_org_name
              ) as rodr_org_name      : String(50),
              ifnull(
                   map_rodr_org.lv1_id, prj.rodr_lv1_id
              ) as rodr_lv1_id        : String(20),
              ifnull(
                   map_rodr_org.lv1_name, prj.rodr_lv1_name
              ) as rodr_lv1_name      : String(50),
              ifnull(
                   map_rodr_org.lv1_ccorg_cd, prj.rodr_lv1_ccorg_cd
              ) as rodr_lv1_ccorg_cd  : String(8),
              ifnull(
                   map_rodr_org.lv2_id, prj.rodr_lv2_id
              ) as rodr_lv2_id        : String(20),
              ifnull(
                   map_rodr_org.lv2_name, prj.rodr_lv2_name
              ) as rodr_lv2_name      : String(50),
              ifnull(
                   map_rodr_org.lv2_ccorg_cd, prj.rodr_lv2_ccorg_cd
              ) as rodr_lv2_ccorg_cd  : String(8),
              ifnull(
                   map_rodr_org.lv3_id, prj.rodr_lv3_id
              ) as rodr_lv3_id        : String(20),
              ifnull(
                   map_rodr_org.lv3_name, prj.rodr_lv3_name
              ) as rodr_lv3_name      : String(50),
              ifnull(
                   map_rodr_org.lv3_ccorg_cd, prj.rodr_lv3_ccorg_cd
              ) as rodr_lv3_ccorg_cd  : String(8),
              ifnull(
                   map_rodr_org.div_id, prj.rodr_div_id
              ) as rodr_div_id        : String(20),
              ifnull(
                   map_rodr_org.div_name, prj.rodr_div_name
              ) as rodr_div_name      : String(50),
              ifnull(
                   map_rodr_org.div_ccorg_cd, prj.rodr_div_ccorg_cd
              ) as rodr_div_ccorg_cd  : String(8),
              ifnull(
                   map_rodr_org.hdqt_id, prj.rodr_hdqt_id
              ) as rodr_hdqt_id       : String(20),
              ifnull(
                   map_rodr_org.hdqt_name, prj.rodr_hdqt_name
              ) as rodr_hdqt_name     : String(50),
              ifnull(
                   map_rodr_org.hdqt_ccorg_cd, prj.rodr_hdqt_ccorg_cd
              ) as rodr_hdqt_ccorg_cd : String(8),
              ifnull(
                   map_rodr_org.team_id, prj.rodr_team_id
              ) as rodr_team_id       : String(20),
              ifnull(
                   map_rodr_org.team_name, prj.rodr_team_name
              ) as rodr_team_name     : String(50),
              ifnull(
                   map_rodr_org.team_ccorg_cd, prj.rodr_team_ccorg_cd
              ) as rodr_team_ccorg_cd : String(8)
     from common_project_master_cust_map as map
     left join common_project_view as prj
          on                      prj.prj_no                   =  map.prj_no
          and                     prj.if_source                =  map.if_source
          and (
               (
                                  prj.if_source                =  'PLATFORM'
                    and (
                                  map.platform_biz_opp_no      =  prj.biz_opp_no
                         or (
                                  map.platform_biz_opp_no      =  ''
                              and prj.biz_opp_no               is null
                         )
                    )
                    and (
                                  map.platform_cstco_cd        =  prj.cstco_cd
                         or (
                                  map.platform_cstco_cd        =  ''
                              and prj.cstco_cd                 is null
                         )
                    )
                    and (
                                  map.platform_quote_issue_no  =  prj.quote_issue_no
                         or (
                                  map.platform_quote_issue_no  =  ''
                              and prj.quote_issue_no           is null
                         )
                    )
                    and (
                                  map.platform_quote_target_no =  prj.quote_target_no
                         or (
                                  map.platform_quote_target_no =  ''
                              and prj.quote_target_no          is null
                         )
                    )
               )
               or                 prj.if_source                <> 'PLATFORM'
          )
     left join common_org_full_level_view as map_sale_org
          on  map.sale_ccorg_cd = map_sale_org.org_ccorg_cd
          and prj.ver           = map_sale_org.org_ver
     left join common_org_full_level_view as map_rodr_org
          on  map.rodr_ccorg_cd = map_rodr_org.org_ccorg_cd
          and prj.ver           = map_rodr_org.org_ver
     inner join common_version as ver
          on  ver.ver = prj.ver
          and ver.tag = 'C';

/**
 * 프로젝트 수기관리 프로그램의 등록에 사용되는 view
 * pl_wideview_view가 메인이며, common_project_master_cust_map에 있는 데이터는 제외하였다.
 */
view project_master_cust_map_pl_view as
          select from (
               select pl.* from pl_wideview_view as pl
               left join common_project_master_cust_map as map
                    on            pl.prj_no          = map.prj_no
                    and           pl.if_source       = map.if_source
                    and (
                                  pl.biz_opp_no      = map.biz_opp_no
                         or (
                                  length(ifnull(
                                   pl.biz_opp_no, ''
                              ))                     = 0
                              and length(ifnull(
                                   map.biz_opp_no, ''
                              ))                     = 0
                         )
                    )
                    and (
                                  pl.cstco_cd        = map.cstco_cd
                         or (
                                  length(ifnull(
                                   pl.cstco_cd, ''
                              ))                     = 0
                              and length(ifnull(
                                   map.cstco_cd, ''
                              ))                     = 0
                         )
                    )
                    and (
                                  pl.quote_issue_no  = map.quote_issue_no
                         or (
                                  length(ifnull(
                                   pl.quote_issue_no, ''
                              ))                     = 0
                              and length(ifnull(
                                   map.quote_issue_no, ''
                              ))                     = 0
                         )
                    )
                    and (
                                  pl.quote_target_no = map.quote_target_no
                         or (
                                  length(ifnull(
                                   pl.quote_target_no, ''
                              ))                     = 0
                              and length(ifnull(
                                   map.quote_target_no, ''
                              ))                     = 0
                         )
                    )
               where
                        pl.if_source =  'PLATFORM'
                    and map.prj_no   is null
                    and tag          =  case
                                             when exists(
                                                       select 1 from common_version
                                                       where
                                                            tag = 'P'
                                                  )
                                                  then 'P'
                                             else 'C'
                                        end

          union all

               select pl.* from pl_wideview_view as pl
               left join common_project_master_cust_map as map
                    on  pl.prj_no    = map.prj_no
                    and pl.if_source = map.if_source
               where
                        pl.if_source <> 'PLATFORM'
                    and map.prj_no   is null
                    and tag          =  case
                                             when exists(
                                                       select 1 from common_version
                                                       where
                                                            tag = 'P'
                                                  )
                                                  then 'P'
                                             else 'C'
                                        end
          ) {
               key ver,
               key prj_no,
               key year,
               key month,
                   erp_exclude_flag,
               key src_type,
               key seq,
                   tag,
                   prj_nm,
                   if_source,
                   rodr_ccorg_cd,
                   sale_ccorg_cd,
                   cstco_cd,
                   cstco_nm,
                   prj_prfm_str_dt,
                   prj_prfm_end_dt,
                   crov_div_yn,
                   ovse_biz_yn,
                   relsco_yn,
                   prj_tp_cd,
                   prj_tp_nm,
                   itsm_div_yn,
                   cnvg_biz_yn,
                   quote_issue_no,
                   quote_target_no,
                   si_os_div_cd,
                   biz_opp_no,
                   biz_opp_nm,
                   deal_stage_cd,
                   sales_ratio,
                   margin_rate,
                   dgtr_task_cd,
                   dgtr_task_nm,
                   biz_tp_account_cd,
                   biz_tp_account_nm,
                   cls_rsn_tp_cd,
                   cls_rsn_tp_nm,
                   bd_n1_cd,
                   bd_n2_cd,
                   bd_n3_cd,
                   bd_n4_cd,
                   bd_n5_cd,
                   bd_n6_cd,
                   deal_stage_chg_dt,
                   biz_opp_no_sfdc,
                   expected_contract_date,
                   cnrc_dt,
                   dt_tp,
                   tech_nm,
                   brand_nm,
                   is_delivery,
                   is_total_cc,
                   org_tp,
                   org_level,
                   org_id,
                   org_ccorg_cd,
                   org_order,
                   org_parent,
                   org_name,
                   exclude_actual_yn,
                   exclude_forecast_yn,
          }

view project_master_cust_map_origin_view as
          select from (
               select prj.* from common_project_master_cust_map as map
               left join common_project_view as prj
                    on  map.prj_no    = prj.prj_no
                    and map.if_source = prj.if_source
               where
                        tag           =  case
                                              when exists(
                                                        select 1 from common_version
                                                        where
                                                             tag = 'P'
                                                   )
                                                   then 'P'
                                              else 'C'
                                         end
                    and map.if_source <> 'PLATFORM'

          union all

               select prj.* from common_project_master_cust_map as map
               left join common_project_view as prj
                    on            map.prj_no                   = prj.prj_no
                    and           map.if_source                = prj.if_source
                    and (
                                  map.platform_biz_opp_no      = prj.biz_opp_no
                         or (
                                  length(ifnull(
                                   map.platform_biz_opp_no, ''
                              ))                               = 0
                              and length(ifnull(
                                   prj.biz_opp_no, ''
                              ))                               = 0
                         )
                    )
                    and (
                                  map.platform_cstco_cd        = prj.cstco_cd
                         or (
                                  length(ifnull(
                                   map.platform_cstco_cd, ''
                              ))                               = 0
                              and length(ifnull(
                                   prj.cstco_cd, ''
                              ))                               = 0
                         )
                    )
                    and (
                                  map.platform_quote_issue_no  = prj.quote_issue_no
                         or (
                                  length(ifnull(
                                   map.platform_quote_issue_no, ''
                              ))                               = 0
                              and length(ifnull(
                                   prj.quote_issue_no, ''
                              ))                               = 0
                         )
                    )
                    and (
                                  map.platform_quote_target_no = prj.quote_target_no
                         or (
                                  length(ifnull(
                                   map.platform_quote_target_no, ''
                              ))                               = 0
                              and length(ifnull(
                                   prj.quote_target_no, ''
                              ))                               = 0
                         )
                    )
               where
                        tag           = case
                                             when exists(
                                                       select 1 from common_version
                                                       where
                                                            tag = 'P'
                                                  )
                                                  then 'P'
                                             else 'C'
                                        end
                    and map.if_source = 'PLATFORM'
          ) {
               key ver,
               key prj_year,
               key prj_month,
               key tag,
               key seq,
               key prj_no,
               key if_source,
                   prj_tp_cd,
                   prj_tp_nm,
                   bd_n1_cd,
                   bd_n2_cd,
                   bd_n3_cd,
                   bd_n4_cd,
                   bd_n5_cd,
                   bd_n6_cd,
                   prj_nm,
                   rodr_ccorg_cd,
                   sale_ccorg_cd,
                   cstco_cd,
                   cstco_nm,
                   prj_prfm_str_dt,
                   prj_prfm_end_dt,
                   ovse_biz_yn,
                   relsco_yn,
                   itsm_div_yn,
                   cnvg_biz_yn,
                   quote_issue_no,
                   quote_target_no,
                   si_os_div_cd,
                   biz_opp_no,
                   biz_opp_nm,
                   deal_stage_cd,
                   margin_rate,
                   dgtr_task_cd,
                   dgtr_task_nm,
                   biz_tp_account_cd,
                   biz_tp_account_nm,
                   cls_rsn_tp_cd,
                   cls_rsn_tp_nm,
                   cnrc_dt,
                   dt_tp,
                   tech_nm,
                   brand_nm
          }
