using {managed} from '@sap/cds/common';
using common.interface_log_view as common_interface_log_view from '../common/view/interface_log_view';
using common.interface_schedule as common_interface_schedule from '../common/interface_schedule';

namespace common;

/**
 * I/F 배치 목록 마스터
 *
 * MASTER TABLE
 * [BIX 테이블]
 *
 * RCV (Receive) & TRSF (Transfer) : IS or ERP 외부 데이터 인터페이스 배치
 *
 * BIX : BIX 내부코드 배치 실행
 *
 * ETC : 임의 배치실행 (예비용 코드)
 */
entity interface_master : managed {
    key if_step          : String(20)  @title: '인터페이스 단계 (RCV/TRSF/CODE)';
    key source           : String(100) @title: '데이터 출처';
    key table_name       : String(30)  @title: '데이터 처리 대상 테이블 명';
        procedure_name   : String(50)  @title: '실행대상 명';
        ax_if_id         : String(10)  @title: '인터페이스 ID';
        batch_title      : String(50)  @title: '인터페이스 타이틀';
        batch_desc       : String(500) @title: '인터페이스 설명';
        if_name          : String(50)  @title: '인터페이스 명';
        description      : String(500) @title: '설명';
        execute_order    : Integer     @title: '인터페이스 수행 순서';
        namespace        : String(10)  @title: '인터페이스 대상 네임스페이스';
        period           : String(10)  @title: '월/주간';
        job_name         : String(50)  @title: 'Job Scheduler 코드';
        job_detail       : Association to one common_interface_schedule
                               on job_detail.job_name = $self.job_name;
        api              : String(100) @title: '인터페이스 호출 API (RCV 만 해당)';
        api_parameter    : String(100) @title: 'IS API 호출 파라미터';
        api_month_type   : String(10)  @title: 'API 파라미터 추정월/마감월 구분';
        is_yn            : Boolean     @title: 'IS 인터페이스 방식 여부';
        direct_yn        : Boolean     @title: '컨버전 없이 데이터 그대로 적재 여부';
        conversion_logic : String(500) @title: '데이터 컨버전 로직';
        use_yn           : Boolean     @title: '사용여부';
        sort_order       : Integer;
        represent_yn     : Boolean     @title: '대표여부 (로그처리용)';
        dev_complete_yn  : Boolean     @title: '개발여부 (임시)';
        log_detail       : Association to one common_interface_log_view
                               on  log_detail.if_step    = $self.if_step
                               and log_detail.source     = $self.source
                               and log_detail.table_name = $self.table_name;
        trsf_detail      : Association to one interface_master
                               on  trsf_detail.if_step = 'TRSF'
                               and $self.if_step       = 'RCV'
                               and trsf_detail.source  = $self.table_name;
}
