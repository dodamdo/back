using {managed} from '@sap/cds/common';

namespace common;

/**
 * GL 계정 테이블 I/F 테이블
 *
 * MASTER TABLE
 * [인터페이스: ERP]
 */
entity if_gl_account : managed {
    key ver             : String(20) @title: '인터페이스 버전';
        flag            : String(10) @title: '인터페이스 상태';
    key gl_account      : String(10) @title: '계정코드';
    key commitment_item : String(24) @title: '중계정';
        description     : String(40) @title: 'description';
}
