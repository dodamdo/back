using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';

namespace common;

/**
 * pending
 * 프로젝트 마스터 스냅샷 테이블
 *
 * MASTER TABLE / SNAPSHOT
 * [BIX 테이블]
 *
 * - COMMON_PROJECT_VIEW 의 속도 문제(join 조건 과다) 스냅샷 저장 테이블
 */
entity project_snapshot : managed {
    key ver                    : String(20)  @title: '버전번호';
        ver_detail             : Association to one common_version
                                     on ver_detail.ver = $self.ver;
    key seq                    : Integer default 0;
        prj_year               : String(4);
        prj_month              : String(2);
    key prj_no                 : String(20)  @title: '프로젝트 번호';
        prj_nm                 : String(300) @title: '프로젝트 명';
    key if_source              : String(10)  @title: '인터페이스 출처';
        rodr_ccorg_cd          : String(20)  @title: '수주 조직 코드';
        sale_ccorg_cd          : String(20)  @title: '매출 조직 코드';
        cstco_cd               : String(20)  @title: '고객사 코드';
        cstco_nm               : String(100) @title: '고객사 명';
        prj_prfm_str_dt        : Date        @title: '사업수행 시작일자';
        prj_prfm_end_dt        : Date        @title: '사업수행 종료일자';
        crov_div_yn            : Boolean     @title: '이월 여부';
        ovse_biz_yn            : Boolean     @title: '해외 사업 여부';
        relsco_yn              : Boolean     @title: '관계사 여부';
        prj_tp_cd              : String(20)  @title: '프로젝트 유형 코드';
        prj_tp_nm              : String(20)  @title: '프로젝트 유형 명';
        itsm_div_yn            : Boolean     @title: 'ITSM 여부';
        cnvg_biz_yn            : Boolean     @title: '융복합 사업 여부';
        quote_issue_no         : String(20)  @title: '견적발행번호';
        quote_target_no        : String(20)  @title: '견적대상번호';
        si_os_div_cd           : String(20)  @title: 'SI OS 구분 코드';
        biz_opp_no             : String(30)  @title: '사업기회번호';
        biz_opp_nm             : String(120) @title: '사업기회명';
        deal_stage_cd          : String(20)  @title: 'Deal Stage 코드';
        margin_rate            : Decimal(5, 2)
                                             @title: '목표수익율(마진율)';
        dgtr_task_cd           : String(30)  @title: 'DT 과제 코드';
        dgtr_task_nm           : String(30)  @title: 'DT 과제 명';
        biz_tp_account_cd      : String(30)  @title: 'Account 구분 코드';
        biz_tp_account_nm      : String(30)  @title: 'Account 구분 명';
        cls_rsn_tp_cd          : String(30)  @title: '사업기회 종료 구분코드';
        cls_rsn_tp_nm          : String(30)  @title: '사업기회 종료 구분 명';
        bd_n1_cd               : String(20)  @title: '비즈니스도메인 1';
        bd_n2_cd               : String(20)  @title: '비즈니스도메인 2';
        bd_n3_cd               : String(20)  @title: '비즈니스도메인 3';
        bd_n4_cd               : String(20)  @title: '비즈니스도메인 4';
        bd_n5_cd               : String(20)  @title: '비즈니스도메인 5';
        bd_n6_cd               : String(20)  @title: '비즈니스도메인 6';
        deal_stage_chg_dt      : Date        @title: 'Deal Stage 변경일';
        biz_opp_no_sfdc        : String(18)  @title: '사업기회 ID';
        expected_contract_date : Date        @title: '예상 계약일자';
        cnrc_dt                : Date        @title: '[Reserved] 수주 계약 일자';
        dt_tp                  : String(20)  @title: '[Reserved] DT TYPE';
        tech_nm                : String(40)  @title: '[Reserved] 적용기술(명)';
        brand_nm               : String(100) @title: '[Reserved] 브랜드(명)';
        is_delivery            : Boolean;
        is_total_cc            : Boolean;
        org_tp                 : String(20);
        org_level              : String(10);
        org_id                 : String(20);
        org_ccorg_cd           : String(8);
        org_order              : String(100);
        org_parent             : String(20);
        org_name               : String(50);
        lv1_id                 : String(20);
        lv1_name               : String(50);
        lv1_ccorg_cd           : String(8);
        lv2_id                 : String(20);
        lv2_name               : String(50);
        lv2_ccorg_cd           : String(8);
        lv3_id                 : String(20);
        lv3_name               : String(50);
        lv3_ccorg_cd           : String(8);
        div_id                 : String(20);
        div_name               : String(50);
        div_ccorg_cd           : String(8);
        hdqt_id                : String(20);
        hdqt_name              : String(50);
        hdqt_ccorg_cd          : String(8);
        team_id                : String(20);
        team_name              : String(50);
        team_ccorg_cd          : String(8);
        rodr_is_delivery       : Boolean;
        rodr_is_total_cc       : Boolean;
        rodr_org_tp            : String(20);
        rodr_org_level         : String(10);
        rodr_org_id            : String(20);
        rodr_org_ccorg_cd      : String(8);
        rodr_org_order         : String(100);
        rodr_org_parent        : String(20);
        rodr_org_name          : String(50);
        rodr_lv1_id            : String(20);
        rodr_lv1_name          : String(50);
        rodr_lv1_ccorg_cd      : String(8);
        rodr_lv2_id            : String(20);
        rodr_lv2_name          : String(50);
        rodr_lv2_ccorg_cd      : String(8);
        rodr_lv3_id            : String(20);
        rodr_lv3_name          : String(50);
        rodr_lv3_ccorg_cd      : String(8);
        rodr_div_id            : String(20);
        rodr_div_name          : String(50);
        rodr_div_ccorg_cd      : String(8);
        rodr_hdqt_id           : String(20);
        rodr_hdqt_name         : String(50);
        rodr_hdqt_ccorg_cd     : String(8);
        rodr_team_id           : String(20);
        rodr_team_name         : String(50);
        rodr_team_ccorg_cd     : String(8);
        exclude_actual_yn      : Boolean;
        exclude_forecast_yn    : Boolean;
        tag                    : String(1);
        sales_ratio            : Decimal(5, 2);
        custom_yn              : Boolean;
}
