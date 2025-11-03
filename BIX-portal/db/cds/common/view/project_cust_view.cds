using common.project_master_cust_map as common_project_master_cust_map from '../project_master_cust_map';
using common.project_master_cust_map_view as common_project_master_cust_map_view from './project_master_cust_map_view';
using common.project_master_cust_map_join_view as common_project_master_cust_map_join_view from './project_master_cust_map_join_view';
using common.project_view as common_project_view from './project_view';

namespace common;

view project_cust_view as
        select from (
            select
                false as custom_yn           : Boolean,
                ver,
                prj_year,
                prj_month,
                tag,
                seq,
                prj_no,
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
                // 임시 14. 대외 클라우드 제거
                case
                    when biz_tp_account_cd = 'EX_CLOUD'
                         then 'COMMON'
                    else biz_tp_account_cd
                end   as biz_tp_account_cd   : String(30),
                case
                    when biz_tp_account_cd = 'EX_CLOUD'
                         then '15. 공통'
                    else biz_tp_account_nm
                end   as biz_tp_account_nm   : String(120),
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
                false as exclude_actual_yn   : Boolean,
                false as exclude_forecast_yn : Boolean,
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
                rodr_is_delivery,
                rodr_is_total_cc,
                rodr_org_tp,
                rodr_org_level,
                rodr_org_id,
                rodr_org_ccorg_cd,
                rodr_org_order,
                rodr_org_parent,
                rodr_org_name,
                rodr_lv1_id,
                rodr_lv1_name,
                rodr_lv1_ccorg_cd,
                rodr_lv2_id,
                rodr_lv2_name,
                rodr_lv2_ccorg_cd,
                rodr_lv3_id,
                rodr_lv3_name,
                rodr_lv3_ccorg_cd,
                rodr_div_id,
                rodr_div_name,
                rodr_div_ccorg_cd,
                rodr_hdqt_id,
                rodr_hdqt_name,
                rodr_hdqt_ccorg_cd,
                rodr_team_id,
                rodr_team_name,
                rodr_team_ccorg_cd
            from common_project_view
            where
                (
                        if_source                             =  'PLATFORM'
                    and (
                        prj_no, if_source, cstco_cd, biz_opp_no, quote_issue_no, quote_target_no
                    ) not in (
                        select
                            prj_no,
                            if_source,
                            case
                                when platform_cstco_cd        =  ''
                                     then null
                                else platform_cstco_cd
                            end as cstco_cd,
                            case
                                when platform_biz_opp_no      =  ''
                                     then null
                                else platform_biz_opp_no
                            end as biz_opp_no,
                            case
                                when platform_quote_issue_no  =  ''
                                     then null
                                else platform_quote_issue_no
                            end as quote_issue_no,
                            case
                                when platform_quote_target_no =  ''
                                     then null
                                else platform_quote_target_no
                            end as quote_target_no
                        from common_project_master_cust_map
                    )
                    and tag                                   <> 'Y'
                )
                or (
                        if_source                             =  'PLATFORM'
                    and tag                                   =  'Y'
                )
                or (
                        if_source                             <> 'PLATFORM'
                    and (
                        prj_no, if_source
                    ) not in (
                        select
                            prj_no,
                            if_source
                        from common_project_master_cust_map
                    )
                )
        union all
            select
                true as custom_yn         : Boolean,
                ver,
                prj_year,
                prj_month,
                tag,
                seq,
                prj_no,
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
                // 임시 14. 대외 클라우드 제거
                case
                    when biz_tp_account_cd = 'EX_CLOUD'
                         then 'COMMON'
                    else biz_tp_account_cd
                end  as biz_tp_account_cd : String(30),
                case
                    when biz_tp_account_cd = 'EX_CLOUD'
                         then '15. 공통'
                    else biz_tp_account_nm
                end  as biz_tp_account_nm : String(120),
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
                exclude_actual_yn,
                exclude_forecast_yn,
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
                rodr_is_delivery,
                rodr_is_total_cc,
                rodr_org_tp,
                rodr_org_level,
                rodr_org_id,
                rodr_org_ccorg_cd,
                rodr_org_order,
                rodr_org_parent,
                rodr_org_name,
                rodr_lv1_id,
                rodr_lv1_name,
                rodr_lv1_ccorg_cd,
                rodr_lv2_id,
                rodr_lv2_name,
                rodr_lv2_ccorg_cd,
                rodr_lv3_id,
                rodr_lv3_name,
                rodr_lv3_ccorg_cd,
                rodr_div_id,
                rodr_div_name,
                rodr_div_ccorg_cd,
                rodr_hdqt_id,
                rodr_hdqt_name,
                rodr_hdqt_ccorg_cd,
                rodr_team_id,
                rodr_team_name,
                rodr_team_ccorg_cd
            from common_project_master_cust_map_join_view
        );
