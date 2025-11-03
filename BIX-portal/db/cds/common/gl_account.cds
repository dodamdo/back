using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';

namespace common;

/**
 * GL 계정 마스터 테이블
 *
 * MASTER TABLE
 * [인터페이스: ERP]
 */
entity gl_account : managed {
    key ver             : String(20) @title: '인터페이스 버전';
        ver_detail      : Association to one common_version
                              on ver_detail.ver = $self.ver;
    key gl_account      : String(10) @title: '계정코드';
    key commitment_item : String(24) @title: '중계정';
        name            : String(40) @title: 'GL계정 이름';
}
