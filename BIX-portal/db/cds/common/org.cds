using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';

namespace common;

/**
 * 조직 본 테이블
 *
 * MASTER TABLE
 * [인터페이스: HR]
 * 
 * - 조직 개편시 CCORG_CD 는 유지 / ID는 변경 가능
 * - 데이터, 조직 매핑시 CCORG_CD 사용 => COMMON_ORG_FULL_LEVEL_VIEW
 * - 데이터 조회 파라미터에는 ID 사용
 */
entity org : managed {
    key ver         : String(20)          @title: '인터페이스 버전';
        ver_detail  : Association to one common_version
                          on ver_detail.ver = $self.ver;
    key id          : String(20) not null @title: '조직 ID';
        name        : String(50) not null @title: '조직 이름';
        parent      : String(20)          @title: '상위조직 ID';
        order       : String(100)         @title: '소팅 순서';
        sort_order  : String(100)         @title: '정렬순서';
        str_dt      : String(10)          @title: '시작일';
        end_dt      : String(10)          @title: '종료일';
        use_yn      : Boolean             @title: '사용 여부';
        ccorg_cd    : String(8) not null  @title: 'ERP Cost Center';
        type        : String(10) not null @title: '조직 타입';
        Parent_org  : Association to one org
                          on Parent_org.id = $self.parent;
        Child_org   : Association to many org
                          on Child_org.Parent_org = $self;
        Convert_org : Association to one org
                          on  Convert_org.ccorg_cd  =  $self.ccorg_cd
                          and Convert_org.ver <> $self.ver
                          and Convert_org.ver > $self.ver
}
