using {managed} from '@sap/cds/common';

namespace common;

/**
 * DT 과제 I/F 테이블
 *
 * MASTER TABLE
 * [인터페이스: SFDC]
 */
entity if_dt_task : managed {
    key ver          : String(20)          @title: '인터페이스 버전';
        flag         : String(10)          @title: '인터페이스 상태';
    key dgtr_task_cd : String(30)          @title: 'DT과제 코드';
        dgtr_task_nm : String(30) not null @title: 'DT과제 명';
}
