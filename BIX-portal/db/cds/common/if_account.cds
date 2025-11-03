using {managed} from '@sap/cds/common';

namespace common;

/**
 * 고객 어카운트 I/F 테이블
 *
 * MASTER TABLE
 * [인터페이스: SFDC]
 */
entity if_account : managed {
    key ver               : String(20) @title: '인터페이스 버전';
        flag              : String(10) @title: '인터페이스 상태';
    key biz_tp_account_cd : String(30) @title: 'Account 구분 코드';
        biz_tp_account_nm : String(30) @title: 'Account 구분명';
}
