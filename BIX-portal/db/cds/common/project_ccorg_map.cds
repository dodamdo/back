using {managed} from '@sap/cds/common';
using common.org_full_level_view as common_org_full_level_view from '../common/view/org_full_level_view';

namespace common;

/**
 * 프로젝트 수주/매출 조직 매핑 테이블
 *
 * MASTER TABLE
 * [BIX 테이블]
 *
 * - 24' 프로젝트 등 프로젝트조직을 PRJ_NO 로 별도 매핑해야 하는 케이스 처리용도
 */
entity project_ccorg_map : managed {
    key prj_no          : String(20)  @title: '프로젝트 번호';
    key seq             : Integer;
    key year            : String(4) default '';
        if_source       : String(10)  @title: '인터페이스 출처';
        rodr_ccorg_cd   : String(20)  @title: '수주 조직 코드';
        rodr_org_detail : Association to one common_org_full_level_view
                              on rodr_org_detail.org_ccorg_cd = $self.rodr_ccorg_cd
                              and rodr_org_detail.org_tag = 'C';
        sale_ccorg_cd   : String(20)  @title: '매출 조직 코드';
        sale_org_detail : Association to one common_org_full_level_view
                              on sale_org_detail.org_ccorg_cd = $self.sale_ccorg_cd
                              and sale_org_detail.org_tag = 'C';
}
