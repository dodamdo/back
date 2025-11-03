using common.menu as common_menu from '../../../db/cds/common/menu';
using common.menu_view as common_menu_view from '../../../db/cds/common/view/menu_view';
using common as common_code from '../../../db/cds/common/code';
using common as common_faq from '../../../db/cds/common/faq';
using common.memo as common_memo from '../../../db/cds/common/memo';
using common.org as common_org from '../../../db/cds/common/org';
using common.org_type as common_org_type from '../../../db/cds/common/org_type';
using common.org_conversion as common_org_conversion from '../../../db/cds/common/org_conversion';
using common.org_type_view as common_org_type_view from '../../../db/cds/common/view/org_type_view';
using common as common_code_view from '../../../db/cds/common/view/code_view';
using common.faq_header_view as common_faq_header_view from '../../../db/cds/common/view/faq_view';

using common.interface_log_view as common_interface_log_view from '../../../db/cds/common/view/interface_log_view';
using from '../../../db/cds/rsp/org_total_labor';
using from '../../../db/cds/rsp/org_b_labor';
using from '../../../db/cds/rsp/opp_labor';
using common as orgFull from '../../../db/cds/common/view/org_full_level_view';
using common.pl_content_view as common_pl_content_view from '../../../db/cds/common/view/pl_content_view';
// using common.pl_content_view_test as common_pl_content_view_test from '../../../db/cds/common/view/pl_content_view';
using common as common_account from '../../../db/cds/common/account';
using common as common_customer from '../../../db/cds/common/customer';
using common as common_customer_view from '../../../db/cds/common/view/customer_view';
using common as common_version from '../../../db/cds/common/version';
using common as common_version_sfdc from '../../../db/cds/common/version_sfdc';
using common as common_org_conversion_view from '../../../db/cds/common/view/org_conversion_view';
using common as common_org_close_list_view from '../../../db/cds/common/view/org_close_list_view';
using common as common_org_compare_view from '../../../db/cds/common/view/org_compare_view';
using from '../../../db/cds/common/dt_task';
using common.interface_manage_view as common_interface_manage_view from '../../../db/cds/common/view/interface_manage_view';
using common.interface_master_view as common_interface_master_view from '../../../db/cds/common/view/interface_master_view';
using common.interface_master as common_interface_master from '../../../db/cds/common/interface_master';
using common.interface_schedule as common_interface_schedule from '../../../db/cds/common/interface_schedule';
using common.interface_list_view as common_interface_list_view from '../../../db/cds/common/view/interface_list_view';
using common.interface_item_view as common_interface_item_view from '../../../db/cds/common/view/interface_item_view';
using common.annual_target as common_annual_target from '../../../db/cds/common/annual_target';
using common.commitment_item_view as common_commitment_item_view from '../../../db/cds/common/view/commitment_item_view';
using common as common_target_view from '../../../db/cds/common/view/target_view';
using common as common_org_target_view from '../../../db/cds/common/view/org_target_view';
using common as common_account_view from '../../../db/cds/common/view/account_view';
using common.project_account_map_view as common_project_account_map_view from '../../../db/cds/common/view/project_account_map_view';
using common.account_customer_map_view as common_account_customer_map_view from '../../../db/cds/common/view/account_customer_map_view';
using common.account_customer_map as common_account_customer_map from '../../../db/cds/common/account_customer_map';
using common.org_hierarchy_test as common_org_hierarchy_test from '../../../db/cds/common/org_test';
using common.non_mm_operator as common_non_mm_operator from '../../../db/cds/common/non_mm';
using common.project_snapshot as common_project_snapshot from '../../../db/cds/common/project_snapshot';
using common.report_role_map as common_report_role_map from '../../../db/cds/common/report_role_map';
using common.current_ver_ym_view as common_current_ver_ym_view from '../../../db/cds/common/view/current_ver_ym_view';
using common.project_master_map as common_project_master_map from '../../../db/cds/common/project_master_map';
using common.project_master_cust_map as common_project_master_cust_map from '../../../db/cds/common/project_master_cust_map';
using common.project_master_cust_map_view as common_project_master_cust_map_view from '../../../db/cds/common/view/project_master_cust_map_view';
using common.project_master_cust_map_pl_view as common_project_master_cust_map_pl_view from '../../../db/cds/common/view/project_master_cust_map_view';
using common.project_master_cust_map_origin_view as common_project_master_cust_map_origin_view from '../../../db/cds/common/view/project_master_cust_map_view';
using common.dt_task_view as common_dt_task_view from '../../../db/cds/common/view/dt_task_view';
using common.non_mm_project as common_non_mm_project from '../../../db/cds/common/non_mm_project';
using common.project_ccorg_map as common_project_ccorg_map from '../../../db/cds/common/project_ccorg_map';
using common.org_map_bix as common_org_map_bix from '../../../db/cds/common/org_map_bix';
using common.org_accessible_emp_view as common_org_accessible_emp_view from '../../../db/cds/common/view/org_accessible_emp_view';
using common.org_accessible_emp_mgt_view as common_org_accessible_emp_mgt_view from '../../../db/cds/common/view/org_accessible_emp_mgt_view';
using common as common_question_answer from '../../../db/cds/common/question_answer';
using common.project_tc_map as common_project_tc_map from '../../../db/cds/common/project_tc_map';
using sc.pl_wideview as sc_pl_wideview from '../../../db/cds/sc/pl_wideview';
using sc.if_pl as sc_if_pl from '../../../db/cds/sc/if_pl';
using sc.if_labor as sc_if_labor from '../../../db/cds/sc/if_labor';
using sc.labor as sc_labor from '../../../db/cds/sc/labor';
using sc.if_expense as sc_if_expense from '../../../db/cds/sc/if_expense';
using sc.expense as sc_expense from '../../../db/cds/sc/expense';

@impl                        : 'srv/handlers/common/common_srv.js'
@path                        : '/odata/v4/cm'
@requires                    : 'authenticated-user'
@cds.server.body_parser.limit: '1000mb' // body 요청 사이즈 제한 증가
service ComService {

    @readonly
    entity pl_wideview                           as projection on sc_pl_wideview;

    @readonly
    entity if_pl                                 as projection on sc_if_pl;

    @readonly
    entity if_labor                              as projection on sc_if_labor;

    @readonly
    entity labor                                 as projection on sc_labor;

    @readonly
    entity if_expense                            as projection on sc_if_expense;

    @readonly
    entity expense                               as projection on sc_expense;

    entity org_hierarchy_test                    as projection on common_org_hierarchy_test;
    entity org_conversion                        as projection on common_org_conversion;

    @cds.query.limit.max: 20000
    entity non_mm_project                        as projection on common_non_mm_project;

    entity project_ccorg_map                     as projection on common_project_ccorg_map;

    // !!!! 두 서비스는 현재버전, 미확정버전 두 데이터가 존재할 수 있음
    view project_account_map_view as select from common_project_account_map_view;
    view account_customer_map_view as select from common_account_customer_map_view;

    @restrict: [{
        grant: 'READ',
        where: `tag = 'C'`
    }]
    view commitment_item_view as select from common_commitment_item_view;

    @restrict: [
        {
            grant: [
                'CREATE',
                'UPDATE',
                'DELETE'
            ],
            to   : 'bix-portal-system-admin'
        },
        {
            grant: [
                'CREATE',
                'UPDATE',
                'DELETE'
            ],
            to   : 'bix-portal-manage'
        },
        {grant: 'READ'}
    ]
    entity account_customer_map                  as projection on common_account_customer_map;

    @restrict: [
        {
            grant: [
                'CREATE',
                'UPDATE'
            ],
            to   : 'bix-portal-system-admin'
        },
        {grant: 'READ'}
    ]
    entity interface_master                      as projection on common_interface_master;

    @readonly
    @cds.redirection.target
    entity interface_master_view                 as projection on common_interface_master_view;

    @readonly
    entity interface_manage_view                 as projection on common_interface_manage_view;

    @readonly
    entity interface_item_view                   as projection on common_interface_item_view;

    @readonly
    entity org                                   as projection on common_org;

    @restrict: [
        {
            grant: [
                'READ',
                'CREATE',
                'UPDATE'
            ],
            to   : 'bix-portal-manage'
        },
        {
            grant: [
                'READ',
                'CREATE',
                'UPDATE',
                'DELETE'
            ],
            to   : 'bix-portal-system-admin'
        },
        {
            grant: 'READ',
            to   : 'authenticated-user'
        }
    ]
    entity org_map_bix                           as projection on common_org_map_bix;

    @readonly
    entity org_accessible_emp_view               as projection on common_org_accessible_emp_view;

    @readonly
    entity org_accessible_emp_mgt_view           as projection on common_org_accessible_emp_mgt_view;

    @restrict: [
        {
            grant: [
                'CREATE',
                'UPDATE'
            ],
            to   : 'bix-portal-system-admin'
        },
        {grant: 'READ'}
    ]
    entity CodesItem                             as projection on common_code.code_item;

    @restrict: [
        {
            grant: [
                'CREATE',
                'UPDATE'
            ],
            to   : 'bix-portal-system-admin'
        },
        {grant: 'READ'}
    ]
    entity CodesHeader                           as projection on common_code.code_header;

    @restrict: [
        {
            grant: [
                'CREATE',
                'UPDATE'
            ],
            to   : 'bix-portal-manage'
        },
        {grant: 'READ'}
    ]
    entity FaqHeader                             as projection on common_faq.faq_header;

    @restrict: [
        {
            grant: [
                'CREATE',
                'UPDATE'
            ],
            to   : 'bix-portal-system-admin'
        },
        {grant: 'READ'}
    ]
    entity FaqFile                               as projection on common_faq.faq_file;

    @restrict: [
        {
            grant: [
                'CREATE',
                'UPDATE'
            ],
            to   : 'bix-portal-system-admin'
        },
        {grant: 'READ'}
    ]
    entity FaqUser                               as projection on common_faq.faq_user;

    entity QuestionAnswer                        as projection on common_question_answer.question_answer;
    entity QuestionAnswerFile                    as projection on common_question_answer.question_answer_file;


    @restrict: [
        {
            grant: [
                'CREATE',
                'UPDATE'
            ],
            to   : [
                'bix-portal-system-admin',
                'bix-portal-manage'
            ]
        },
        {grant: 'READ'}
    ]
    entity AnnualTarget                          as projection on common_annual_target;

    @restrict: [
        {
            grant: [
                'CREATE',
                'UPDATE'
            ],
            to   : 'bix-portal-system-admin'
        },
        {
            grant: 'READ',
            to   : 'authenticated-user'
        }
    ]
    entity Menus                                 as projection on common_menu;

    @readonly
    entity Menu_view                             as projection on common_menu_view;

    @readonly
    entity version_sfdc                          as projection on common_version_sfdc.version_sfdc;

    @restrict: [
        {
            grant: [
                'CREATE',
                'UPDATE'
            ],
            to   : [
                'bix-portal-system-admin',
                'bix-portal-manage'
            ]
        },
        {grant: 'READ'}
    ]
    entity OrgType                               as projection on common_org_type;

    @readonly
    entity OrgTypeView                           as projection on common_org_type_view;

    @readonly
    entity Account                               as projection on common_account.account;

    @readonly
    @cds.redirection.target
    entity Customer                              as projection on common_customer.customer;

    @cds.query.limit.max: 50000
    @restrict: [{
        grant: 'READ',
        where: `tag = 'C'`
    }]
    entity Customer_view                         as projection on common_customer_view.customer_view;

    // @restrict: [
    //     {
    //         grant: [
    //             'CREATE',
    //             'UPDATE'
    //         ],
    //         to   : 'bix-portal-manage'
    //     },
    //     {grant: 'READ'}
    // ]
    // entity Version                               as projection on common_version.version;

    @restrict: [
        {
            grant: [
                'READ',
                'CREATE',
                'UPDATE'
            ],
            to   : 'bix-portal-manage'
        },
        {
            grant: [
                'READ',
                'CREATE',
                'UPDATE',
                'DELETE'
            ],
            to   : 'bix-portal-system-admin'
        },
        {
            grant: 'READ',
            to   : 'authenticated-user', //['bix-portal-company-viewer', 'bix-portal-display', 'job-scheduler'],
            where: 'tag = `C` or tag = `Y`'
        }
    ]
    entity Version                               as projection on common_version.version;

    @readonly
    entity GetCodeItemView(category: String(20)) as projection on common_code_view.get_code_item_view(category : :category)
                                                    order by
                                                        category,
                                                        sort_order;

    @readonly
    entity CodeItemView(category: String(20))    as projection on common_code_view.code_item_view(category : :category)
                                                    order by
                                                        category,
                                                        sort_order;

    @readonly
    entity faqHeaderView                         as projection on common_faq_header_view
                                                    order by
                                                        seq desc;

    @readonly
    entity org_target_sum_view                   as projection on common_org_target_view.org_target_sum_view;

    @readonly
    entity account_view                          as projection on common_account_view.account_view;

    @readonly
    entity org_conversion_table_view             as projection on common_org_conversion_view.org_conversion_table_view;

    @readonly
    entity org_conversion_list_view              as projection on common_org_conversion_view.org_conversion_list_view;

    @readonly
    entity org_close_list_view                   as projection on common_org_close_list_view.org_close_list_view;

    @readonly
    entity org_compare_view                      as projection on common_org_compare_view.org_compare_view;

    entity non_mm_operator                       as projection on common_non_mm_operator;

    entity project_snapshot                      as projection on common_project_snapshot;

    entity report_role_map                       as projection on common_report_role_map;

    entity current_ver_ym_view                   as projection on common_current_ver_ym_view;

    entity project_master_map                    as projection on common_project_master_map;

    entity project_master_cust_map               as projection on common_project_master_cust_map;
    entity project_master_cust_map_view          as projection on common_project_master_cust_map_view;
    entity project_master_cust_map_pl_view       as projection on common_project_master_cust_map_pl_view;
    entity project_master_cust_map_origin_view   as projection on common_project_master_cust_map_origin_view;

    entity dt_task_view                          as projection on common_dt_task_view;

    @restrict: [
        {
            grant: [
                'READ',
                'CREATE',
                'UPDATE',
                'DELETE'
            ],
            to   : [
                'bix-portal-manage',
                'bix-portal-system-admin'
            ]
        },
        {
            grant: 'READ',
            to   : 'authenticated-user'
        }
    ]
    entity project_tc_map                        as projection on common_project_tc_map;

    @restrict: [
        {
            grant: [
                'READ',
                'CREATE',
                'UPDATE'
            ],
            to   : 'bix-portal-manage'
        },
        {
            grant: [
                'READ',
                'CREATE',
                'UPDATE',
                'DELETE'
            ],
            to   : 'bix-portal-system-admin'
        }
    ]
    @cds.redirection.target
    entity Interface_schedule                    as projection on common_interface_schedule;

    entity Memo                                  as projection on common_memo;

    @restrict: [{
        grant: ['READ'],
        to   : [
            'bix-portal-manage',
            'bix-portal-system-admin'
        ]
    }]
    view Interface_list_view as select from common_interface_list_view;

    function get_user_org_info()                                                                 returns oUserInfo;
    type oUserInfo {};
    function get_type_target(type: String(20), year: String(4))                                  returns array of oTarget;
    type oTarget {};
    //dashboard chart
    // function get_dashboard_chart(year: String(4), month: String(2), org_id: String(10))          returns array of oDashChart;
    // type oDashChart {};

    // @cds.persistence.skip
    // entity org_descendant_view(org_id : String) {
    //     key id              : String(20)  @title: '조직 ID';
    //         name            : String(50)  @title: '조직 이름';
    //         parent          : String(10)  @title: '상위조직 ID';
    //         order           : String(100) @title: '소팅 순서';
    //         str_dt          : String(10)  @title: '시작일';
    //         end_dt          : String(10)  @title: '종료일';
    //         use_yn          : Boolean     @title: '사용 여부';
    //         ccorg_cd        : String(8)   @title: 'ERP CC조직_코드';
    //         type            : String(10)  @title: '조직 타입';
    //         hierarchy_level : Integer;
    //         drill_state     : String(8);
    // };

    /**
     * 사용여부 확인
     */
    view code_item_view(category: String(20)) as
        select from common_code_view.code_item_view (
            category: :category
        );

    view org_full_level as
        select from orgFull.org_full_level_view
        order by
            org_sort_order;

    view latest_org as select from orgFull.latest_org_view;

    view interface_log_view as
        select from common_interface_log_view
        order by
            createdAt desc;

    view annual_target_temp_view as select from common_target_view.annual_target_temp_view;


    // view pl_content_view(
    //     pl_info : String(50),
    //     position : String(10),
    //     grid_layout_info : String(50),
    //     content_menu_code : String(20),
    //     detail_info : String(50)
    // ) as select from common_pl_content_view (
    //     pl_info: :pl_info,
    //     position: :position,
    //     grid_layout_info: :grid_layout_info,
    //     content_menu_code: :content_menu_code,
    //     detail_info: :detail_info
    // )
    // order by
    //     pl_info asc,
    //     position asc,
    //     grid_layout_info desc,
    //     menu_sort_order asc,
    //     content_menu_code asc,
    //     detail_info desc,
    //     content_sort_order asc,
    //     sub_sort_order asc;
    view pl_content_view(page_path: String(50),
                         position: String(10),
                         grid_layout_info: String(50),
                         detail_path: String(20),
                         detail_info: String(50)) as
        select from common_pl_content_view (
            page_path: :page_path, position: :position, grid_layout_info: :grid_layout_info, detail_path: :detail_path, detail_info: :detail_info
        )
        order by
            page_path        asc,
            position         asc,
            grid_layout_info desc,
            menu_sort_order  asc,
            detail_path      asc,
            detail_info      desc,
            card_sort_order  asc;

    function get_code_data(category: String(20))                                                 returns array of oRes;

    type oRes {
        group      : String(20);
        name       : String(50);
        value      : String(20);
        sort_order : Integer;
    }

    function get_org_descendant(org_id: String(20), isTree: Boolean, isDelivery: Boolean)        returns array of oDescendant;

    type oDescendant {

    }


    function get_available_org_list(isTree: Boolean, maxLevel: String(10), minLevel: String(10)) returns array of org_hierarchy_test;

    // @Aggregation.RecursiveHierarchy #Qualifier_Hierarchy: {
    //     // $Type : 'Aggregation.RecursiveHierarchyType',
    //     NodeProperty : org_id,
    //     ParentNavigationProperty: parent
    // }
    // annotate org_hierarchy_test with {
    //     @Capabilities.Hierarchy: {
    //         HierarchyNodeID            : org_id,
    //         HierarchyParentNodeID      : org_parent,
    //         HierarchyDrillStateProperty: drill_state
    //     }
    // }
    // v2
    annotate org_hierarchy_test {
        org_id          @sap.hierarchy.node.for;
        org_parent      @sap.hierarchy.parent.node.for;
        hierarchy_level @sap.hierarchy.level.for;
        drill_state     @sap.hierarchy.drill.state.for;
    }

    action   execute_non_mm_project_update()                                                     returns {
        code    : String(10);
        message : String(500);
    };

    // v4 기준
    // annotate org_hierarchy_test with @(Hierarchy.RecursiveHierarchy #Qualifier_Hierarchy: {
    //     LimitedDescendantCount: 100,
    //     DistanceFromRoot      : hierarchy_level,
    //     DrillState            : drill_state,
    //     LimitedRank           : 100
    // });

    type oAvailableOrg {
        org_id          : String(20);
        org_ccorg_cd    : String(8);
        org_order       : String(100);
        org_sort_order  : String(100);
        org_parent      : String(10);
        org_name        : String(50);
        org_level       : String(10);
        org_type        : String(10);
        is_delivery     : Boolean;
        is_total_cc     : Boolean;
        org_tp          : String(20);
        lv1_id          : String(20);
        lv1_name        : String(50);
        lv1_ccorg_cd    : String(8);
        lv1_sort_order  : String(100);
        lv2_id          : String(20);
        lv2_name        : String(50);
        lv2_ccorg_cd    : String(8);
        lv2_sort_order  : String(100);
        lv3_id          : String(20);
        lv3_name        : String(50);
        lv3_ccorg_cd    : String(8);
        lv3_sort_order  : String(100);
        div_id          : String(20);
        div_name        : String(50);
        div_ccorg_cd    : String(8);
        div_sort_order  : String(100);
        hdqt_id         : String(20);
        hdqt_name       : String(50);
        hdqt_ccorg_cd   : String(8);
        hdqt_sort_order : String(100);
        team_id         : String(20);
        team_name       : String(50);
        team_ccorg_cd   : String(8);
        team_sort_order : String(100);
        drill_state     : String(10);
        hierarchy_level : Integer;
    }
}
