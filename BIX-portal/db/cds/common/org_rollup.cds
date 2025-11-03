using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';
using common.org_type as common_org_type from './org_type';

namespace common;

/**
 * 조직 계층구조 피벗 테이블
 * 
 * MASTER TABLE / SNAPSHOT
 * [BIX 테이블]
 * 
 * - COMMON_ORG > COMMON_ORG_FULL_LEVEL_VIEW 데이터 snapshot 테이블
 */
entity org_rollup : managed { 
    key ver             : String(20)  @title: '인터페이스 버전';
        ver_detail      : Association to one common_version
                              on ver_detail.ver = $self.ver;
    key org_id          : String(20)  @title: '조직 ID';
    key org_ccorg_cd    : String(8)   @title: 'ERP Cost Center';
        org_tp_detail   : Association to one common_org_type
                              on org_tp_detail.ccorg_cd = $self.org_ccorg_cd;
        org_sort_order  : String(100) @title: '정렬순서';
        org_parent      : String(10)  @title: '상위조직 ID';
        org_name        : String(50)  @title: '조직 이름';
        org_level       : String(10)  @title: '조직 레벨';
        org_type        : String(10)  @title: '조직 타입';
        lv1_id          : String(20);
        lv1_name        : String(50);
        lv1_ccorg_cd    : String(8);
        lv1_sort_order  : String(100);
        lv2_id          : String(20);
        lv2_name        : String(50);
        lv2_ccorg_cd    : String(8);
        lv2_sort_order  : String(100);
        lv3_id          : String(20);
        lv3_name        : String(50);
        lv3_ccorg_cd    : String(8);
        lv3_sort_order  : String(100);
        div_id          : String(20);
        div_name        : String(50);
        div_ccorg_cd    : String(8);
        div_sort_order  : String(100);
        hdqt_id         : String(20);
        hdqt_name       : String(50);
        hdqt_ccorg_cd   : String(8);
        hdqt_sort_order : String(100);
        team_id         : String(20);
        team_name       : String(50);
        team_ccorg_cd   : String(8);
        team_sort_order : String(100);
}
