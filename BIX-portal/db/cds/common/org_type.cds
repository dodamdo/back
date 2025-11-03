using {managed} from '@sap/cds/common';

namespace common;

/**
 * 조직 속성 관리 테이블
 *
 * MASTER TABLE
 * [BIX 테이블]
 *
 * - 전사SG&A 구분
 * - Delivery 구분
 * - ACCOUNT / DELIVERY / HYBRID / STAFF 조직 속성관리 테이블
 */
entity org_type : managed {
    key ccorg_cd           : String(10) not null   @title: 'ERP Cost Center';
        parent_ccorg_cd    : String(10)            @title: 'ERP Cost Center';
        replace_ccorg_cd   : String(10)            @title: '대체 ERP Cost Center';
        close_yn           : Boolean;
        org_desc           : String(50);
        org_tp             : String(20)            @title: '조직 유형'  @description: 'ACCOUNT / DELIVERY / HYBRID / STAFF 중 하나';
        is_delivery        : Boolean               @title: 'Delivery 구분자';
        is_total_cc        : Boolean               @title: 'SG&A 전사 조직여부';
        org_year           : String(4)             @title: '조직 관리연도';
        //kpi
        kpi_use_yn         : Boolean default false @title: 'KPI 적용조직 여부';
        kpi_sale_yn        : Boolean default true  @title: 'KPI 매출';
        kpi_margin_yn      : Boolean default true  @title: 'KPI 마진';
        kpi_margin_rate_yn : Boolean default true  @title: 'KPI 마진율';
        kpi_sga_yn         : Boolean default true  @title: 'KPI SG&A';
        kpi_contribute_yn  : Boolean default true  @title: 'KPI 공헌이익';
        kpi_ent_sga_yn     : Boolean default false @title: 'KPI 전사SG&A';
        kpi_profit_yn      : Boolean default false @title: 'KPI 영업이익';
        kpi_profit_rate_yn : Boolean default false @title: 'KPI 영업이익율';
        kpi_dt_sale_yn     : Boolean default false @title: 'KPI DT매출';
        kpi_offshoring_yn  : Boolean default false @title: 'KPI Offshoring';
        kpi_non_mm_yn      : Boolean default false @title: 'KPI NON-MM';
        kpi_br_yn          : Boolean default false @title: 'KPI BR';
        kpi_rohc_yn        : Boolean default false @title: 'KPI RoHC';
        kpi_total_labor_yn : Boolean default false @title: 'KPI 총액인건비';
}
