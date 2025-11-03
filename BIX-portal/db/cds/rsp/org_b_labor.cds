using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';
using common.org_conversion_view as common_org_conversion_view from '../common/view/org_conversion_view';

namespace rsp;

/**
 * 조직 간 월 별 빌링 인건비 - 실적구간
 */
entity org_b_labor : managed {
    key ver                : String(20)          @title: '인터페이스 버전';
        ver_detail         : Association to one common_version
                                 on ver_detail.ver = $self.ver;
    key year               : String(4) not null  @title: '회계연도';
    key month              : String(2) not null  @title: '실적월';
    key ccorg_cd           : String(10) not null @title: 'ERP Cost Center';
        convert_org_detail : Association to many common_org_conversion_view
                                 on              convert_org_detail.origin_ccorg_cd = $self.ccorg_cd
                                 and (
                                     (
                                                 convert_org_detail.convert_tp      = 'labor'
                                                                                             //     and convert_org_detail.commitment_item = $self.commitment_item
                                                                                      )
                                         or (
                                                 convert_org_detail.convert_tp      = 'all'
                                             and convert_org_detail.exp_ratio       > 0
                                         )
                                     );
        bill_m1_amt        : Decimal(18, 2)      @title: '1월 인건비';
        bill_m2_amt        : Decimal(18, 2)      @title: '2월 인건비';
        bill_m3_amt        : Decimal(18, 2)      @title: '3월 인건비';
        bill_m4_amt        : Decimal(18, 2)      @title: '4월 인건비';
        bill_m5_amt        : Decimal(18, 2)      @title: '5월 인건비';
        bill_m6_amt        : Decimal(18, 2)      @title: '6월 인건비';
        bill_m7_amt        : Decimal(18, 2)      @title: '7월 인건비';
        bill_m8_amt        : Decimal(18, 2)      @title: '8월 인건비';
        bill_m9_amt        : Decimal(18, 2)      @title: '9월 인건비';
        bill_m10_amt       : Decimal(18, 2)      @title: '10월 인건비';
        bill_m11_amt       : Decimal(18, 2)      @title: '11월 인건비';
        bill_m12_amt       : Decimal(18, 2)      @title: '12월 인건비';
        indirect_cost_m1   : Decimal(18, 2)      @title: '1월 사내 간접비';
        indirect_cost_m2   : Decimal(18, 2)      @title: '2월 사내 간접비';
        indirect_cost_m3   : Decimal(18, 2)      @title: '3월 사내 간접비';
        indirect_cost_m4   : Decimal(18, 2)      @title: '4월 사내 간접비';
        indirect_cost_m5   : Decimal(18, 2)      @title: '5월 사내 간접비';
        indirect_cost_m6   : Decimal(18, 2)      @title: '6월 사내 간접비';
        indirect_cost_m7   : Decimal(18, 2)      @title: '7월 사내 간접비';
        indirect_cost_m8   : Decimal(18, 2)      @title: '8월 사내 간접비';
        indirect_cost_m9   : Decimal(18, 2)      @title: '9월 사내 간접비';
        indirect_cost_m10  : Decimal(18, 2)      @title: '10월 사내 간접비';
        indirect_cost_m11  : Decimal(18, 2)      @title: '11월 사내 간접비';
        indirect_cost_m12  : Decimal(18, 2)      @title: '12월 사내 간접비';
}

extend org_b_labor with {
    bill_year_amt      : Decimal(18, 2) = bill_m1_amt + bill_m2_amt + bill_m3_amt + bill_m4_amt + bill_m5_amt + bill_m6_amt + bill_m7_amt + bill_m8_amt + bill_m9_amt + bill_m10_amt + bill_m11_amt + bill_m12_amt stored;
    indirect_cost_year : Decimal(18, 2) = indirect_cost_m1 + indirect_cost_m2 + indirect_cost_m3 + indirect_cost_m4 + indirect_cost_m5 + indirect_cost_m6 + indirect_cost_m7 + indirect_cost_m8 + indirect_cost_m9 + indirect_cost_m10 + indirect_cost_m11 + indirect_cost_m12 stored;
}
