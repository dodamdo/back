using {
    managed,
    cuid
} from '@sap/cds/common';

namespace report;

/**
 * 보고서 정의 메타데이터
 */
@cds.autoexpose: true
entity Report {
    key id               : String(50)    @title: '보고서ID'   @description: '보고서 고유 식별자';
        name             : String(200)   @title: '보고서명'    @description: '보고서 이름';
        type             : String(50)    @title: '타입'      @description: '보고서 타입';
        description      : String(1000)  @title: '보고서설명'   @description: '보고서의 기능과 용도에 대한 설명';
        param_keys       : String(500)   @title: '파라미터키'   @description: '보고서 실행 시 필요한 변수 리스트';
        trigger_patterns : String(1000)  @title: '트리거패턴'   @description: '보고서 키워드 정보';
        route_template   : String(500)   @title: '라우트템플릿'  @description: 'URL 경로의 템플릿 패턴';
        created_at       : Date          @title: '생성일자'    @description: '보고서 생성일자';
        created_by       : String(100)   @title: '생성자'     @description: '보고서 생성자';

        // 관계: 해당 보고서의 레이아웃들
        layouts          : Composition of many Layout
                               on layouts.report_id = $self.id;

        // 관계: 해당 보고서의 실행 이력들
        executions       : Composition of many Execution
                               on executions.report_id = $self.id;
}

/**
 * 보고서 구성 메타데이터
 */
@cds.autoexpose: true
entity Layout {
    key report_id       : String(50)   @title: '보고서ID'   @description: '보고서 고유 식별자';
    key component_id    : String(50)   @title: '컴포넌트ID'  @description: '컴포넌트 고유 식별자';
    key page_number     : Integer      @title: '페이지번호'   @description: '페이지 번호';
    key display_order   : Integer      @title: '화면표시순서'  @description: '컴포넌트 화면 표시 순서';
        x_position      : Integer      @title: 'X좌표값'    @description: '컴포넌트 X 좌표값';
        y_position      : Integer      @title: 'Y좌표값'    @description: '컴포넌트 Y 좌표값';
        width           : Integer      @title: '너비'      @description: '컴포넌트 너비값';
        height          : Integer      @title: '높이'      @description: '컴포넌트 높이값';
        execution_order : Integer      @title: '수행순서'    @description: '컴포넌트 수행 순서';
        data_source     : Map          @title: '데이터소스'   @description: '컴포넌트 구성 데이터소스 (JSON 포멧)';
        created_at      : Date         @title: '생성일자'    @description: '생성일자';
        created_by      : String(100)  @title: '생성자'     @description: '생성자';

        // 관계: 해당 레이아웃이 속한 보고서
        report          : Association to Report
                              on report.id = $self.report_id;

        // 관계: 해당 레이아웃의 컴포넌트
        component       : Association to Component
                              on component.id = $self.component_id;
}

/**
 * 보고서 컴포넌트 메타데이터
 */
@cds.autoexpose: true
entity Component {
    key id                  : String(50)    @title: '컴포넌트ID'     @description: '컴포넌트 고유 식별자';
        name                : String(200)   @title: '컴포넌트명'     @description: '컴포넌트 이름';
        description         : String(1000)  @title: '컴포넌트설명'   @description: '컴포넌트 설명';
        type                : String(50)    @title: '타입'          @description: '컴포넌트 타입';
        function_name       : String(200)   @title: '함수명'        @description: '(임시)컴포넌트 함수명';
        trigger_patterns    : String(1000)  @title: '트리거패턴'    @description: '보고서 키워드 정보';
        api                 : String(500)   @title: '호출 API'      @description: '(임시)컴포넌트 API';
        api_function        : String(200)   @title: 'API함수명'     @description: 'API 함수명';
        api_endpoint        : String(500)   @title: 'API엔드포인트' @description: 'API 엔드포인트';
        config              : String(4000)  @title: '설정값'        @description: '(고민)컴포넌트 설정 (JSON 포멧)';
        input_params        : Map           @title: '입력파라미터'  @description: '입력 스키마';
        output_params       : Map           @title: '출력파라미터'  @description: '출력 스키마';
        default_params      : Map           @title: '기본값'       @description: '출력 스키마';
        is_ai_target        : Boolean       @title: 'AI대상여부'   @description: 'AI 대상 컴포넌트';
        created_at          : Date          @title: '생성일자'     @description: '생성일자';
        created_by          : String(100)   @title: '생성자'       @description: '생성자';

        // 관계: 해당 컴포넌트를 사용하는 레이아웃들
        layouts       : Association to many Layout
                            on layouts.component_id = $self.id;
}

/**
 * 보고서 실행 이력 메타데이터
 */
@cds.autoexpose: true
entity Execution : managed {
    key id                : UUID        @title: '실행ID'     @description: '실행 고유 식별자';
        report_id         : String(50)  @title: '보고서ID'    @description: '보고서 고유 식별자';
        report_period     : String(20)  @title: '보고서대상기간'  @description: '보고서 대상 기간 (2025-01, 2025-05-W3)';
        target_org_id     : String(50)  @title: '대상조직ID'   @description: '보고서 대상 조직 식별자';
        type              : String(50)  @title: '타입'       @description: '실행 타입';
        status            : String(20)  @title: '상태'       @description: '실행 상태 (RUNNING, SUCCESS, FAILED)';
        param_data        : Map         @title: '파라미터데이터'  @description: '실행 시 사용된 변수값들 (JSON 포멧)';
        start_time        : DateTime    @title: '시작시간'     @description: '실행 시작시간';
        end_time          : DateTime    @title: '종료시간'     @description: '실행 종료시간';
        // created_at        : Date         @title: '생성일자'     @description: '생성일자';
        // created_by        : String(100)  @title: '생성자'      @description: '생성자';

        // 관계: 해당 실행이 속한 보고서
        report            : Association to Report
                                on report.id = $self.report_id;

        // 관계: 해당 실행의 컴포넌트 결과들
        component_results : Composition of many Component_Result
                                on component_results.execution_id = $self.id;
}

/**
 * 보고서 실행 결과 메타데이터
 */
@cds.autoexpose: true
entity Component_Result : managed {
    key execution_id   : UUID          @title: '실행ID'    @description: '실행 고유 식별자';
    key component_id   : String(50)    @title: '컴포넌트ID'  @description: '컴포넌트 고유 식별자';
        page_number    : Integer       @title: '페이지번호'   @description: '페이지 번호';
        display_order  : Integer       @title: '화면표시순서'  @description: '컴포넌트 화면 표시 순서';
        result_data    : Map           @title: '결과데이터'   @description: '실행 결과 데이터 (JSON 포멧)';
        execution_time : Integer       @title: '수행시간'    @description: '수행 시간';
        status         : String(20)    @title: '상태'      @description: '수행 상태 (RUNNING, SUCCESS, FAILED)';
        error_message  : String(2000)  @title: '에러메시지'   @description: '수행에러 메시지';
        // created_at     : Date          @title: '생성일자'    @description: '생성일자';
        // created_by     : String(100)   @title: '생성자'     @description: '생성자';

        // 관계: 해당 결과가 속한 실행
        execution      : Association to Execution
                             on execution.id = $self.execution_id;

        // 관계: 해당 결과의 컴포넌트
        component      : Association to Component
                             on component.id = $self.component_id;
}
