using {managed} from '@sap/cds/common';
// using common.project_snapshot as project_cust_view from '../common/project_snapshot';
using common.project_cust_view as project_cust_view from '../common/view/project_cust_view';
// using common.project_view as project_view from '../common/view/project_view';
using common.version as common_version from '../common/version';
using pl.if_os as pl_if_os from '../pl/if_os';
using pl.tc_wg_view as pl_tc_wg_view from '../pl/view/tc_wg_view';

namespace pl;

/**
 * 매출 장판지 공통 테이블
 */
entity wideview : managed {
     key ver              : String(20)          @title: '인터페이스 버전';
         ver_detail       : Association to one common_version
                                 on ver_detail.ver = $self.ver;
     key year             : String(4) not null  @title: '회계연도';
     key month            : String(2) not null  @title: '마감월';
     key prj_no           : String(30) not null @title: '프로젝트 번호';
         prj_detail       : Association to one project_cust_view
                                 on                                prj_detail.prj_no    =      $self.prj_no
                                 and (
                                      (
                                                                   $self.src_type       =      'P'
                                           and                     prj_detail.if_source =      'PLATFORM'
                                           and                     prj_detail.ver       =      $self.ver
                                           and                     prj_detail.seq       =      $self.seq
                                      )
                                      or (
                                                                   $self.src_type       =      'WO'
                                           and                     prj_detail.seq       =      0
                                           and                     prj_detail.prj_year  =      $self.year
                                           and                     prj_detail.prj_month =      $self.month
                                           and                     prj_detail.if_source <>     'PLATFORM'
                                           and                     prj_detail.tag       in     (
                                                'C', 'Y', 'P'
                                           )
                                      )
                                      or (
                                                                   $self.src_type       not in (
                                                'P', 'WO'
                                           )
                                           and                     prj_detail.seq       =      0
                                           and                     prj_detail.if_source <>     'PLATFORM'
                                           and (
                                                (
                                                                   prj_detail.ver       =      $self.ver
                                                     and           prj_detail.tag       =      'P'
                                                )
                                                or (
                                                     (
                                                                   prj_detail.ver       =      $self.ver
                                                          or (
                                                                   prj_detail.ver       <>     $self.ver
                                                               and prj_detail.prj_year  <>     substr(
                                                                    $self.ver, 2, 4
                                                               )
                                                          )
                                                     )
                                                     and           prj_detail.tag       =      'C'
                                                )
                                           )
                                      )
                                 );
         os_prj_detail    : Association to one pl_if_os
                                 on  os_prj_detail.prj_no =  $self.prj_no
                                 and os_prj_detail.year   =  $self.year
                                 and os_prj_detail.month  =  $self.month
                                 and $self.src_type       in (
                                      'WA'
                                 );
         tc_prj_detail    : Association to one pl_tc_wg_view
                                 on  tc_prj_detail.prj_no = $self.prj_no
                                 and tc_prj_detail.year   = $self.year
                                 and tc_prj_detail.month  = $self.month
                                 and $self.src_type       = 'WO';
     key seq              : Integer             @title: 'Platform 구분 pk';
     key src_type         : String(5) not null  @title: 'Data 속성(E(매출), WO(WG ORG(본부별)), WA(WG ACCOUNT(고객사별)), P(Platform), S(자회사), D(SFDC(Deal)))';
         rodr_m1_amt      : Decimal(18, 2)      @title: '수주 1월 금액';
         rodr_m2_amt      : Decimal(18, 2)      @title: '수주 2월 금액';
         rodr_m3_amt      : Decimal(18, 2)      @title: '수주 3월 금액';
         rodr_m4_amt      : Decimal(18, 2)      @title: '수주 4월 금액';
         rodr_m5_amt      : Decimal(18, 2)      @title: '수주 5월 금액';
         rodr_m6_amt      : Decimal(18, 2)      @title: '수주 6월 금액';
         rodr_m7_amt      : Decimal(18, 2)      @title: '수주 7월 금액';
         rodr_m8_amt      : Decimal(18, 2)      @title: '수주 8월 금액';
         rodr_m9_amt      : Decimal(18, 2)      @title: '수주 9월 금액';
         rodr_m10_amt     : Decimal(18, 2)      @title: '수주 10월 금액';
         rodr_m11_amt     : Decimal(18, 2)      @title: '수주 11월 금액';
         rodr_m12_amt     : Decimal(18, 2)      @title: '수주 12월 금액';
         sale_m1_amt      : Decimal(18, 2)      @title: '매출 1월 금액';
         sale_m2_amt      : Decimal(18, 2)      @title: '매출 2월 금액';
         sale_m3_amt      : Decimal(18, 2)      @title: '매출 3월 금액';
         sale_m4_amt      : Decimal(18, 2)      @title: '매출 4월 금액';
         sale_m5_amt      : Decimal(18, 2)      @title: '매출 5월 금액';
         sale_m6_amt      : Decimal(18, 2)      @title: '매출 6월 금액';
         sale_m7_amt      : Decimal(18, 2)      @title: '매출 7월 금액';
         sale_m8_amt      : Decimal(18, 2)      @title: '매출 8월 금액';
         sale_m9_amt      : Decimal(18, 2)      @title: '매출 9월 금액';
         sale_m10_amt     : Decimal(18, 2)      @title: '매출 10월 금액';
         sale_m11_amt     : Decimal(18, 2)      @title: '매출 11월 금액';
         sale_m12_amt     : Decimal(18, 2)      @title: '매출 12월 금액';
         prj_prfm_m1_amt  : Decimal(18, 2)      @title: '수행 1월 금액';
         prj_prfm_m2_amt  : Decimal(18, 2)      @title: '수행 2월 금액';
         prj_prfm_m3_amt  : Decimal(18, 2)      @title: '수행 3월 금액';
         prj_prfm_m4_amt  : Decimal(18, 2)      @title: '수행 4월 금액';
         prj_prfm_m5_amt  : Decimal(18, 2)      @title: '수행 5월 금액';
         prj_prfm_m6_amt  : Decimal(18, 2)      @title: '수행 6월 금액';
         prj_prfm_m7_amt  : Decimal(18, 2)      @title: '수행 7월 금액';
         prj_prfm_m8_amt  : Decimal(18, 2)      @title: '수행 8월 금액';
         prj_prfm_m9_amt  : Decimal(18, 2)      @title: '수행 9월 금액';
         prj_prfm_m10_amt : Decimal(18, 2)      @title: '수행 10월 금액';
         prj_prfm_m11_amt : Decimal(18, 2)      @title: '수행 11월 금액';
         prj_prfm_m12_amt : Decimal(18, 2)      @title: '수행 12월 금액';
         margin_m1_amt    : Decimal(18, 2)      @title: '마진 1월 금액';
         margin_m2_amt    : Decimal(18, 2)      @title: '마진 2월 금액';
         margin_m3_amt    : Decimal(18, 2)      @title: '마진 3월 금액';
         margin_m4_amt    : Decimal(18, 2)      @title: '마진 4월 금액';
         margin_m5_amt    : Decimal(18, 2)      @title: '마진 5월 금액';
         margin_m6_amt    : Decimal(18, 2)      @title: '마진 6월 금액';
         margin_m7_amt    : Decimal(18, 2)      @title: '마진 7월 금액';
         margin_m8_amt    : Decimal(18, 2)      @title: '마진 8월 금액';
         margin_m9_amt    : Decimal(18, 2)      @title: '마진 9월 금액';
         margin_m10_amt   : Decimal(18, 2)      @title: '마진 10월 금액';
         margin_m11_amt   : Decimal(18, 2)      @title: '마진 11월 금액';
         margin_m12_amt   : Decimal(18, 2)      @title: '마진 12월 금액';
         if_source        : String(10)          @title: '인터페이스 출처';
}

/**
 * 데이터 저장 시점에 연간 매출, 마진 금액 계산컬럼 추가
 */
extend wideview with {
     sale_year_amt              : Decimal(18, 2) = sale_m1_amt + sale_m2_amt + sale_m3_amt + sale_m4_amt + sale_m5_amt + sale_m6_amt + sale_m7_amt + sale_m8_amt + sale_m9_amt + sale_m10_amt + sale_m11_amt + sale_m12_amt stored;
     prj_prfm_year_amt          : Decimal(18, 2) = prj_prfm_m1_amt + prj_prfm_m2_amt + prj_prfm_m3_amt + prj_prfm_m4_amt + prj_prfm_m5_amt + prj_prfm_m6_amt + prj_prfm_m7_amt + prj_prfm_m8_amt + prj_prfm_m9_amt + prj_prfm_m10_amt + prj_prfm_m11_amt + prj_prfm_m12_amt stored;
     margin_year_amt            : Decimal(18, 2) = margin_m1_amt + margin_m2_amt + margin_m3_amt + margin_m4_amt + margin_m5_amt + margin_m6_amt + margin_m7_amt + margin_m8_amt + margin_m9_amt + margin_m10_amt + margin_m11_amt + margin_m12_amt stored;
     sale_actual_year_amt       : Decimal(18, 2) = case
                                                        when to_integer(month)                                                                   >= 1
                                                             then sale_m1_amt
                                                        else 0
                                                   end + case
                                                              when to_integer(month)                                                             >= 2
                                                                   then sale_m2_amt
                                                              else 0
                                                         end + case
                                                                    when to_integer(month)                                                       >= 3
                                                                         then sale_m3_amt
                                                                    else 0
                                                               end + case
                                                                          when to_integer(month)                                                 >= 4
                                                                               then sale_m4_amt
                                                                          else 0
                                                                     end + case
                                                                                when to_integer(month)                                           >= 5
                                                                                     then sale_m5_amt
                                                                                else 0
                                                                           end + case
                                                                                      when to_integer(month)                                     >= 6
                                                                                           then sale_m6_amt
                                                                                      else 0
                                                                                 end + case
                                                                                            when to_integer(month)                               >= 7
                                                                                                 then sale_m7_amt
                                                                                            else 0
                                                                                       end + case
                                                                                                  when to_integer(month)                         >= 8
                                                                                                       then sale_m8_amt
                                                                                                  else 0
                                                                                             end + case
                                                                                                        when to_integer(month)                   >= 9
                                                                                                             then sale_m9_amt
                                                                                                        else 0
                                                                                                   end + case
                                                                                                              when to_integer(month)             >= 10
                                                                                                                   then sale_m10_amt
                                                                                                              else 0
                                                                                                         end + case
                                                                                                                    when to_integer(month)       >= 11
                                                                                                                         then sale_m11_amt
                                                                                                                    else 0
                                                                                                               end + case
                                                                                                                          when to_integer(month) >= 12
                                                                                                                               then sale_m12_amt
                                                                                                                          else 0
                                                                                                                     end stored;
     sale_forecast_year_amt     : Decimal(18, 2) = case
                                                        when to_integer(month)                                                                   < 1
                                                             then sale_m1_amt
                                                        else 0
                                                   end + case
                                                              when to_integer(month)                                                             < 2
                                                                   then sale_m2_amt
                                                              else 0
                                                         end + case
                                                                    when to_integer(month)                                                       < 3
                                                                         then sale_m3_amt
                                                                    else 0
                                                               end + case
                                                                          when to_integer(month)                                                 < 4
                                                                               then sale_m4_amt
                                                                          else 0
                                                                     end + case
                                                                                when to_integer(month)                                           < 5
                                                                                     then sale_m5_amt
                                                                                else 0
                                                                           end + case
                                                                                      when to_integer(month)                                     < 6
                                                                                           then sale_m6_amt
                                                                                      else 0
                                                                                 end + case
                                                                                            when to_integer(month)                               < 7
                                                                                                 then sale_m7_amt
                                                                                            else 0
                                                                                       end + case
                                                                                                  when to_integer(month)                         < 8
                                                                                                       then sale_m8_amt
                                                                                                  else 0
                                                                                             end + case
                                                                                                        when to_integer(month)                   < 9
                                                                                                             then sale_m9_amt
                                                                                                        else 0
                                                                                                   end + case
                                                                                                              when to_integer(month)             < 10
                                                                                                                   then sale_m10_amt
                                                                                                              else 0
                                                                                                         end + case
                                                                                                                    when to_integer(month)       < 11
                                                                                                                         then sale_m11_amt
                                                                                                                    else 0
                                                                                                               end + case
                                                                                                                          when to_integer(month) < 12
                                                                                                                               then sale_m12_amt
                                                                                                                          else 0
                                                                                                                     end stored;
     prj_prfm_actual_year_amt   : Decimal(18, 2) = case
                                                        when to_integer(month)                                                                   >= 1
                                                             then prj_prfm_m1_amt
                                                        else 0
                                                   end + case
                                                              when to_integer(month)                                                             >= 2
                                                                   then prj_prfm_m2_amt
                                                              else 0
                                                         end + case
                                                                    when to_integer(month)                                                       >= 3
                                                                         then prj_prfm_m3_amt
                                                                    else 0
                                                               end + case
                                                                          when to_integer(month)                                                 >= 4
                                                                               then prj_prfm_m4_amt
                                                                          else 0
                                                                     end + case
                                                                                when to_integer(month)                                           >= 5
                                                                                     then prj_prfm_m5_amt
                                                                                else 0
                                                                           end + case
                                                                                      when to_integer(month)                                     >= 6
                                                                                           then prj_prfm_m6_amt
                                                                                      else 0
                                                                                 end + case
                                                                                            when to_integer(month)                               >= 7
                                                                                                 then prj_prfm_m7_amt
                                                                                            else 0
                                                                                       end + case
                                                                                                  when to_integer(month)                         >= 8
                                                                                                       then prj_prfm_m8_amt
                                                                                                  else 0
                                                                                             end + case
                                                                                                        when to_integer(month)                   >= 9
                                                                                                             then prj_prfm_m9_amt
                                                                                                        else 0
                                                                                                   end + case
                                                                                                              when to_integer(month)             >= 10
                                                                                                                   then prj_prfm_m10_amt
                                                                                                              else 0
                                                                                                         end + case
                                                                                                                    when to_integer(month)       >= 11
                                                                                                                         then prj_prfm_m11_amt
                                                                                                                    else 0
                                                                                                               end + case
                                                                                                                          when to_integer(month) >= 12
                                                                                                                               then prj_prfm_m12_amt
                                                                                                                          else 0
                                                                                                                     end stored;
     prj_prfm_forecast_year_amt : Decimal(18, 2) = case
                                                        when to_integer(month)                                                                   < 1
                                                             then prj_prfm_m1_amt
                                                        else 0
                                                   end + case
                                                              when to_integer(month)                                                             < 2
                                                                   then prj_prfm_m2_amt
                                                              else 0
                                                         end + case
                                                                    when to_integer(month)                                                       < 3
                                                                         then prj_prfm_m3_amt
                                                                    else 0
                                                               end + case
                                                                          when to_integer(month)                                                 < 4
                                                                               then prj_prfm_m4_amt
                                                                          else 0
                                                                     end + case
                                                                                when to_integer(month)                                           < 5
                                                                                     then prj_prfm_m5_amt
                                                                                else 0
                                                                           end + case
                                                                                      when to_integer(month)                                     < 6
                                                                                           then prj_prfm_m6_amt
                                                                                      else 0
                                                                                 end + case
                                                                                            when to_integer(month)                               < 7
                                                                                                 then prj_prfm_m7_amt
                                                                                            else 0
                                                                                       end + case
                                                                                                  when to_integer(month)                         < 8
                                                                                                       then prj_prfm_m8_amt
                                                                                                  else 0
                                                                                             end + case
                                                                                                        when to_integer(month)                   < 9
                                                                                                             then prj_prfm_m9_amt
                                                                                                        else 0
                                                                                                   end + case
                                                                                                              when to_integer(month)             < 10
                                                                                                                   then prj_prfm_m10_amt
                                                                                                              else 0
                                                                                                         end + case
                                                                                                                    when to_integer(month)       < 11
                                                                                                                         then prj_prfm_m11_amt
                                                                                                                    else 0
                                                                                                               end + case
                                                                                                                          when to_integer(month) < 12
                                                                                                                               then prj_prfm_m12_amt
                                                                                                                          else 0
                                                                                                                     end stored;
     margin_actual_year_amt     : Decimal(18, 2) = case
                                                        when to_integer(month)                                                                   >= 1
                                                             then margin_m1_amt
                                                        else 0
                                                   end + case
                                                              when to_integer(month)                                                             >= 2
                                                                   then margin_m2_amt
                                                              else 0
                                                         end + case
                                                                    when to_integer(month)                                                       >= 3
                                                                         then margin_m3_amt
                                                                    else 0
                                                               end + case
                                                                          when to_integer(month)                                                 >= 4
                                                                               then margin_m4_amt
                                                                          else 0
                                                                     end + case
                                                                                when to_integer(month)                                           >= 5
                                                                                     then margin_m5_amt
                                                                                else 0
                                                                           end + case
                                                                                      when to_integer(month)                                     >= 6
                                                                                           then margin_m6_amt
                                                                                      else 0
                                                                                 end + case
                                                                                            when to_integer(month)                               >= 7
                                                                                                 then margin_m7_amt
                                                                                            else 0
                                                                                       end + case
                                                                                                  when to_integer(month)                         >= 8
                                                                                                       then margin_m8_amt
                                                                                                  else 0
                                                                                             end + case
                                                                                                        when to_integer(month)                   >= 9
                                                                                                             then margin_m9_amt
                                                                                                        else 0
                                                                                                   end + case
                                                                                                              when to_integer(month)             >= 10
                                                                                                                   then margin_m10_amt
                                                                                                              else 0
                                                                                                         end + case
                                                                                                                    when to_integer(month)       >= 11
                                                                                                                         then margin_m11_amt
                                                                                                                    else 0
                                                                                                               end + case
                                                                                                                          when to_integer(month) >= 12
                                                                                                                               then margin_m12_amt
                                                                                                                          else 0
                                                                                                                     end stored;
     margin_forecast_year_amt   : Decimal(18, 2) = case
                                                        when to_integer(month)                                                                   < 1
                                                             then margin_m1_amt
                                                        else 0
                                                   end + case
                                                              when to_integer(month)                                                             < 2
                                                                   then margin_m2_amt
                                                              else 0
                                                         end + case
                                                                    when to_integer(month)                                                       < 3
                                                                         then margin_m3_amt
                                                                    else 0
                                                               end + case
                                                                          when to_integer(month)                                                 < 4
                                                                               then margin_m4_amt
                                                                          else 0
                                                                     end + case
                                                                                when to_integer(month)                                           < 5
                                                                                     then margin_m5_amt
                                                                                else 0
                                                                           end + case
                                                                                      when to_integer(month)                                     < 6
                                                                                           then margin_m6_amt
                                                                                      else 0
                                                                                 end + case
                                                                                            when to_integer(month)                               < 7
                                                                                                 then margin_m7_amt
                                                                                            else 0
                                                                                       end + case
                                                                                                  when to_integer(month)                         < 8
                                                                                                       then margin_m8_amt
                                                                                                  else 0
                                                                                             end + case
                                                                                                        when to_integer(month)                   < 9
                                                                                                             then margin_m9_amt
                                                                                                        else 0
                                                                                                   end + case
                                                                                                              when to_integer(month)             < 10
                                                                                                                   then margin_m10_amt
                                                                                                              else 0
                                                                                                         end + case
                                                                                                                    when to_integer(month)       < 11
                                                                                                                         then margin_m11_amt
                                                                                                                    else 0
                                                                                                               end + case
                                                                                                                          when to_integer(month) < 12
                                                                                                                               then margin_m12_amt
                                                                                                                          else 0
                                                                                                                     end stored;

}
