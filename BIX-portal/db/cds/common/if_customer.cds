using {managed} from '@sap/cds/common';

namespace common;

/**
 * 고객사 본 테이블
 * 
 * MASTER TABLE
 * [인터페이스: ERP (메인) & SFDC (서브)]
 *
 * - SFDC => 미등록 고객사 (INSERT) / 고객 - 고객사 어카운트 정보 (UPDATE)
 */
entity if_customer : managed {
    key ver               : String(20)           @title: '인터페이스 버전';
        flag              : String(10)           @title: '인터페이스 상태';
    key code              : String(18)           @title: '고객 코드';
        name              : String(100) not null @title: '고객사 명';
        rpstr_name        : String(300)          @title: '고객사 대표자 명';
        country           : String(3)            @title: '국가 코드';
        biz_type          : String(300)          @title: '업종 구분 RCID';
        relsco_yn         : Boolean              @title: '관계사 여부';
        biz_tp_account_cd : String(30)           @title: 'Account 코드';
        use_yn            : Boolean              @title: '사용 여부';
}
