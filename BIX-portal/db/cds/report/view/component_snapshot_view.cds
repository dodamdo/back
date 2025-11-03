using report.Execution as report_Execution from '../report';

namespace report;

view component_snapshot_view as
    select
        *,
        report.name,
        report.type,
        report.trigger_patterns,
        component_results.component.function_name,
        component_results.component.api,
        component_results.component.config,
        component_results.result_data
    from report_Execution;
