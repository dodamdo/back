using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';
using common.org_conversion_view as common_org_conversion_view from '../common/view/org_conversion_view';

namespace sga;

/**
 * SG&A 위임 경비 테이블
 */
entity expense_co : managed {
     key ver                : String(20)          @title: '인터페이스 버전';
         ver_detail         : Association to one common_version
                                   on ver_detail.ver = $self.ver;
     key seq                : Integer             @title: 'SGA 키필드 중복데이터 저장용 구분자';
     key year               : String(4) not null  @title: '회계연도';
     key month              : String(2) not null  @title: '마감월';
     key ccorg_cd           : String(10) not null @title: 'ERP Cost Center';
         convert_org_detail : Association to many common_org_conversion_view
                                   on            convert_org_detail.origin_ccorg_cd = $self.ccorg_cd
                                   and (
                                        (
                                                 convert_org_detail.convert_tp      = 'exp'
                                             and convert_org_detail.commitment_item = $self.commitment_item
                                        )
                                        or       convert_org_detail.convert_tp      = 'all'
                                   );
     key gl_account         : String(10) not null @title: '계정코드';
         commitment_item    : String(24)          @title: '중계정';
         co_m1_amt          : Decimal(18, 2)      @title: '1월 위임 비용';
         co_m2_amt          : Decimal(18, 2)      @title: '2월 위임 비용';
         co_m3_amt          : Decimal(18, 2)      @title: '3월 위임 비용';
         co_m4_amt          : Decimal(18, 2)      @title: '4월 위임 비용';
         co_m5_amt          : Decimal(18, 2)      @title: '5월 위임 비용';
         co_m6_amt          : Decimal(18, 2)      @title: '6월 위임 비용';
         co_m7_amt          : Decimal(18, 2)      @title: '7월 위임 비용';
         co_m8_amt          : Decimal(18, 2)      @title: '8월 위임 비용';
         co_m9_amt          : Decimal(18, 2)      @title: '9월 위임 비용';
         co_m10_amt         : Decimal(18, 2)      @title: '10월 위임 비용';
         co_m11_amt         : Decimal(18, 2)      @title: '11월 위임 비용';
         co_m12_amt         : Decimal(18, 2)      @title: '12월 위임 비용';
}

extend expense_co with {
     co_year_amt        : Decimal(18, 2) = case
                                                when gl_account                                                                                         <> '702201'
                                                     then co_m1_amt                                                                                     +  co_m2_amt + co_m3_amt + co_m4_amt + co_m5_amt + co_m6_amt + co_m7_amt + co_m8_amt + co_m9_amt + co_m10_amt + co_m11_amt + co_m12_amt
                                                when gl_account                                                                                         =  '702201'
                                                     then case
                                                               when to_integer(month)                                                                   >= 1
                                                                    then co_m1_amt
                                                               else 0
                                                          end + case
                                                                     when to_integer(month)                                                             >= 2
                                                                          then co_m2_amt
                                                                     else 0
                                                                end + case
                                                                           when to_integer(month)                                                       >= 3
                                                                                then co_m3_amt
                                                                           else 0
                                                                      end + case
                                                                                 when to_integer(month)                                                 >= 4
                                                                                      then co_m4_amt
                                                                                 else 0
                                                                            end + case
                                                                                       when to_integer(month)                                           >= 5
                                                                                            then co_m5_amt
                                                                                       else 0
                                                                                  end + case
                                                                                             when to_integer(month)                                     >= 6
                                                                                                  then co_m6_amt
                                                                                             else 0
                                                                                        end + case
                                                                                                   when to_integer(month)                               >= 7
                                                                                                        then co_m7_amt
                                                                                                   else 0
                                                                                              end + case
                                                                                                         when to_integer(month)                         >= 8
                                                                                                              then co_m8_amt
                                                                                                         else 0
                                                                                                    end + case
                                                                                                               when to_integer(month)                   >= 9
                                                                                                                    then co_m9_amt
                                                                                                               else 0
                                                                                                          end + case
                                                                                                                     when to_integer(month)             >= 10
                                                                                                                          then co_m10_amt
                                                                                                                     else 0
                                                                                                                end + case
                                                                                                                           when to_integer(month)       >= 11
                                                                                                                                then co_m11_amt
                                                                                                                           else 0
                                                                                                                      end + case
                                                                                                                                 when to_integer(month) >= 12
                                                                                                                                      then co_m12_amt
                                                                                                                                 else 0
                                                                                                                            end
                                           end stored;
     co_actual_year_amt : Decimal(18, 2) = case
                                                when to_integer(month)                                                                   >= 1
                                                     then co_m1_amt
                                                else 0
                                           end + case
                                                      when to_integer(month)                                                             >= 2
                                                           then co_m2_amt
                                                      else 0
                                                 end + case
                                                            when to_integer(month)                                                       >= 3
                                                                 then co_m3_amt
                                                            else 0
                                                       end + case
                                                                  when to_integer(month)                                                 >= 4
                                                                       then co_m4_amt
                                                                  else 0
                                                             end + case
                                                                        when to_integer(month)                                           >= 5
                                                                             then co_m5_amt
                                                                        else 0
                                                                   end + case
                                                                              when to_integer(month)                                     >= 6
                                                                                   then co_m6_amt
                                                                              else 0
                                                                         end + case
                                                                                    when to_integer(month)                               >= 7
                                                                                         then co_m7_amt
                                                                                    else 0
                                                                               end + case
                                                                                          when to_integer(month)                         >= 8
                                                                                               then co_m8_amt
                                                                                          else 0
                                                                                     end + case
                                                                                                when to_integer(month)                   >= 9
                                                                                                     then co_m9_amt
                                                                                                else 0
                                                                                           end + case
                                                                                                      when to_integer(month)             >= 10
                                                                                                           then co_m10_amt
                                                                                                      else 0
                                                                                                 end + case
                                                                                                            when to_integer(month)       >= 11
                                                                                                                 then co_m11_amt
                                                                                                            else 0
                                                                                                       end + case
                                                                                                                  when to_integer(month) >= 12
                                                                                                                       then co_m12_amt
                                                                                                                  else 0
                                                                                                             end stored;
     co_est_year_amt    : Decimal(18, 2) = case
                                                when to_integer(month)                                                                   < 1
                                                     then co_m1_amt
                                                else 0
                                           end + case
                                                      when to_integer(month)                                                             < 2
                                                           then co_m2_amt
                                                      else 0
                                                 end + case
                                                            when to_integer(month)                                                       < 3
                                                                 then co_m3_amt
                                                            else 0
                                                       end + case
                                                                  when to_integer(month)                                                 < 4
                                                                       then co_m4_amt
                                                                  else 0
                                                             end + case
                                                                        when to_integer(month)                                           < 5
                                                                             then co_m5_amt
                                                                        else 0
                                                                   end + case
                                                                              when to_integer(month)                                     < 6
                                                                                   then co_m6_amt
                                                                              else 0
                                                                         end + case
                                                                                    when to_integer(month)                               < 7
                                                                                         then co_m7_amt
                                                                                    else 0
                                                                               end + case
                                                                                          when to_integer(month)                         < 8
                                                                                               then co_m8_amt
                                                                                          else 0
                                                                                     end + case
                                                                                                when to_integer(month)                   < 9
                                                                                                     then co_m9_amt
                                                                                                else 0
                                                                                           end + case
                                                                                                      when to_integer(month)             < 10
                                                                                                           then co_m10_amt
                                                                                                      else 0
                                                                                                 end + case
                                                                                                            when to_integer(month)       < 11
                                                                                                                 then co_m11_amt
                                                                                                            else 0
                                                                                                       end + case
                                                                                                                  when to_integer(month) < 12
                                                                                                                       then co_m12_amt
                                                                                                                  else 0
                                                                                                             end stored;
};
