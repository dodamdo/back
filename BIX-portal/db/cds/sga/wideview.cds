using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';

namespace sga;

entity wideview : managed {
    key ver           : String(20)          @title: '인터페이스 버전';
        ver_detail    : Association to one common_version
                            on ver_detail.ver = $self.ver;
    key year          : String(4) not null  @title: '회계연도';
    key month         : String(2) not null  @title: '마감월';
    key ccorg_cd      : String(10) not null @title: 'ERP Cost Center';
        labor_m1_amt  : Decimal(18, 2);
        labor_m2_amt  : Decimal(18, 2);
        labor_m3_amt  : Decimal(18, 2);
        labor_m4_amt  : Decimal(18, 2);
        labor_m5_amt  : Decimal(18, 2);
        labor_m6_amt  : Decimal(18, 2);
        labor_m7_amt  : Decimal(18, 2);
        labor_m8_amt  : Decimal(18, 2);
        labor_m9_amt  : Decimal(18, 2);
        labor_m10_amt : Decimal(18, 2);
        labor_m11_amt : Decimal(18, 2);
        labor_m12_amt : Decimal(18, 2);
        iv_m1_amt     : Decimal(18, 2);
        iv_m2_amt     : Decimal(18, 2);
        iv_m3_amt     : Decimal(18, 2);
        iv_m4_amt     : Decimal(18, 2);
        iv_m5_amt     : Decimal(18, 2);
        iv_m6_amt     : Decimal(18, 2);
        iv_m7_amt     : Decimal(18, 2);
        iv_m8_amt     : Decimal(18, 2);
        iv_m9_amt     : Decimal(18, 2);
        iv_m10_amt    : Decimal(18, 2);
        iv_m11_amt    : Decimal(18, 2);
        iv_m12_amt    : Decimal(18, 2);
        exp_m1_amt    : Decimal(18, 2);
        exp_m2_amt    : Decimal(18, 2);
        exp_m3_amt    : Decimal(18, 2);
        exp_m4_amt    : Decimal(18, 2);
        exp_m5_amt    : Decimal(18, 2);
        exp_m6_amt    : Decimal(18, 2);
        exp_m7_amt    : Decimal(18, 2);
        exp_m8_amt    : Decimal(18, 2);
        exp_m9_amt    : Decimal(18, 2);
        exp_m10_amt   : Decimal(18, 2);
        exp_m11_amt   : Decimal(18, 2);
        exp_m12_amt   : Decimal(18, 2);
        shared_exp_yn : Boolean;
        is_delivery   : Boolean;
        is_total_cc   : Boolean;
        org_tp        : String(20);
        org_level     : String(10);
        org_id        : String(20);
        org_ccorg_cd  : String(8);
        org_order     : String(100);
        org_parent    : String(20);
        org_name      : String(50);
        lv1_id        : String(20);
        lv1_name      : String(50);
        lv1_ccorg_cd  : String(8);
        lv2_id        : String(20);
        lv2_name      : String(50);
        lv2_ccorg_cd  : String(8);
        lv3_id        : String(20);
        lv3_name      : String(50);
        lv3_ccorg_cd  : String(8);
        div_id        : String(20);
        div_name      : String(50);
        div_ccorg_cd  : String(8);
        hdqt_id       : String(20);
        hdqt_name     : String(50);
        hdqt_ccorg_cd : String(8);
        team_id       : String(20);
        team_name     : String(50);
        team_ccorg_cd : String(8);
}

extend wideview with {
    labor_year_amt : Decimal(18, 2) = labor_m1_amt + labor_m2_amt + labor_m3_amt + labor_m4_amt + labor_m5_amt + labor_m6_amt + labor_m7_amt + labor_m8_amt + labor_m9_amt + labor_m10_amt + labor_m11_amt + labor_m12_amt;
    iv_year_amt    : Decimal(18, 2) = iv_m1_amt + iv_m2_amt + iv_m3_amt + iv_m4_amt + iv_m5_amt + iv_m6_amt + iv_m7_amt + iv_m8_amt + iv_m9_amt + iv_m10_amt + iv_m11_amt + iv_m12_amt;
    exp_year_amt   : Decimal(18, 2) = exp_m1_amt + exp_m2_amt + exp_m3_amt + exp_m4_amt + exp_m5_amt + exp_m6_amt + exp_m7_amt + exp_m8_amt + exp_m9_amt + exp_m10_amt + exp_m11_amt + exp_m12_amt;
}
