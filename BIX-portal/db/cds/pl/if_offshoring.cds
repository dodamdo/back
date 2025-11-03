using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';
using common.org_full_level_view as common_org_full_level_view from '../common/view/org_full_level_view';

namespace pl;

/**
 * OI - Offshoring 실적 업로드 I/F 테이블
 */

entity if_offshoring : managed {
        flag            : String(10)               @title: '인터페이스 상태(null/S/E)';
    key year            : String(6)                @title: '회계연도';
    key month           : String(6)                @title: '추정월';
        ver_detail      : Association to one common_version
                            on  ver_detail.year  = $self.year
                            and ver_detail.month = $self.month;
    key rodr_ccorg_cd   : String(8)                @title: '수주조직 코드';
        rodr_org_detail : Association to one common_org_full_level_view
                              on rodr_org_detail.org_ccorg_cd = $self.rodr_ccorg_cd;
    key sale_ccorg_cd   : String(8)                @title: '매출 조직(본부) 코드(cc_code)';
        sale_org_detail : Association to one common_org_full_level_view
                              on sale_org_detail.org_ccorg_cd = $self.sale_ccorg_cd;
    // key ccorg_cd        : String(8)                @title: '조직 코드(cc_code)';
    //     org_detail      : Association to one common_org_full_level_view
    //                         on org_detail.org_ccorg_cd = $self.ccorg_cd;
    // key seq             : Integer default 0        @title: 'SGA 키필드 중복데이터 저장용 구분자';
    key division        : Integer default 1        @title: '확보/미확보 구분. 확보: 1, 미확보: 2';
        tier            : String(50) default ''    @title: 'Tier 구분';
        account         : String(50) default ''    @title: 'Account 구분';
        mm_m1_amt       : Decimal(5, 1) default 0  @title: '1월 MM';
        mm_m2_amt       : Decimal(5, 1) default 0  @title: '2월 MM';
        mm_m3_amt       : Decimal(5, 1) default 0  @title: '3월 MM';
        mm_m4_amt       : Decimal(5, 1) default 0  @title: '4월 MM';
        mm_m5_amt       : Decimal(5, 1) default 0  @title: '5월 MM';
        mm_m6_amt       : Decimal(5, 1) default 0  @title: '6월 MM';
        mm_m7_amt       : Decimal(5, 1) default 0  @title: '7월 MM';
        mm_m8_amt       : Decimal(5, 1) default 0  @title: '8월 MM';
        mm_m9_amt       : Decimal(5, 1) default 0  @title: '9월 MM';
        mm_m10_amt      : Decimal(5, 1) default 0  @title: '10월 MM';
        mm_m11_amt      : Decimal(5, 1) default 0  @title: '11월 MM';
        mm_m12_amt      : Decimal(5, 1) default 0  @title: '12월 MM';
        oi_m1_amt       : Decimal(18, 2) default 0 @title: 'OI효과 1월 금액';
        oi_m2_amt       : Decimal(18, 2) default 0 @title: 'OI효과 2월 금액';
        oi_m3_amt       : Decimal(18, 2) default 0 @title: 'OI효과 3월 금액';
        oi_m4_amt       : Decimal(18, 2) default 0 @title: 'OI효과 4월 금액';
        oi_m5_amt       : Decimal(18, 2) default 0 @title: 'OI효과 5월 금액';
        oi_m6_amt       : Decimal(18, 2) default 0 @title: 'OI효과 6월 금액';
        oi_m7_amt       : Decimal(18, 2) default 0 @title: 'OI효과 7월 금액';
        oi_m8_amt       : Decimal(18, 2) default 0 @title: 'OI효과 8월 금액';
        oi_m9_amt       : Decimal(18, 2) default 0 @title: 'OI효과 9월 금액';
        oi_m10_amt      : Decimal(18, 2) default 0 @title: 'OI효과 10월 금액';
        oi_m11_amt      : Decimal(18, 2) default 0 @title: 'OI효과 11월 금액';
        oi_m12_amt      : Decimal(18, 2) default 0 @title: 'OI효과 12월 금액';
}

extend if_offshoring with {
    mm_year_amt : Decimal(5, 1)  = mm_m1_amt + mm_m2_amt + mm_m3_amt + mm_m4_amt + mm_m5_amt + mm_m6_amt + mm_m7_amt + mm_m8_amt + mm_m9_amt + mm_m10_amt + mm_m11_amt + mm_m12_amt;
    oi_year_amt : Decimal(18, 2) = oi_m1_amt + oi_m2_amt + oi_m3_amt + oi_m4_amt + oi_m5_amt + oi_m6_amt + oi_m7_amt + oi_m8_amt + oi_m9_amt + oi_m10_amt + oi_m11_amt + oi_m12_amt;
}
