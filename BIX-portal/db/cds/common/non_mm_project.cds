using {managed} from '@sap/cds/common';

namespace common;

/**
 * 프로젝트 마스터 NON-MM 해당 프로젝트 SNAPSHOT
 *
 * MASTER TABLE
 * [BIX 테이블]
 */
entity non_mm_project : managed {
    key year     : String(4);
    key month    : String(2);
    key seq      : Integer;
    key prj_no   : String(20) @title: '프로젝트 번호';
    key src_type : String(2);
}