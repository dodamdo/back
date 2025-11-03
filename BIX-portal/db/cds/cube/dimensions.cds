namespace cube;

using {
    Currency,
    managed,
    cuid
} from '@sap/cds/common';

/**
 * 조직 디멘젼
 */
entity Dim_Org : cuid, {
    org_ccorg_cd   : String(20) @title: '조직ERP코드';
    org_id         : String(50) @title: '조직ID';
    org_name       : String(100) @title: '조직명';
    org_level      : String(20) @title: '조직레벨'; 
    org_tp         : String(50) @title: '조직구분';
    org_order      : String(50) @title: '조직순서';
    org_parent     : String(20) @title: '상위조직';
    
    is_delivery    : Boolean default true @title: 'Biz조직여부';
    is_total_cc    : Boolean default true @title: '전사조직여부';
    
    // 레벨별 조직 정보
    lv1_id         : String(50) @title: '레벨1조직ID';
    lv1_name       : String(100) @title: '레벨1조직명';
    lv1_ccorg_cd   : String(20) @title: '레벨1조직ERP코드';
    lv2_id         : String(50) @title: '레벨2조직ID';
    lv2_name       : String(100) @title: '레벨2조직명';
    lv2_ccorg_cd   : String(20) @title: '레벨2조직ERP코드';
    lv3_id         : String(50) @title: '레벨3조직ID';
    lv3_name       : String(100) @title: '레벨3조직명';
    lv3_ccorg_cd   : String(20) @title: '레벨3조직ERP코드';
    
    // 사업부/본부/팀
    div_id         : String(50) @title: '사업부ID';
    div_name       : String(100) @title: '사업부명';
    div_ccorg_cd   : String(20) @title: '사업부조직ERP코드';
    hdqt_id        : String(50) @title: '본부ID';
    hdqt_name      : String(100) @title: '본부명';
    hdqt_ccorg_cd  : String(20) @title: '본부조직ERP코드';
    team_id        : String(50) @title: '팀ID';
    team_name      : String(100) @title: '팀명';
    team_ccorg_cd  : String(20) @title: '팀조직ERP코드';
    
    ver            : String(10) @title: '인터페이스 버전';
    is_current     : Boolean default true @title: '현재여부';
    load_date      : Date @title: '적재일';
}

/**
 * 날짜 디멘젼
 */
entity Dim_Date : cuid {
    year                  : Integer @title: '년도';
    quarter               : Integer @title: '분기';
    month                 : Integer @title: '월';
    week                  : Integer @title: '주차';
    year_month_week       : String(12) @title: '년월주차 (YYYY-MM-WW)';
    quarter_name          : String(10) @title: '분기명';
    month_name            : String(20) @title: '월명';
    week_name             : String(50) @title: '주차명';
    week_start_date       : Date @title: '주차시작일';
    week_end_date         : Date @title: '주차종료일';
    is_current_year       : Boolean default false @title: '현재년도여부';
    is_current_quarter    : Boolean default false @title: '현재분기여부';
    is_current_month      : Boolean default false @title: '현재월여부';
    is_current_week       : Boolean default false @title: '현재주차여부';
    is_last_year          : Boolean default false @title: '전년도여부';
    is_last_quarter       : Boolean default false @title: '전분기여부';
    is_last_month         : Boolean default false @title: '전월여부';
    is_last_week          : Boolean default false @title: '전주차여부';
    load_date             : Date @title: '적재일';
}

/**
 * 계정 디멘젼
 */
entity Dim_Account : cuid, {
    biz_tp_account_cd : String(50) @title: '계정구분코드';
    biz_tp_account_nm : String(200) @title: '계정구분명';
    type              : String(20) @title: '계정타입';
    sort_order        : Integer @title: '정렬순서';
    ver               : String(10) @title: '인터페이스 버전';
    is_current        : Boolean default true @title: '현재여부';
    load_date         : Date @title: '적재일';
}

/**
 * 고객사 디멘젼
 */
entity Dim_Customer : cuid, {
    cstco_cd          : String(50) @title: '고객사코드';
    cstco_nm          : String(200) @title: '고객사명';
    account           : Association to Dim_Account @title: 'Account';
    country           : String(10) @title: '국가코드';
    relsco_yn         : Boolean @title: '관계사여부';
    biz_type          : String(50) @title: '업종구분';
    erp_pbl_div_rcid  : String(50) @title: 'ERP공공구분';
    use_yn            : Boolean default true @title: '사용여부';
    ver               : String(10) @title: '인터페이스 버전';
    is_current        : Boolean default true @title: '현재여부';
    load_date         : Date @title: '적재일';
}

/**
 * 데이터 소스 유형 디멘젼
 */
entity Dim_Src_Type : cuid, {
    src_type_cd     : String(5)      @title: '데이터소스유형코드';
    src_type_nm     : String(50)     @title: '데이터소스유형명';
    DESCRIPTION     : String(200)    @title: '설명';
    is_current      : Boolean        @title: '현재여부';
    load_date       : Date           @title: '적재일자';
}

/**
 * 프로젝트 디멘젼
 */
entity Dim_Project : cuid, {
    seq                     : Integer @title: '시퀀스';
    prj_no                  : String(50) @title: '프로젝트번호';
    prj_nm                  : String(500) @title: '프로젝트명';
    prj_tp_cd               : String(50) @title: '프로젝트유형코드';
    prj_tp_nm               : String(200) @title: '프로젝트유형명';
    src_type                : Association to Dim_Src_Type @title: '데이터소스유형ID';
    category                : String(20) @title: '프로젝트분류';
    
    if_source               : String(50) @title: '인터페이스출처';
    prj_prfm_str_dt         : Date @title: '프로젝트수행시작일자';
    prj_prfm_end_dt         : Date @title: '프로젝트수행종료일자';
    cnrc_dt                 : Date @title: '수주계약일자';
    itsm_div_yn             : Boolean @title: 'ITSM구분여부';
    ovse_biz_yn             : Boolean @title: '해외사업여부';
    crov_div_yn             : Boolean @title: '이월여부';
    cnvg_biz_yn             : Boolean @title: '융합사업여부';
    relsco_yn               : Boolean @title: '관계사여부';
    non_mm_yn               : Boolean @title: 'Non-MM여부';

    margin_rate             : Decimal(5,2) @title: '마진율';
    ver                     : String(10) @title: '인터페이스 버전';
    is_current              : Boolean default true @title: '현재여부';
    load_date               : Date @title: '적재일';
}

/**
 * 비즈니스 도메인 디멘젼
 */
entity Dim_Biz_Domain : cuid, {
    bd_cd          : String(50) @title: '도메인코드';
    bd_nm          : String(200) @title: '도메인명';
    bd_level       : Integer @title: '도메인레벨';
    ver            : String(10) @title: '인터페이스 버전';
    is_current     : Boolean default true @title: '현재여부';
    load_date      : Date @title: '적재일';
}

/**
 * 거래 단계 디멘젼
 */
entity Dim_Deal_Stage : cuid, {
    deal_stage_cd  : String(50) @title: '거래단계코드';
    deal_stage_nm  : String(200) @title: '거래단계명';
    stage_order    : Integer @title: '스테이지순서';
    ver            : String(10) @title: '인터페이스 버전';
    is_current     : Boolean default true @title: '현재여부';
    load_date      : Date @title: '적재일';
}

/**
 * DT과제 디멘젼
 */
entity Dim_Dt_Task : cuid, {
    dgtr_task_cd   : String(50) @title: 'DT과제코드';
    dgtr_task_nm   : String(200) @title: 'DT과제명';
    sort_order     : Integer @title: '정렬순서';
    ver            : String(10) @title: '인터페이스 버전';
    is_current     : Boolean default true @title: '현재여부';
    load_date      : Date @title: '적재일';
}

/**
 * 사업기회 디멘젼
 */
entity Dim_Biz_Opp : cuid, {
    biz_opp_no_sfdc             : String(50) @title: 'SFDC사업기회번호';
    biz_opp_nm                  : String(500) @title: '사업기회명';
    deal_stage                  : Association to Dim_Deal_Stage @title: '거래단계';
    deal_stage_change_date      : Date @title: '거래단계변경일';
    cls_rsn                     : Association to Dim_Cls_Rsn @title: '종료사유';
    expected_contract_date      : Date @title: '예상계약일';
    ver                         : String(10) @title: '인터페이스버전';
    is_current                  : Boolean default true @title: '현재여부';
    load_date                   : Date @title: '적재일';
}

/**
 * 종료사유 디멘젼
 */
entity Dim_Cls_Rsn : cuid, {
    cls_rsn_tp_cd    : String(50) @title: '사업기회종료사유코드';
    cls_rsn_tp_nm    : String(200) @title: '사업기회종료사유명';
    sort_order       : Integer @title: '정렬순서';
    is_current       : Boolean default true @title: '현재여부';
    load_date        : Date @title: '적재일';
}


/**
 * 중계정 디멘젼
 */
entity Dim_Commitment_Item : cuid, {
    commitment_item             : String(10) @title: '중계정코드';
    description                 : String(200) @title: '설명';
    budget_control_yn           : Boolean @title: '통제여부'; // TRUE: 통제, FALSE: 비통제
    ver                         : String(20) @title: '인터페이스버전';
    is_current                  : Boolean @title: '현재여부';
    load_date                   : Date @title: '적재일';
}

/**
 * GL계정 디멘젼
 */
entity Dim_GL_Account : cuid, {
    gl_account                  : String(10) @title: 'GL계정코드';
    commitment_item             : Association to Dim_Commitment_Item @title: '중계정'; // FK
    name                        : String(200) @title: '계정명';
    ver                         : String(20) @title: '인터페이스버전';
    is_current                  : Boolean @title: '현재여부';
    load_date                   : Date @title: '적재일';
}