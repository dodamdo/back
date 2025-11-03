using {managed} from '@sap/cds/common';
using common.prj_tp_view as common_prj_tp_view from '../common/view/prj_tp_view';
using common.dt_task_view as common_dt_task_view from '../common/view/dt_task_view';
using common.org_full_level_view as common_org_full_level_view from '../common/view/org_full_level_view';
using common.customer_view as common_customer_view from '../common/view/customer_view';
using common.account_customer_map_view as common_account_customer_map_view from '../common/view/account_customer_map_view';
using common.cls_rsn_tp_view as common_cls_rsn_tp_view from '../common/view/cls_rsn_tp_view';
using common.account_view as common_account_view from '../common/view/account_view';

namespace common;

/**
 * 프로젝트 마스터 변경관리 테이블
 *
 * MASTER TABLE
 * [BIX 테이블]
 *
 * - 프로젝트 타입 / BD1~6 BIX 에서 커스터마이징 용도의 관리 테이블
 */
entity project_master_cust_map : managed {
    key prj_no                   : String(20)            @title: '프로젝트 번호';
    key if_source                : String(10)            @title: '인터페이스 출처';
    key platform_cstco_cd        : String(20)            @title: 'platform subkey 고객사 코드';
    key platform_biz_opp_no      : String(30)            @title: 'platform subkey 사업기회번호';
    key platform_quote_issue_no  : String(20)            @title: 'platform subkey 견적발행번호';
    key platform_quote_target_no : String(20)            @title: 'platform subkey 견적대상번호';
        memo                     : String(1000)          @title: '등록사유';
        dgtr_task_cd             : String(30)            @title: 'DT 과제 코드';
        dgtr_task_detail         : Association to one common_dt_task_view
                                       on dgtr_task_detail.dgtr_task_cd = $self.dgtr_task_cd;
        prj_tp_cd                : String(20)            @title: '프로젝트 유형 코드';
        prj_tp_detail            : Association to one common_prj_tp_view
                                       on prj_tp_detail.prj_tp_cd = $self.prj_tp_cd;
        bd_n1_cd                 : String(20)            @title: '비즈니스도메인 1';
        bd_n2_cd                 : String(20)            @title: '비즈니스도메인 2';
        bd_n3_cd                 : String(20)            @title: '비즈니스도메인 3';
        bd_n4_cd                 : String(20)            @title: '비즈니스도메인 4';
        bd_n5_cd                 : String(20)            @title: '비즈니스도메인 5';
        bd_n6_cd                 : String(20)            @title: '비즈니스도메인 6';
        prj_nm                   : String(300)           @title: '프로젝트 명';
        rodr_ccorg_cd            : String(20)            @title: '수주 조직 코드';
        rodr_org_detail          : Association to one common_org_full_level_view
                                       on  rodr_org_detail.org_ccorg_cd = $self.rodr_ccorg_cd
                                       and rodr_org_detail.org_tag      = 'C';
        sale_ccorg_cd            : String(20)            @title: '매출 조직 코드';
        sale_org_detail          : Association to one common_org_full_level_view
                                       on  sale_org_detail.org_ccorg_cd = $self.sale_ccorg_cd
                                       and sale_org_detail.org_tag      = 'C';
        cstco_cd                 : String(20)            @title: '고객사 코드';
        cstco_detail             : Association to one common_customer_view
                                       on cstco_detail.code = $self.cstco_cd;
        cstco_account_map_detail : Association to one common_account_customer_map_view
                                       on cstco_account_map_detail.cstco_cd = $self.cstco_cd;
        prj_prfm_str_dt          : Date                  @title: '사업수행 시작일자';
        prj_prfm_end_dt          : Date                  @title: '사업수행 종료일자';
        ovse_biz_yn              : Boolean               @title: '해외 사업 여부';
        relsco_yn                : Boolean               @title: '관계사 여부';

        itsm_div_yn              : Boolean               @title: 'ITSM 여부';
        cnvg_biz_yn              : Boolean               @title: '융복합 사업 여부';
        quote_issue_no           : String(20)            @title: '견적발행번호';
        quote_target_no          : String(20)            @title: '견적대상번호';

        cstco_nm                 : String(100)           @title: '고객사 명';
        prj_tp_nm                : String(20)            @title: '프로젝트 타입명';
        si_os_div_cd             : String(20)            @title: 'SI OS 구분 코드';
        biz_opp_no               : String(30)            @title: '사업기회번호';
        biz_opp_nm               : String(120)           @title: '사업기회명';
        deal_stage_cd            : String(20)            @title: 'Deal Stage 코드';
        margin_rate              : Decimal(5, 2)         @title: '목표수익율(마진율)';

        dgtr_task_nm             : String(30)            @title: 'DT 과제 명';
        biz_tp_account_cd        : String(30)            @title: 'Account 구분 코드';
        biz_tp_account_nm        : String(30)            @title: 'Account 구분 명';
        biz_tp_account_detail    : Association to one common_account_view
                                       on biz_tp_account_detail.biz_tp_account_cd = $self.biz_tp_account_cd;
        cls_rsn_tp_cd            : String(30)            @title: '사업기회 종료 구분코드';
        cls_rsn_tp_nm            : String(30)            @title: '사업기회 종료 구분 명';
        cls_rsn_tp_detail        : Association to one common_cls_rsn_tp_view
                                       on cls_rsn_tp_detail.cls_rsn_tp_cd = $self.cls_rsn_tp_cd;
        cnrc_dt                  : Date                  @title: '[Reserved] 수주 계약 일자'  @description: 'SFDC 삭제됨';
        dt_tp                    : String(20)            @title: '[Reserved] DT TYPE'   @description: 'PLATFORM 에서는 들어옴';
        tech_nm                  : String(40)            @title: '[Reserved] 적용기술(명)'   @description: 'PLATFORM 에서는 들어옴';
        brand_nm                 : String(100)           @title: '[Reserved] 브랜드(명)'    @description: 'PLATFORM 에서는 들어옴';
        exclude_actual_yn        : Boolean default false @title: '실적금액제외 유무';
        exclude_forecast_yn      : Boolean default false @title: '추정금액제외 유무';
}
