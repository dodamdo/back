using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';
using common.org_conversion_view as common_org_conversion_view from '../common/view/org_conversion_view';
using common.org_full_level_view as common_org_full_level_view from '../common/view/org_full_level_view';

namespace rsp;

/**
 * ERP 조직 연도 별 총_인건비 I/F 테이블
 */
entity org_total_labor : managed {
     key ver                : String(20)          @title: '인터페이스 버전';
         ver_detail         : Association to one common_version
                                   on ver_detail.ver = $self.ver;
     key year               : String(4) not null  @title: '회계연도';
     key month              : String(2) not null  @title: '마감월';
     key ccorg_cd           : String(10) not null @title: 'ERP Cost Center';
         org_detail         : Association to one common_org_full_level_view
                                   on org_detail.org_ccorg_cd = $self.ccorg_cd;
         convert_org_detail : Association to many common_org_conversion_view
                                   on                 convert_org_detail.origin_ccorg_cd = $self.ccorg_cd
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
         total_m1_amt       : Decimal(18, 2)      @title: '1월 총 인건비';
         total_m2_amt       : Decimal(18, 2)      @title: '2월 총 인건비';
         total_m3_amt       : Decimal(18, 2)      @title: '3월 총 인건비';
         total_m4_amt       : Decimal(18, 2)      @title: '4월 총 인건비';
         total_m5_amt       : Decimal(18, 2)      @title: '5월 총 인건비';
         total_m6_amt       : Decimal(18, 2)      @title: '6월 총 인건비';
         total_m7_amt       : Decimal(18, 2)      @title: '7월 총 인건비';
         total_m8_amt       : Decimal(18, 2)      @title: '8월 총 인건비';
         total_m9_amt       : Decimal(18, 2)      @title: '9월 총 인건비';
         total_m10_amt      : Decimal(18, 2)      @title: '10월 총 인건비';
         total_m11_amt      : Decimal(18, 2)      @title: '11월 총 인건비';
         total_m12_amt      : Decimal(18, 2)      @title: '12월 총 인건비';
         rohc_labor_m1_amt  : Decimal(18, 2)      @title: '1월 RoHC 인건비';
         rohc_labor_m2_amt  : Decimal(18, 2)      @title: '2월 RoHC 인건비';
         rohc_labor_m3_amt  : Decimal(18, 2)      @title: '3월 RoHC 인건비';
         rohc_labor_m4_amt  : Decimal(18, 2)      @title: '4월 RoHC 인건비';
         rohc_labor_m5_amt  : Decimal(18, 2)      @title: '5월 RoHC 인건비';
         rohc_labor_m6_amt  : Decimal(18, 2)      @title: '6월 RoHC 인건비';
         rohc_labor_m7_amt  : Decimal(18, 2)      @title: '7월 RoHC 인건비';
         rohc_labor_m8_amt  : Decimal(18, 2)      @title: '8월 RoHC 인건비';
         rohc_labor_m9_amt  : Decimal(18, 2)      @title: '9월 RoHC 인건비';
         rohc_labor_m10_amt : Decimal(18, 2)      @title: '10월 RoHC 인건비';
         rohc_labor_m11_amt : Decimal(18, 2)      @title: '11월 RoHC 인건비';
         rohc_labor_m12_amt : Decimal(18, 2)      @title: '12월 RoHC 인건비';
         total_m1_emp       : Integer             @title: '1월 총 인원';
         total_m2_emp       : Integer             @title: '2월 총 인원';
         total_m3_emp       : Integer             @title: '3월 총 인원';
         total_m4_emp       : Integer             @title: '4월 총 인원';
         total_m5_emp       : Integer             @title: '5월 총 인원';
         total_m6_emp       : Integer             @title: '6월 총 인원';
         total_m7_emp       : Integer             @title: '7월 총 인원';
         total_m8_emp       : Integer             @title: '8월 총 인원';
         total_m9_emp       : Integer             @title: '9월 총 인원';
         total_m10_emp      : Integer             @title: '10월 총 인원';
         total_m11_emp      : Integer             @title: '11월 총 인원';
         total_m12_emp      : Integer             @title: '12월 총 인원';
         avg_m1_amt         : Decimal(18, 2)      @title: '1월 평균단가';
         avg_m2_amt         : Decimal(18, 2)      @title: '2월 평균단가';
         avg_m3_amt         : Decimal(18, 2)      @title: '3월 평균단가';
         avg_m4_amt         : Decimal(18, 2)      @title: '4월 평균단가';
         avg_m5_amt         : Decimal(18, 2)      @title: '5월 평균단가';
         avg_m6_amt         : Decimal(18, 2)      @title: '6월 평균단가';
         avg_m7_amt         : Decimal(18, 2)      @title: '7월 평균단가';
         avg_m8_amt         : Decimal(18, 2)      @title: '8월 평균단가';
         avg_m9_amt         : Decimal(18, 2)      @title: '9월 평균단가';
         avg_m10_amt        : Decimal(18, 2)      @title: '10월 평균단가';
         avg_m11_amt        : Decimal(18, 2)      @title: '11월 평균단가';
         avg_m12_amt        : Decimal(18, 2)      @title: '12월 평균단가';
}

extend org_total_labor with {
     est_avg_year_amt   : Decimal(18, 2) = case
                                                when to_integer(month)                                                                   < 1
                                                     then avg_m1_amt
                                                else 0
                                           end + case
                                                      when to_integer(month)                                                             < 2
                                                           then avg_m2_amt
                                                      else 0
                                                 end + case
                                                            when to_integer(month)                                                       < 3
                                                                 then avg_m3_amt
                                                            else 0
                                                       end + case
                                                                  when to_integer(month)                                                 < 4
                                                                       then avg_m4_amt
                                                                  else 0
                                                             end + case
                                                                        when to_integer(month)                                           < 5
                                                                             then avg_m5_amt
                                                                        else 0
                                                                   end + case
                                                                              when to_integer(month)                                     < 6
                                                                                   then avg_m6_amt
                                                                              else 0
                                                                         end + case
                                                                                    when to_integer(month)                               < 7
                                                                                         then avg_m7_amt
                                                                                    else 0
                                                                               end + case
                                                                                          when to_integer(month)                         < 8
                                                                                               then avg_m8_amt
                                                                                          else 0
                                                                                     end + case
                                                                                                when to_integer(month)                   < 9
                                                                                                     then avg_m9_amt
                                                                                                else 0
                                                                                           end + case
                                                                                                      when to_integer(month)             < 10
                                                                                                           then avg_m10_amt
                                                                                                      else 0
                                                                                                 end + case
                                                                                                            when to_integer(month)       < 11
                                                                                                                 then avg_m11_amt
                                                                                                            else 0
                                                                                                       end + case
                                                                                                                  when to_integer(month) < 12
                                                                                                                       then avg_m12_amt
                                                                                                                  else 0
                                                                                                             end stored;
     est_total_year_emp : Decimal(18, 2) = case
                                                when to_integer(month)                                                                   < 1
                                                     then total_m1_emp
                                                else 0
                                           end + case
                                                      when to_integer(month)                                                             < 2
                                                           then total_m2_emp
                                                      else 0
                                                 end + case
                                                            when to_integer(month)                                                       < 3
                                                                 then total_m3_emp
                                                            else 0
                                                       end + case
                                                                  when to_integer(month)                                                 < 4
                                                                       then total_m4_emp
                                                                  else 0
                                                             end + case
                                                                        when to_integer(month)                                           < 5
                                                                             then total_m5_emp
                                                                        else 0
                                                                   end + case
                                                                              when to_integer(month)                                     < 6
                                                                                   then total_m6_emp
                                                                              else 0
                                                                         end + case
                                                                                    when to_integer(month)                               < 7
                                                                                         then total_m7_emp
                                                                                    else 0
                                                                               end + case
                                                                                          when to_integer(month)                         < 8
                                                                                               then total_m8_emp
                                                                                          else 0
                                                                                     end + case
                                                                                                when to_integer(month)                   < 9
                                                                                                     then total_m9_emp
                                                                                                else 0
                                                                                           end + case
                                                                                                      when to_integer(month)             < 10
                                                                                                           then total_m10_emp
                                                                                                      else 0
                                                                                                 end + case
                                                                                                            when to_integer(month)       < 11
                                                                                                                 then total_m11_emp
                                                                                                            else 0
                                                                                                       end + case
                                                                                                                  when to_integer(month) < 12
                                                                                                                       then total_m12_emp
                                                                                                                  else 0
                                                                                                             end stored;
     est_total_year_amt : Decimal(18, 2) = case
                                                when to_integer(month)                                                                   < 1
                                                     then total_m1_amt
                                                else 0
                                           end + case
                                                      when to_integer(month)                                                             < 2
                                                           then total_m2_amt
                                                      else 0
                                                 end + case
                                                            when to_integer(month)                                                       < 3
                                                                 then total_m3_amt
                                                            else 0
                                                       end + case
                                                                  when to_integer(month)                                                 < 4
                                                                       then total_m4_amt
                                                                  else 0
                                                             end + case
                                                                        when to_integer(month)                                           < 5
                                                                             then total_m5_amt
                                                                        else 0
                                                                   end + case
                                                                              when to_integer(month)                                     < 6
                                                                                   then total_m6_amt
                                                                              else 0
                                                                         end + case
                                                                                    when to_integer(month)                               < 7
                                                                                         then total_m7_amt
                                                                                    else 0
                                                                               end + case
                                                                                          when to_integer(month)                         < 8
                                                                                               then total_m8_amt
                                                                                          else 0
                                                                                     end + case
                                                                                                when to_integer(month)                   < 9
                                                                                                     then total_m9_amt
                                                                                                else 0
                                                                                           end + case
                                                                                                      when to_integer(month)             < 10
                                                                                                           then total_m10_amt
                                                                                                      else 0
                                                                                                 end + case
                                                                                                            when to_integer(month)       < 11
                                                                                                                 then total_m11_amt
                                                                                                            else 0
                                                                                                       end + case
                                                                                                                  when to_integer(month) < 12
                                                                                                                       then total_m12_amt
                                                                                                                  else 0
                                                                                                             end stored;
     total_year_emp     : Decimal(18, 2) = total_m1_emp + total_m2_emp + total_m3_emp + total_m4_emp + total_m5_emp + total_m6_emp + total_m7_emp + total_m8_emp + total_m9_emp + total_m10_emp + total_m11_emp + total_m12_emp stored;
     total_year_amt     : Decimal(18, 2) = total_m1_amt + total_m2_amt + total_m3_amt + total_m4_amt + total_m5_amt + total_m6_amt + total_m7_amt + total_m8_amt + total_m9_amt + total_m10_amt + total_m11_amt + total_m12_amt stored;
     avg_year_amt       : Decimal(18, 2) = avg_m1_amt + avg_m2_amt + avg_m3_amt + avg_m4_amt + avg_m5_amt + avg_m6_amt + avg_m7_amt + avg_m8_amt + avg_m9_amt + avg_m10_amt + avg_m11_amt + avg_m12_amt stored;
}
