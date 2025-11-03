using {managed} from '@sap/cds/common';
using common.prj_tp_view as common_prj_tp_view from '../common/view/prj_tp_view';
using common.dt_task_view as common_dt_task_view from '../common/view/dt_task_view';

namespace common;

/**
 * 프로젝트 마스터 변경관리 테이블
 * 
 * MASTER TABLE
 * [BIX 테이블]
 * 
 * - 프로젝트 타입 / BD1~6 BIX 에서 커스터마이징 용도의 관리 테이블
 */
entity project_master_map : managed {
    key prj_no           : String(20) @title: '프로젝트 번호';
        dgtr_task_cd     : String(30) @title: 'DT 과제 코드';
        dgtr_task_detail : Association to one common_dt_task_view
                               on dgtr_task_detail.dgtr_task_cd = $self.dgtr_task_cd;
        prj_tp_cd        : String(20) @title: '프로젝트 유형 코드';
        prj_tp_detail    : Association to one common_prj_tp_view
                               on prj_tp_detail.prj_tp_cd = $self.prj_tp_cd;
        bd_n1_cd         : String(20) @title: '비즈니스도메인 1';
        bd_n2_cd         : String(20) @title: '비즈니스도메인 2';
        bd_n3_cd         : String(20) @title: '비즈니스도메인 3';
        bd_n4_cd         : String(20) @title: '비즈니스도메인 4';
        bd_n5_cd         : String(20) @title: '비즈니스도메인 5';
        bd_n6_cd         : String(20) @title: '비즈니스도메인 6';
}
