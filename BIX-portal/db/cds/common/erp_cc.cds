using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';

namespace common;

/**
 * 코스트센터 I/F 테이블
 *
 * MASTER TABLE
 * [인터페이스: ERP]
 */
entity erp_cc : managed {
    key ver             : String(20)          @title: '인터페이스 버전';
        ver_detail      : Association to one common_version
                              on ver_detail.ver = $self.ver;
    key ccorg_cd        : String(8) not null  @title: 'ERP Cost Center';
        name            : String(50) not null @title: '조직 이름';
        cost_center     : String(8) not null  @title: 'ERP Cost Center';
        validate_str_dt : String(8)           @title: '효력시작일';
        validate_end_dt : String(8)           @title: '효력종료일';
}
