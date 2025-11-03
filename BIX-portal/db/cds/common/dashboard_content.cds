using {
    cuid,
    managed
} from '@sap/cds/common';
using common.dashboard_list as dashboard_list from './dashboard_list';

namespace common;

/**
 * 대시보드 컨텐츠 내역 테이블
 * 
 * MASTER
 * [BIX TABLE]
 */
entity dashboard_content : cuid, managed {
        dashboard    : Association to one dashboard_list;
        Parent       : Association to one dashboard_content;
        Child        : Composition of many dashboard_content
                           on Child.Parent = $self;
        title        : String(50);
        sub_title    : String(100);
        ui_seq       : Integer;
        widget_id    : String(50);
        column_width : Integer;
}
