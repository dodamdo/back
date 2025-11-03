using common from './common_srv';

annotate common.project_master_cust_map_view with {
    // ver               @title      : '인터페이스 버전'
    //                   @Common.Sort: 1                      @Common.Editable: false  @Common.Alignment: 'Center';
    prj_no                    @title      : '프로젝트 번호'                 @Common.Visible : true
                              @Common.Sort: 2                         @Common.Editable: false  @Common.Alignment: 'Center';
    if_source                 @title      : '인터페이스 출처'                @Common.Visible : true
                              @Common.Sort: 3                         @Common.Editable: false  @Common.Alignment: 'Center';
    prj_tp_cd                 @title      : '프로젝트 유형 코드'              @Common.Visible : true
                              @Common.Sort: 4                         @Common.Editable: true   @Common.Alignment: 'Center';
    prj_tp_nm                 @title      : '프로젝트 타입명'                @Common.Visible : true
                              @Common.Sort: 5                         @Common.Editable: true   @Common.Alignment: 'Center';
    bd_n1_cd                  @title      : '비즈니스도메인 1'               @Common.Visible : true
                              @Common.Sort: 6                         @Common.Editable: true   @Common.Alignment: 'Center';
    bd_n2_cd                  @title      : '비즈니스도메인 2'               @Common.Visible : true
                              @Common.Sort: 7                         @Common.Editable: true   @Common.Alignment: 'Center';
    bd_n3_cd                  @title      : '비즈니스도메인 3'               @Common.Visible : true
                              @Common.Sort: 8                         @Common.Editable: true   @Common.Alignment: 'Center';
    bd_n4_cd                  @title      : '비즈니스도메인 4'               @Common.Visible : true
                              @Common.Sort: 9                         @Common.Editable: true   @Common.Alignment: 'Center';
    bd_n5_cd                  @title      : '비즈니스도메인 5'               @Common.Visible : true
                              @Common.Sort: 10                        @Common.Editable: true   @Common.Alignment: 'Center';
    bd_n6_cd                  @title      : '비즈니스도메인 6'               @Common.Visible : true
                              @Common.Sort: 11                        @Common.Editable: true   @Common.Alignment: 'Center';
    prj_nm                    @title      : '프로젝트 명'                  @Common.Visible : true
                              @Common.Sort: 12                        @Common.Editable: true   @Common.Alignment: 'Begin';
    rodr_ccorg_cd             @title      : '수주 조직 코드'                @Common.Visible : true
                              @Common.Sort: 13                        @Common.Editable: true   @Common.Alignment: 'Center';
    sale_ccorg_cd             @title      : '매출 조직 코드'                @Common.Visible : true
                              @Common.Sort: 14                        @Common.Editable: true   @Common.Alignment: 'Center';
    cstco_cd                  @title      : '고객사 코드'                  @Common.Visible : true
                              @Common.Sort: 15                        @Common.Editable: true   @Common.Alignment: 'Center';
    cstco_nm                  @title      : '고객사 명'                   @Common.Visible : true
                              @Common.Sort: 16                        @Common.Editable: true   @Common.Alignment: 'Begin';
    prj_prfm_str_dt           @title      : '사업수행 시작일자'               @Common.Visible : true
                              @Common.Sort: 17                        @Common.Editable: true   @Common.Alignment: 'Center';
    prj_prfm_end_dt           @title      : '사업수행 종료일자'               @Common.Visible : true
                              @Common.Sort: 18                        @Common.Editable: true   @Common.Alignment: 'Center';
    ovse_biz_yn               @title      : '해외 사업 여부'                @Common.Visible : true
                              @Common.Sort: 19                        @Common.Editable: true   @Common.Alignment: 'Center';
    relsco_yn                 @title      : '관계사 여부'                  @Common.Visible : true
                              @Common.Sort: 20                        @Common.Editable: true   @Common.Alignment: 'Center';
    itsm_div_yn               @title      : 'ITSM 여부'                 @Common.Visible : true
                              @Common.Sort: 22                        @Common.Editable: true   @Common.Alignment: 'Center';
    cnvg_biz_yn               @title      : '융복합 사업 여부'               @Common.Visible : true
                              @Common.Sort: 22                        @Common.Editable: true   @Common.Alignment: 'Center';
    quote_issue_no            @title      : '견적발행번호'                  @Common.Visible : true
                              @Common.Sort: 23                        @Common.Editable: true   @Common.Alignment: 'Center';
    quote_target_no           @title      : '견적대상번호'                  @Common.Visible : true
                              @Common.Sort: 24                        @Common.Editable: true   @Common.Alignment: 'Center';
    si_os_div_cd              @title      : 'SI OS 구분 코드'             @Common.Visible : true
                              @Common.Sort: 25                        @Common.Editable: true   @Common.Alignment: 'Center';
    biz_opp_no                @title      : '사업기회번호'                  @Common.Visible : true
                              @Common.Sort: 26                        @Common.Editable: true   @Common.Alignment: 'Center';
    biz_opp_nm                @title      : '사업기회명'                   @Common.Visible : true
                              @Common.Sort: 27                        @Common.Editable: true   @Common.Alignment: 'Begin';
    deal_stage_cd             @title      : 'Deal Stage 코드'           @Common.Visible : true
                              @Common.Sort: 28                        @Common.Editable: true   @Common.Alignment: 'Center';
    margin_rate               @title      : '목표수익율(마진율)'              @Common.Visible : true
                              @Common.Sort: 29                        @Common.Editable: true   @Common.Alignment: 'End';
    dgtr_task_cd              @title      : 'DT 과제 코드'                @Common.Visible : true
                              @Common.Sort: 30                        @Common.Editable: true   @Common.Alignment: 'Center';
    dgtr_task_nm              @title      : 'DT 과제 명'                 @Common.Visible : true
                              @Common.Sort: 31                        @Common.Editable: true   @Common.Alignment: 'Begin';
    biz_tp_account_cd         @title      : 'Account 구분 코드'           @Common.Visible : true
                              @Common.Sort: 32                        @Common.Editable: true   @Common.Alignment: 'Center';
    biz_tp_account_nm         @title      : 'Account 구분 명'            @Common.Visible : true
                              @Common.Sort: 33                        @Common.Editable: true   @Common.Alignment: 'Begin';
    cls_rsn_tp_cd             @title      : '사업기회 종료 구분코드'            @Common.Visible : true
                              @Common.Sort: 34                        @Common.Editable: true   @Common.Alignment: 'Center';
    cls_rsn_tp_nm             @title      : '사업기회 종료 구분 명'            @Common.Visible : true
                              @Common.Sort: 35                        @Common.Editable: true   @Common.Alignment: 'Begin';
    cnrc_dt                   @title      : '[Reserved] 수주 계약 일자'     @Common.Visible : true   @description     : 'SFDC 삭제됨'
                              @Common.Sort: 36                        @Common.Editable: true;
    dt_tp                     @title      : '[Reserved] DT TYPE'      @Common.Visible : true   @description     : 'PLATFORM 에서는 들어옴'
                              @Common.Sort: 37                        @Common.Editable: true   @Common.Alignment: 'Center';
    tech_nm                   @title      : '[Reserved] 적용기술(명)'      @Common.Visible : true   @description     : 'PLATFORM 에서는 들어옴'
                              @Common.Sort: 38                        @Common.Editable: true   @Common.Alignment: 'Begin';
    brand_nm                  @title      : '[Reserved] 브랜드(명)'       @Common.Visible : true   @description     : 'PLATFORM 에서는 들어옴'
                              @Common.Sort: 39                        @Common.Editable: true   @Common.Alignment: 'Begin';
    platform_cstco_cd         @title      : 'platform subkey 고객사 코드'  @Common.Visible : false
                              @Common.Sort: 40                        @Common.Editable: false  @Common.Alignment: 'Center';
    platform_biz_opp_no       @title      : 'platform subkey 사업기회번호'  @Common.Visible : false
                              @Common.Sort: 41                        @Common.Editable: false  @Common.Alignment: 'Center';
    platform_quote_issue_no   @title      : 'platform subkey 견적발행번호'  @Common.Visible : false
                              @Common.Sort: 42                        @Common.Editable: false  @Common.Alignment: 'Center';
    platform_quote_target_no  @title      : 'platform subkey 견적대상번호'  @Common.Visible : false
                              @Common.Sort: 43                        @Common.Editable: false  @Common.Alignment: 'Center';
    exclude_actual_yn         @title      : '실적금액제외 유무'               @Common.Visible : true
                              @Common.Sort: 44                        @Common.Editable: true   @Common.Alignment: 'Center';
    exclude_forecast_yn       @title      : '추정금액제외 유무'               @Common.Visible : true
                              @Common.Sort: 45                        @Common.Editable: true   @Common.Alignment: 'Center';
}

annotate common.project_master_cust_map_pl_view with {
    ver                     @Common.Sort: 1    @Common.Visible: false  @Common.Editable: false  @title: '인터페이스 버전'  @Common.Alignment: 'Center';
    prj_no                  @Common.Sort: 2    @Common.Visible: true   @Common.Editable: false  @title: '프로젝트 번호';
    year                    @Common.Sort: 3    @Common.Visible: true   @Common.Editable: false  @title: '회계연도';
    month                   @Common.Sort: 4    @Common.Visible: true   @Common.Editable: false  @title: '마감월';
    erp_exclude_flag        @Common.Sort: 5    @Common.Visible: false  @Common.Editable: false  @title: 'ERP 중복제거';
    src_type                @Common.Sort: 6    @Common.Visible: false  @Common.Editable: false  @title: '데이터 속성';
    seq                     @Common.Sort: 7    @Common.Visible: true   @Common.Editable: false  @title: 'Platform 구분 pk';
    prj_nm                  @Common.Sort: 8    @Common.Visible: true   @Common.Editable: true   @title: '프로젝트 명';
    if_source               @Common.Sort: 9    @Common.Visible: true   @Common.Editable: false  @title: '인터페이스 출처';
    rodr_ccorg_cd           @Common.Sort: 10   @Common.Visible: true   @Common.Editable: true   @title: '수주 조직 코드';
    sale_ccorg_cd           @Common.Sort: 11   @Common.Visible: true   @Common.Editable: true   @title: '매출 조직 코드';
    cstco_cd                @Common.Sort: 12   @Common.Visible: true   @Common.Editable: true   @title: '고객사 코드';
    cstco_nm                @Common.Sort: 13   @Common.Visible: true   @Common.Editable: true   @title: '고객사 명';
    prj_prfm_str_dt         @Common.Sort: 14   @Common.Visible: true   @Common.Editable: true   @title: '사업수행 시작일자';
    prj_prfm_end_dt         @Common.Sort: 15   @Common.Visible: true   @Common.Editable: true   @title: '사업수행 종료일자';
    crov_div_yn             @Common.Sort: 16   @Common.Visible: true   @Common.Editable: true   @title: '이월 여부';
    ovse_biz_yn             @Common.Sort: 17   @Common.Visible: true   @Common.Editable: true   @title: '해외 사업 여부';
    relsco_yn               @Common.Sort: 18   @Common.Visible: true   @Common.Editable: true   @title: '관계사 여부';
    prj_tp_cd               @Common.Sort: 19   @Common.Visible: true   @Common.Editable: true   @title: '프로젝트 유형 코드';
    prj_tp_nm               @Common.Sort: 20   @Common.Visible: true   @Common.Editable: true   @title: '프로젝트 타입명';
    itsm_div_yn             @Common.Sort: 21   @Common.Visible: true   @Common.Editable: true   @title: 'ITSM 여부';
    cnvg_biz_yn             @Common.Sort: 22   @Common.Visible: true   @Common.Editable: true   @title: '융복합 사업 여부';
    quote_issue_no          @Common.Sort: 23   @Common.Visible: true   @Common.Editable: true   @title: '견적발행번호';
    quote_target_no         @Common.Sort: 24   @Common.Visible: true   @Common.Editable: true   @title: '견적대상번호';
    si_os_div_cd            @Common.Sort: 25   @Common.Visible: true   @Common.Editable: true   @title: 'SI OS 구분 코드';
    biz_opp_no              @Common.Sort: 26   @Common.Visible: true   @Common.Editable: true   @title: '사업기회번호';
    biz_opp_nm              @Common.Sort: 27   @Common.Visible: true   @Common.Editable: true   @title: '사업기회명';
    deal_stage_cd           @Common.Sort: 28   @Common.Visible: true   @Common.Editable: true   @title: 'Deal Stage 코드';
    sales_ratio             @Common.Sort: 29   @Common.Visible: false  @Common.Editable: false  @title: '매출액 비중';
    margin_rate             @Common.Sort: 30   @Common.Visible: true   @Common.Editable: true   @title: '목표수익률';
    dgtr_task_cd            @Common.Sort: 31   @Common.Visible: true   @Common.Editable: true   @title: 'DT 과제 코드';
    dgtr_task_nm            @Common.Sort: 32   @Common.Visible: true   @Common.Editable: true   @title: 'DT 과제 명';
    biz_tp_account_cd       @Common.Sort: 33   @Common.Visible: true   @Common.Editable: true   @title: 'Account 구분 코드';
    biz_tp_account_nm       @Common.Sort: 34   @Common.Visible: true   @Common.Editable: true   @title: 'Account 구분 명';
    cls_rsn_tp_cd           @Common.Sort: 35   @Common.Visible: true   @Common.Editable: true   @title: '사업기회 종료 구분코드';
    cls_rsn_tp_nm           @Common.Sort: 36   @Common.Visible: true   @Common.Editable: true   @title: '사업기회 종료 구분 명';
    bd_n1_cd                @Common.Sort: 37   @Common.Visible: true   @Common.Editable: true   @title: '비즈니스도메인 1';
    bd_n2_cd                @Common.Sort: 38   @Common.Visible: true   @Common.Editable: true   @title: '비즈니스도메인 2';
    bd_n3_cd                @Common.Sort: 39   @Common.Visible: true   @Common.Editable: true   @title: '비즈니스도메인 3';
    bd_n4_cd                @Common.Sort: 40   @Common.Visible: true   @Common.Editable: true   @title: '비즈니스도메인 4';
    bd_n5_cd                @Common.Sort: 41   @Common.Visible: true   @Common.Editable: true   @title: '비즈니스도메인 5';
    bd_n6_cd                @Common.Sort: 42   @Common.Visible: true   @Common.Editable: true   @title: '비즈니스도메인 6';
    deal_stage_chg_dt       @Common.Sort: 43   @Common.Visible: false  @title          : 'Deal Stage 변경일';
    biz_opp_no_sfdc         @Common.Sort: 44   @Common.Visible: false  @title          : '사업기회 ID';
    expected_contract_date  @Common.Sort: 45   @Common.Visible: false  @title          : '예상 계약일자';
    cnrc_dt                 @Common.Sort: 46   @Common.Visible: true   @Common.Editable: true   @title: '[Reserved] 수주 계약 일자';
    dt_tp                   @Common.Sort: 47   @Common.Visible: true   @Common.Editable: true   @title: '[Reserved] DT TYPE';
    tech_nm                 @Common.Sort: 48   @Common.Visible: true   @Common.Editable: true   @title: '[Reserved] 적용기술(명)';
    brand_nm                @Common.Sort: 49   @Common.Visible: true   @Common.Editable: true   @title: '[Reserved] 브랜드(명)';
    is_delivery             @Common.Sort: 50   @Common.Visible: false  @title          : 'Delivery 구분자';
    is_total_cc             @Common.Sort: 51   @Common.Visible: false  @title          : 'SG&A 전사 조직여부';
    org_tp                  @Common.Sort: 52   @Common.Visible: false  @title          : '조직 유형';
    org_level               @Common.Sort: 53   @Common.Visible: false  @title          : '조직 레벨';
    org_id                  @Common.Sort: 54   @Common.Visible: false  @title          : '조직 ID';
    org_ccorg_cd            @Common.Sort: 55   @Common.Visible: false  @title          : 'ERP Cost Center';
    org_order               @Common.Sort: 56   @Common.Visible: false  @title          : '정렬순서';
    org_parent              @Common.Sort: 57   @Common.Visible: false  @title          : '상위조직 ID';
    org_name                @Common.Sort: 58   @Common.Visible: false  @title          : '조직 이름';
    exclude_actual_yn       @Common.Sort: 151  @Common.Visible: true   @Common.Editable: true   @title: '실적금액제외 유무';
    exclude_forecast_yn     @Common.Sort: 152  @Common.Visible: true   @Common.Editable: true   @title: '추정금액제외 유무';
}
