namespace cube;

using { cube.Dim_Project, cube.Dim_Biz_Domain } from './dimensions';

/**
 * 프로젝트-비즈니스도메인 브릿지
 */
entity Bridge_Project_Bd {
    key project       : Association to Dim_Project @title: '프로젝트';
    key biz_domain    : Association to Dim_Biz_Domain @title: '비즈니스도메인';
    ver               : String(10) @title: '인터페이스 버전';
    is_current        : Boolean default true @title: '현재여부';
    load_date         : Date @title: '적재일';
}