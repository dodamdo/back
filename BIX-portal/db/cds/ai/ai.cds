using {
    cuid,
    managed
} from '@sap/cds/common';

namespace ai;

entity report_list : cuid, managed {
    dashboard    : Association to one report_dashboard;
    Parent       : Association to one report_list;
    Child        : Composition of many report_list
                       on Child.Parent = $self;
    title        : String(50);
    sub_title    : String(100);
    ui_seq       : Integer;
    widget_id    : String(50);
    column_width : Integer;
    page         : Integer; // 페이징 순서
}

entity report_dashboard : cuid, managed { // DashBoard 테이블
    parent_id : String(50);
    name      : String(50) not null; // 메뉴의 이름 (Works, Collaboration, Process 등)
    type      : String(50); // month, week
    ui_seq    : Integer;
    delete_yn : Boolean;
    use_yn    : Boolean;
    content   : Composition of many report_list // 라운드
                    on content.dashboard = $self;
};
