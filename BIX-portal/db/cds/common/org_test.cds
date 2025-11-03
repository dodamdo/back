using {managed} from '@sap/cds/common';

namespace common;

/**
 * pending
 * 조직 공통 테이블
 */
entity org_test : managed {
    key ver        : String(20)          @title: '인터페이스 버전';
    key id         : String(20) not null @title: '조직 ID';
        name       : String(50) not null @title: '조직 이름';
        parent     : String(10)          @title: '상위조직 ID';
        order      : String(100)         @title: '소팅 순서';
        sort_order : String(100)         @title: '정렬순서';
        str_dt     : String(10)          @title: '시작일';
        end_dt     : String(10)          @title: '종료일';
        use_yn     : Boolean             @title: '사용 여부';
        ccorg_cd   : String(8) not null  @title: 'ERP Cost Center';
        type       : String(10) not null @title: '조직 타입';
        Parent_org : Association to one org_test
                         on Parent_org.id = $self.parent;
        Child_org  : Association to many org_test
                         on Child_org.Parent_org = $self;
};

entity org_hierarchy_test : managed {
    key org_id          : String(20);
        org_ccorg_cd    : String(8);
        org_order       : String(100);
        org_sort_order  : String(100);
        org_parent      : String(10);
        org_name        : String(50);
        org_level       : String(10);
        org_type        : String(10);
        is_delivery     : Boolean;
        is_total_cc     : Boolean;
        org_tp          : String(20);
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
        drill_state     : String(10);
        hierarchy_level : Integer;
        parent          : Association to one org_hierarchy_test
                              on parent.org_parent = $self.org_id;
}
