using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';
using common.gl_account_view as common_gl_account_view from '../common/view/gl_account_view';
using common.commitment_item_view as common_commitment_item_view from '../common/view/commitment_item_view';
using common.org_full_level_view as common_org_full_level_view from '../common/view/org_full_level_view';
using common.org_conversion_view as common_org_conversion_view from '../common/view/org_conversion_view';

namespace sga;

/**
 * SG&A 경비 월추정 테이블
 */
entity expense : managed {
     key ver                    : String(20)          @title: '인터페이스 버전';
         ver_detail             : Association to one common_version
                                       on ver_detail.ver = $self.ver;
     key seq                    : Integer             @title: 'SGA 키필드 중복데이터 저장용 구분자';
     key year                   : String(4) not null  @title: '회계연도';
     key month                  : String(2) not null  @title: '마감월';
     key ccorg_cd               : String(10) not null @title: 'ERP Cost Center';
         org_detail             : Association to one common_org_full_level_view
                                       on                      org_detail.org_ccorg_cd =  $self.ccorg_cd
                                       and (
                                            (
                                                               org_detail.org_ver      =  $self.ver
                                                 and           org_detail.org_tag      =  'P'
                                            )
                                            or (
                                                 (
                                                               org_detail.org_ver      =  $self.ver
                                                      or (
                                                               org_detail.org_ver      <> $self.ver
                                                           and org_detail.org_year     <> substr(
                                                                $self.ver, 2, 4
                                                           )
                                                      )
                                                 )
                                                 and           org_detail.org_tag      =  'C'
                                            )
                                       );
         convert_org_detail     : Association to many common_org_conversion_view
                                       on            convert_org_detail.origin_ccorg_cd = $self.ccorg_cd
                                       and (
                                            (
                                                     convert_org_detail.convert_tp      = 'exp'
                                                 and convert_org_detail.commitment_item = $self.commitment_item
                                            )
                                            or (
                                                     convert_org_detail.convert_tp      = 'all'
                                                 and convert_org_detail.exp_ratio       > 0
                                            )
                                       );
     key gl_account             : String(10) not null @title: '계정코드';
         gl_account_detail      : Association to one common_gl_account_view
                                       on                      gl_account_detail.gl_account =  $self.gl_account
                                       and (
                                            (
                                                               gl_account_detail.ver        =  $self.ver
                                                 and           gl_account_detail.tag        =  'P'
                                            )
                                            or (
                                                 (
                                                               gl_account_detail.ver        =  $self.ver
                                                      or (
                                                               gl_account_detail.ver        <> $self.ver
                                                           and gl_account_detail.year       <> substr(
                                                                $self.ver, 2, 4
                                                           )
                                                      )
                                                 )
                                                 and           gl_account_detail.tag        =  'C'
                                            )
                                       );
         commitment_item        : String(24) not null @title: '중계정';
         commitment_item_detail : Association to one common_commitment_item_view
                                       on                      commitment_item_detail.commitment_item =  $self.commitment_item
                                       and (
                                            (
                                                               commitment_item_detail.ver             =  $self.ver
                                                 and           commitment_item_detail.tag             =  'P'
                                            )
                                            or (
                                                 (
                                                               commitment_item_detail.ver             =  $self.ver
                                                      or (
                                                               commitment_item_detail.ver             <> $self.ver
                                                           and commitment_item_detail.year            <> substr(
                                                                $self.ver, 2, 4
                                                           )
                                                      )
                                                 )
                                                 and           commitment_item_detail.tag             =  'C'
                                            )
                                       );
         exp_m1_amt             : Decimal(18, 2)      @title: '1월 경비 금액';
         exp_m2_amt             : Decimal(18, 2)      @title: '2월 경비 금액';
         exp_m3_amt             : Decimal(18, 2)      @title: '3월 경비 금액';
         exp_m4_amt             : Decimal(18, 2)      @title: '4월 경비 금액';
         exp_m5_amt             : Decimal(18, 2)      @title: '5월 경비 금액';
         exp_m6_amt             : Decimal(18, 2)      @title: '6월 경비 금액';
         exp_m7_amt             : Decimal(18, 2)      @title: '7월 경비 금액';
         exp_m8_amt             : Decimal(18, 2)      @title: '8월 경비 금액';
         exp_m9_amt             : Decimal(18, 2)      @title: '9월 경비 금액';
         exp_m10_amt            : Decimal(18, 2)      @title: '10월 경비 금액';
         exp_m11_amt            : Decimal(18, 2)      @title: '11월 경비 금액';
         exp_m12_amt            : Decimal(18, 2)      @title: '12월 경비 금액';
         shared_exp_yn          : Boolean             @title: '전사 SG&A 항목';
}

extend expense with {
     exp_year_amt        : Decimal(18, 2) = exp_m1_amt + exp_m2_amt + exp_m3_amt + exp_m4_amt + exp_m5_amt + exp_m6_amt + exp_m7_amt + exp_m8_amt + exp_m9_amt + exp_m10_amt + exp_m11_amt + exp_m12_amt stored;
     exp_actual_year_amt : Decimal(18, 2) = case
                                                 when to_integer(month)                                                                   >= 1
                                                      then exp_m1_amt
                                                 else 0
                                            end + case
                                                       when to_integer(month)                                                             >= 2
                                                            then exp_m2_amt
                                                       else 0
                                                  end + case
                                                             when to_integer(month)                                                       >= 3
                                                                  then exp_m3_amt
                                                             else 0
                                                        end + case
                                                                   when to_integer(month)                                                 >= 4
                                                                        then exp_m4_amt
                                                                   else 0
                                                              end + case
                                                                         when to_integer(month)                                           >= 5
                                                                              then exp_m5_amt
                                                                         else 0
                                                                    end + case
                                                                               when to_integer(month)                                     >= 6
                                                                                    then exp_m6_amt
                                                                               else 0
                                                                          end + case
                                                                                     when to_integer(month)                               >= 7
                                                                                          then exp_m7_amt
                                                                                     else 0
                                                                                end + case
                                                                                           when to_integer(month)                         >= 8
                                                                                                then exp_m8_amt
                                                                                           else 0
                                                                                      end + case
                                                                                                 when to_integer(month)                   >= 9
                                                                                                      then exp_m9_amt
                                                                                                 else 0
                                                                                            end + case
                                                                                                       when to_integer(month)             >= 10
                                                                                                            then exp_m10_amt
                                                                                                       else 0
                                                                                                  end + case
                                                                                                             when to_integer(month)       >= 11
                                                                                                                  then exp_m11_amt
                                                                                                             else 0
                                                                                                        end + case
                                                                                                                   when to_integer(month) >= 12
                                                                                                                        then exp_m12_amt
                                                                                                                   else 0
                                                                                                              end stored;
     exp_est_year_amt    : Decimal(18, 2) = case
                                                 when to_integer(month)                                                                   < 1
                                                      then exp_m1_amt
                                                 else 0
                                            end + case
                                                       when to_integer(month)                                                             < 2
                                                            then exp_m2_amt
                                                       else 0
                                                  end + case
                                                             when to_integer(month)                                                       < 3
                                                                  then exp_m3_amt
                                                             else 0
                                                        end + case
                                                                   when to_integer(month)                                                 < 4
                                                                        then exp_m4_amt
                                                                   else 0
                                                              end + case
                                                                         when to_integer(month)                                           < 5
                                                                              then exp_m5_amt
                                                                         else 0
                                                                    end + case
                                                                               when to_integer(month)                                     < 6
                                                                                    then exp_m6_amt
                                                                               else 0
                                                                          end + case
                                                                                     when to_integer(month)                               < 7
                                                                                          then exp_m7_amt
                                                                                     else 0
                                                                                end + case
                                                                                           when to_integer(month)                         < 8
                                                                                                then exp_m8_amt
                                                                                           else 0
                                                                                      end + case
                                                                                                 when to_integer(month)                   < 9
                                                                                                      then exp_m9_amt
                                                                                                 else 0
                                                                                            end + case
                                                                                                       when to_integer(month)             < 10
                                                                                                            then exp_m10_amt
                                                                                                       else 0
                                                                                                  end + case
                                                                                                             when to_integer(month)       < 11
                                                                                                                  then exp_m11_amt
                                                                                                             else 0
                                                                                                        end + case
                                                                                                                   when to_integer(month) < 12
                                                                                                                        then exp_m12_amt
                                                                                                                   else 0
                                                                                                              end stored;
};
