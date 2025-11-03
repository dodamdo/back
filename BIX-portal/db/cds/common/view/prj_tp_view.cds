using common.code_item as common_code_item from '../code';

namespace common;

/**
 * PRJ_TP_CD(프로젝트 타입) - BD1/2 매핑 뷰
 */
view prj_tp_view as
    select
        key sort_order,
        value                  as prj_tp_cd : String(20) @title: '프로젝트 유형 코드',
        name                   as prj_tp_nm : String(20) @title: '프로젝트 유형 명',
        value_opt1_detail.name as bd_n1_cd  : String(20) @title: '비즈니스 도메인 1',
        value_opt2_detail.name as bd_n2_cd  : String(20) @title: '비즈니스 도메인 2'
    from common_code_item
    where
        header.category = 'project_type';
