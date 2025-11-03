namespace cube;

using { cube.Dim_Project, cube.Dim_Biz_Opp, cube.Dim_Dt_Task,
        cube.Dim_Date, cube.Dim_Org, cube.Dim_Account, cube.Dim_Customer,
        cube.Dim_GL_Account } from './dimensions';

/**
 * 수주매출 실적 월간 팩트
 */
entity Fact_Revenue_Actual_Monthly {
    project            : Association to Dim_Project @title: '프로젝트';
    biz_opp            : Association to Dim_Biz_Opp @title: '사업기회';
    dt_task            : Association to Dim_Dt_Task @title: 'DT과제';
    date               : Association to Dim_Date @title: '날짜';
    rodr_org           : Association to Dim_Org @title: '수주조직';
    sale_org           : Association to Dim_Org @title: '매출조직';
    account            : Association to Dim_Account @title: '계정';
    customer           : Association to Dim_Customer @title: '고객';
    subsidiary_yn      : Boolean @title: '자회사여부';
    rodr_amt           : Decimal(15,2) @title: '수주';
    sales_amt          : Decimal(15,2) @title: '매출';
    margin_amt         : Decimal(15,2) @title: '마진';
    performance_amt    : Decimal(15,2) @title: '수행';

    ver                : String(10) @title: '인터페이스 버전';
    is_current         : Boolean default true @title: '현재여부';
    load_date          : Date @title: '적재일';
}

/**
 * 수주매출 추정 월간 팩트
 */
entity Fact_Revenue_Forecast_Monthly {
    project              : Association to Dim_Project @title: '프로젝트';
    biz_opp              : Association to Dim_Biz_Opp @title: '사업기회';
    dt_task              : Association to Dim_Dt_Task @title: 'DT과제';
    date                 : Association to Dim_Date @title: '날짜';
    rodr_org             : Association to Dim_Org @title: '수주조직';
    sale_org             : Association to Dim_Org @title: '매출조직';
    account              : Association to Dim_Account @title: '계정';
    customer             : Association to Dim_Customer @title: '고객사';
    subsidiary_yn        : Boolean @title: '자회사여부';
    secured_sales_amt    : Decimal(15,2) @title: '확보매출';
    unsecured_sales_amt  : Decimal(15,2) @title: '미확보매출';
    secured_margin_amt   : Decimal(15,2) @title: '확보마진';
    unsecured_margin_amt : Decimal(15,2) @title: '미확보마진';

    ver                  : String(10) @title: '인터페이스 버전';
    is_current           : Boolean default true @title: '현재여부';
    load_date            : Date @title: '적재일';
}

/**
 * 수주 파이프라인 주간 팩트
 */
entity Fact_Order_Pipeline_Weekly {
    biz_opp            : Association to Dim_Biz_Opp @title: '사업기회';
    dt_task            : Association to Dim_Dt_Task @title: 'DT과제';
    date               : Association to Dim_Date @title: '날짜';
    rodr_org           : Association to Dim_Org @title: '수주조직';
    account            : Association to Dim_Account @title: '계정';
    customer           : Association to Dim_Customer @title: '고객';
    subsidiary_yn      : Boolean @title: '자회사여부';
    rodr_amt           : Decimal(15,2) @title: '수주';
    sales_amt          : Decimal(15,2) @title: '매출';
    margin_amt         : Decimal(15,2) @title: '마진';

    ver                : String(10) @title: '인터페이스 버전';
    is_current         : Boolean default true @title: '현재여부';
    load_date          : Date @title: '적재일';
}

/**
 * 조직 비용 실적 월 누계 팩트
 */
entity Fact_ORG_Cost_Actual_Ytd {
    key org                     : Association to Dim_Org @title: '조직';
    key date                    : Association to Dim_Date @title: '날짜';
    total_labor_amt             : Decimal(15,2) @title: '총인건비';
    billable_labor_amt          : Decimal(15,2) @title: 'Billable인건비';
    indirect_cost_amt           : Decimal(15,2) @title: '간접비';
    sga_amt                     : Decimal(15,2) @title: 'SGA';
    labor_amt                   : Decimal(15,2) @title: '인건비';
    expense_amt                 : Decimal(15,2) @title: '경비';
    investment_amt              : Decimal(15,2) @title: '투자비';

    ver                         : String(10) @title: '인터페이스 버전';
    is_current                  : Boolean default true @title: '현재여부';
    load_date                   : Date @title: '적재일';
}

/**
 * 조직 비용 상세 월 누계 팩트
 */
entity Fact_Org_Cost_Detail_Ytd {
    org                         : Association to Dim_Org @title: '조직';
    date                        : Association to Dim_Date @title: '날짜';
    gl_account                  : Association to Dim_GL_Account @title: 'GL계정';
    cost_type                   : String(20) @title: '비용유형'; // 'EXPENSE', 'INVESTMENT'
    amount                      : Decimal(15,2) @title: '금액';

    ver                         : String(10) @title: '인터페이스 버전';
    is_current                  : Boolean default true @title: '현재여부';
    load_date                   : Date @title: '적재일';
}

/**
 * 조직 PL 실적 월 누계 팩트
 */
entity Fact_Org_PL_Actual_Ytd {
    org                         : Association to Dim_Org;
    date                        : Association to Dim_Date;
    
    // PL 지표
    sales_amt                   : Decimal(15,2) @title: '매출';
    margin_amt                  : Decimal(15,2) @title: '마진';
    margin_ratio                : Decimal(10,2) @title: '마진율';
    
    biz_sga_amt                 : Decimal(15,2) @title: '사업SGA';
    contribution_margin_amt     : Decimal(15,2) @title: '공헌이익';
    
    hq_sga_amt                  : Decimal(15,2) @title: '전사SGA';
    operating_income_amt        : Decimal(15,2) @title: '영업이익';
    operating_margin_ratio      : Decimal(10,2) @title: '영업이익률';
    
    // OI 지표
    dt_sales_amt                : Decimal(15,2) @title: 'DT매출';
    bau_sales_amt               : Decimal(15,2) @title: 'BAU매출';
    offshoring_amt              : Decimal(15,2) @title: 'Offshoring';
    offshoring_mm_ratio         : Decimal(5,2) @title: 'Offshoring MM비율';
    non_mm_sales_amt            : Decimal(15,2) @title: 'Non-MM매출';
    br_cost_ratio               : Decimal(5,2) @title: 'BR비용비율';
    br_mm_ratio                 : Decimal(5,2) @title: 'BR MM비율';
    rohc                        : Decimal(5,2) @title: 'RoHC';

    ver                         : String(10) @title: '인터페이스 버전';
    is_current                  : Boolean default true @title: '현재여부';
    load_date                   : Date @title: '적재일';
}

/**
 * 조직 PL 추정 월 누계 팩트
 */
entity Fact_Org_PL_Forecast_Ytd {
    org                         : Association to Dim_Org @title: '조직';
    date                        : Association to Dim_Date @title: '날짜';
    
    // ========== PL 지표 ==========
    // 매출
    secured_sales_amt           : Decimal(15,2) @title: '확보매출';
    unsecured_sales_amt         : Decimal(15,2) @title: '미확보매출';
    
    // 마진
    secured_margin_amt          : Decimal(15,2) @title: '확보마진';
    unsecured_margin_amt        : Decimal(15,2) @title: '미확보마진';

    // 마진율
    secured_margin_ratio        : Decimal(10,2) @title: '확보마진율';
    unsecured_margin_ratio      : Decimal(10,2) @title: '미확보마진율';
    
    // 사업 SG&A (확보만)
    biz_sga_amt                 : Decimal(15,2) @title: '사업SGA';
    
    // 공헌이익 (확보만)
    contribution_margin_amt     : Decimal(15,2) @title: '공헌이익';
    
    // 전사 SG&A (확보만)
    hq_sga_amt                  : Decimal(15,2) @title: '전사SGA';
    
    // 영업이익 (확보만)
    operating_income_amt        : Decimal(15,2) @title: '영업이익';
    operating_margin_ratio      : Decimal(10,2) @title: '영업이익률';
    
    // ========== OI 지표 ==========
    
    // DT 매출
    secured_dt_sales_amt        : Decimal(15,2) @title: '확보DT매출';
    unsecured_dt_sales_amt      : Decimal(15,2) @title: '미확보DT매출';
    
    // BAU 매출
    secured_bau_sales_amt       : Decimal(15,2) @title: '확보BAU매출';
    unsecured_bau_sales_amt     : Decimal(15,2) @title: '미확보BAU매출';
    
    // Non-MM
    secured_non_mm_sales_amt    : Decimal(15,2) @title: '확보Non-MM매출';
    unsecured_non_mm_sales_amt  : Decimal(15,2) @title: '미확보Non-MM매출';
    
    // BR
    secured_br_mm_ratio         : Decimal(5,2) @title: '확보BR';
    unsecured_br_mm_ratio       : Decimal(5,2) @title: '미확보BR';
    
    // RoHC
    secured_rohc                : Decimal(5,2) @title: '확보RoHC';
    unsecured_rohc              : Decimal(5,2) @title: '미확보RoHC';

    ver                         : String(10) @title: '인터페이스 버전';
    is_current                  : Boolean default true @title: '현재여부';    
    load_date                   : Date @title: '적재일';
}

/**
 * 수주매출 목표 연간 팩트
 */
entity Fact_Target_Revenue_Annual {
    date                 : Association to Dim_Date @title: '날짜';
    account              : Association to Dim_Account @title: '계정';
    dt_task              : Association to Dim_Dt_Task @title: 'DT과제';
    org                  : Association to Dim_Org @title: '조직';
    subsidiary_yn        : Boolean @title: '자회사여부';
    sales_target         : Decimal(15,2) @title: '매출목표';
    margin_target        : Decimal(15,2) @title: '마진목표';
    margin_rate_target   : Decimal(5,2) @title: '마진율목표';
    load_date            : Date @title: '적재일';
}

/**
 * 조직 비용 목표 연간 팩트
 */
entity Fact_Target_Org_Cost_Annual {
    org                      : Association to Dim_Org @title: '조직';
    date                     : Association to Dim_Date @title: '날짜';
    total_labor_target       : Decimal(15,2) @title: '총인건비목표';
    billable_labor_target    : Decimal(15,2) @title: '빌링인건비목표';
    sga_target               : Decimal(15,2) @title: 'SGA목표';
    labor_target             : Decimal(15,2) @title: '인건비목표';
    expense_target           : Decimal(15,2) @title: '경비목표';
    investment_target        : Decimal(15,2) @title: '투자비목표';
    load_date                : Date @title: '적재일';
}

/**
 * 조직 PL 목표 연간 팩트
 */
entity Fact_Target_Org_PL_Annual {
    org                          : Association to Dim_Org @title: '조직';
    date                         : Association to Dim_Date @title: '날짜';
    sales_target                 : Decimal(15,2) @title: '매출목표';
    margin_target                : Decimal(15,2) @title: '마진목표';
    margin_rate_target           : Decimal(5,2) @title: '마진율목표';
    biz_sga_target               : Decimal(15,2) @title: '사업SGA목표';
    contribution_margin_target   : Decimal(15,2) @title: '공헌이익목표';
    hq_sga_target                : Decimal(15,2) @title: '전사SGA목표';
    operating_income_target      : Decimal(15,2) @title: '영업이익목표';
    operating_margin_rate_target : Decimal(5,2) @title: '영업이익률목표';
    dt_sales_target              : Decimal(15,2) @title: 'DT매출목표';
    bau_sales_target             : Decimal(15,2) @title: 'BAU매출목표';
    offshoring_target            : Decimal(15,2) @title: 'Offshoring목표';
    offshoring_mm_rate_target    : Decimal(5,2) @title: 'Offshoring맨머스비율목표';
    non_mm_sales_target          : Decimal(15,2) @title: 'Non맨머스매출목표';
    br_mm_rate_target            : Decimal(5,2) @title: 'BR맨머스비율목표';
    rohc_target                  : Decimal(5,2) @title: 'RoHC목표';
    load_date                    : Date @title: '적재일';
}