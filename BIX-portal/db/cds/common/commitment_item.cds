using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';

namespace common;

/**
 * 약정항목(중계정) 본 테이블
 *
 * MASTER TABLE
 * [인터페이스: ERP]
 */
entity commitment_item : managed {
    key ver               : String(20)          @title: '인터페이스 버전';
        ver_detail        : Association to one common_version
                                on ver_detail.ver = $self.ver;
    key commitment_item   : String(24) not null @title: '중계정';
        description       : String(40)          @title: '중계정 정보';
        budget_control_yn : Boolean             @title: '통제 여부';
}
