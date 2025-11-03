using {
    cuid,
    managed
} from '@sap/cds/common';


namespace common;

/**
 * AI 리포트 권한관리 테이블
 * 
 * MASTER TABLE
 * [BIX 테이블]
 */
entity report_role_map : cuid, managed {
    emp_no : String(10);
    ccorg_cd : String(10);  // 특정 부문이 아닌 전체인 경우 null 및 빈 값
    report_type : String(10);
}
