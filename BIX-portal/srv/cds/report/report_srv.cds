using report as report_report from '../../../db/cds/report/report';
using report.component_list_view as report_component_list_view from '../../../db/cds/report/view/component_list_view';
// using report.component_snapshot_view as report_component_snapshot_view from '../../../db/cds/report/view/component_snapshot_view';

@impl                        : 'srv/handlers/report/report_srv.js' // api 구현 코드위치
@path                        : '/odata/v4/report'
@requires                    : 'authenticated-user'
@cds.server.body_parser.limit: '1000mb' // body 요청 사이즈 제한 증가
service ReportService {

    // entity component_snapshot as projection on report.component_snapshot;

    // view report_component_snapshot_view as select from report.component_snapshot_view;

    /**
     * 스냅샷 호출 API
     */
    // @restrict: [{grant: [
    //     'bix-portal-system-admin',
    //     'bix-portal-manage',
    //     'job-scheduler'
    // ]}]
    function create_snapshot(type: String(10),
                             report_id: String(50),
                             report_period: String(20),
                             target_org_id: String(20))    returns String(5);

    /**
     * 메일 발송 API
     */
    function send_report_mail(report_id: String(50),
                              report_period: String(20),
                              ccorg_cd: String(20),
                              receiver_email: String(100)) returns String(5);

    /**
     * AI 컨텐츠 생성 API
     */
    function generate_ai_content(type: String(10),
                                 start_date: String(10),
                                 end_date: String(10),
                                 org_id: String(10))       returns {
        ai_content       : {
            title   : String;
            summary : array of String;
            insight : String;
        };
        pipeline_summary : {
            total_rodr : String;
            total_gap  : String;
        };
        status           : String;
    };

    view component_list_view as select from report_component_list_view;

    @readonly
    entity Execution        as projection on report_report.Execution;

    @readonly
    entity Component_Result as projection on report_report.Component_Result;
    
}
