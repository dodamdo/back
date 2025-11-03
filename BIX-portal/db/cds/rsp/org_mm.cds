using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';
using common.org_conversion_view as common_org_conversion_view from '../common/view/org_conversion_view';

namespace rsp;

/**
 * PROMIS 인력 경영계획(M/M) 테이블
 */
entity org_mm : managed {
     key ver                : String(20)                   @title: '인터페이스 버전';
         ver_detail         : Association to one common_version
                                   on ver_detail.ver = $self.ver;
     key year               : String(4) not null           @title: '회계연도';
     key year_month         : String(6) not null           @title: '추정연월';
     key ccorg_cd           : String(10) not null          @title: 'ERP Cost Center';
         convert_org_detail : Association to many common_org_conversion_view
                                   on           convert_org_detail.origin_ccorg_cd = $self.ccorg_cd
                                   and (
                                        (
                                                convert_org_detail.convert_tp      = 'labor'
                                                                                            //  and convert_org_detail.commitment_item = $self.commitment_item
                                                                                     )
                                             or convert_org_detail.convert_tp      = 'all'
                                        );
     key bun_tp             : String(1) not null           @title: 'B/U/N 타입';
     key conf_tp            : String(1) not null default 2 @title: '0 확보 / 1 미확보 / 2 전체';
         mm_m1_amt          : Decimal(5, 1)                @title: '1월 MM';
         mm_m2_amt          : Decimal(5, 1)                @title: '2월 MM';
         mm_m3_amt          : Decimal(5, 1)                @title: '3월 MM';
         mm_m4_amt          : Decimal(5, 1)                @title: '4월 MM';
         mm_m5_amt          : Decimal(5, 1)                @title: '5월 MM';
         mm_m6_amt          : Decimal(5, 1)                @title: '6월 MM';
         mm_m7_amt          : Decimal(5, 1)                @title: '7월 MM';
         mm_m8_amt          : Decimal(5, 1)                @title: '8월 MM';
         mm_m9_amt          : Decimal(5, 1)                @title: '9월 MM';
         mm_m10_amt         : Decimal(5, 1)                @title: '10월 MM';
         mm_m11_amt         : Decimal(5, 1)                @title: '11월 MM';
         mm_m12_amt         : Decimal(5, 1)                @title: '12월 MM';
}

extend org_mm with {
     month              : String(2)      = case
                                                when substr(
                                                          ver, 6, 2
                                                     ) = '13'
                                                     then '12'
                                                else substr(
                                                          ver, 6, 2
                                                     )
                                           end stored;
     mm_year_amt        : Decimal(18, 2) = mm_m1_amt + mm_m2_amt + mm_m3_amt + mm_m4_amt + mm_m5_amt + mm_m6_amt + mm_m7_amt + mm_m8_amt + mm_m9_amt + mm_m10_amt + mm_m11_amt + mm_m12_amt stored;
     mm_actual_year_amt : Decimal(18, 2) = case
                                                when to_integer(substr(
                                                          year_month, 4, 2
                                                     ))                                                                   >= 1
                                                     then mm_m1_amt
                                                else 0
                                           end + case
                                                      when to_integer(substr(
                                                                year_month, 4, 2
                                                           ))                                                             >= 2
                                                           then mm_m2_amt
                                                      else 0
                                                 end + case
                                                            when to_integer(substr(
                                                                      year_month, 4, 2
                                                                 ))                                                       >= 3
                                                                 then mm_m3_amt
                                                            else 0
                                                       end + case
                                                                  when to_integer(substr(
                                                                            year_month, 4, 2
                                                                       ))                                                 >= 4
                                                                       then mm_m4_amt
                                                                  else 0
                                                             end + case
                                                                        when to_integer(substr(
                                                                                  year_month, 4, 2
                                                                             ))                                           >= 5
                                                                             then mm_m5_amt
                                                                        else 0
                                                                   end + case
                                                                              when to_integer(substr(
                                                                                        year_month, 4, 2
                                                                                   ))                                     >= 6
                                                                                   then mm_m6_amt
                                                                              else 0
                                                                         end + case
                                                                                    when to_integer(substr(
                                                                                              year_month, 4, 2
                                                                                         ))                               >= 7
                                                                                         then mm_m7_amt
                                                                                    else 0
                                                                               end + case
                                                                                          when to_integer(substr(
                                                                                                    year_month, 4, 2
                                                                                               ))                         >= 8
                                                                                               then mm_m8_amt
                                                                                          else 0
                                                                                     end + case
                                                                                                when to_integer(substr(
                                                                                                          year_month, 4, 2
                                                                                                     ))                   >= 9
                                                                                                     then mm_m9_amt
                                                                                                else 0
                                                                                           end + case
                                                                                                      when to_integer(substr(
                                                                                                                year_month, 4, 2
                                                                                                           ))             >= 10
                                                                                                           then mm_m10_amt
                                                                                                      else 0
                                                                                                 end + case
                                                                                                            when to_integer(substr(
                                                                                                                      year_month, 4, 2
                                                                                                                 ))       >= 11
                                                                                                                 then mm_m11_amt
                                                                                                            else 0
                                                                                                       end + case
                                                                                                                  when to_integer(substr(
                                                                                                                            year_month, 4, 2
                                                                                                                       )) >= 12
                                                                                                                       then mm_m12_amt
                                                                                                                  else 0
                                                                                                             end stored;
     mm_est_year_amt    : Decimal(18, 2) = case
                                                when to_integer(substr(
                                                          year_month, 4, 2
                                                     ))                                                                   < 1
                                                     then mm_m1_amt
                                                else 0
                                           end + case
                                                      when to_integer(substr(
                                                                year_month, 4, 2
                                                           ))                                                             < 2
                                                           then mm_m2_amt
                                                      else 0
                                                 end + case
                                                            when to_integer(substr(
                                                                      year_month, 4, 2
                                                                 ))                                                       < 3
                                                                 then mm_m3_amt
                                                            else 0
                                                       end + case
                                                                  when to_integer(substr(
                                                                            year_month, 4, 2
                                                                       ))                                                 < 4
                                                                       then mm_m4_amt
                                                                  else 0
                                                             end + case
                                                                        when to_integer(substr(
                                                                                  year_month, 4, 2
                                                                             ))                                           < 5
                                                                             then mm_m5_amt
                                                                        else 0
                                                                   end + case
                                                                              when to_integer(substr(
                                                                                        year_month, 4, 2
                                                                                   ))                                     < 6
                                                                                   then mm_m6_amt
                                                                              else 0
                                                                         end + case
                                                                                    when to_integer(substr(
                                                                                              year_month, 4, 2
                                                                                         ))                               < 7
                                                                                         then mm_m7_amt
                                                                                    else 0
                                                                               end + case
                                                                                          when to_integer(substr(
                                                                                                    year_month, 4, 2
                                                                                               ))                         < 8
                                                                                               then mm_m8_amt
                                                                                          else 0
                                                                                     end + case
                                                                                                when to_integer(substr(
                                                                                                          year_month, 4, 2
                                                                                                     ))                   < 9
                                                                                                     then mm_m9_amt
                                                                                                else 0
                                                                                           end + case
                                                                                                      when to_integer(substr(
                                                                                                                year_month, 4, 2
                                                                                                           ))             < 10
                                                                                                           then mm_m10_amt
                                                                                                      else 0
                                                                                                 end + case
                                                                                                            when to_integer(substr(
                                                                                                                      year_month, 4, 2
                                                                                                                 ))       < 11
                                                                                                                 then mm_m11_amt
                                                                                                            else 0
                                                                                                       end + case
                                                                                                                  when to_integer(substr(
                                                                                                                            year_month, 4, 2
                                                                                                                       )) < 12
                                                                                                                       then mm_m12_amt
                                                                                                                  else 0
                                                                                                             end stored;
};
