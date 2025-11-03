using {managed} from '@sap/cds/common';
using common.version as common_version from './version';

namespace common;

/**
 * sfdc 주간 배치 version 정보 테이블
 *
 * MASTER TABLE
 * [BIX 테이블]
 */
@cds.autoexpose: true
entity version_sfdc : managed {
    key if_id      : UUID not null                 @title: 'I/F ID';
        ver        : String(20);
        ver_detail : Association to one common_version
                         on ver_detail.ver = $self.ver;
        ver_sfdc   : String(20) not null           @title: 'version(D + YYYY + MM + Seq(2자리))'  @description: ''; //ex)D20250501
        tag        : String(1) not null            @title: 'C(candidate), F(final)';
        year       : String(4) not null            @title: '년';
        month      : String(2) not null            @title: '월';
        week       : String(2) not null            @title: '주';
        day        : String(2) not null            @title: '일';
        auto_yn    : Boolean default true not null @title: '자동/수동 배치 여부';
}
