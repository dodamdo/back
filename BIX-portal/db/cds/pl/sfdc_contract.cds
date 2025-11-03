using {managed} from '@sap/cds/common';
using common.version as common_version from '../common/version';
using common.version_sfdc as common_version_sfdc from '../common/version_sfdc';
using common.org_full_level_view as common_org_full_level_view from '../common/view/org_full_level_view';
using common.prj_tp_view as common_prj_tp_view from '../common/view/prj_tp_view';

namespace pl;

/**
 * SFDC 계약 전체 프로젝트
 */
entity sfdc_contract : managed {
    key ver                    : String(20)          @title: '인터페이스 버전';
        ver_detail             : Association to one common_version
                                     on ver_detail.ver = $self.ver;
        ver_sfdc_detail        : Association to one common_version_sfdc
                                     on ver_sfdc_detail.ver_sfdc = $self.ver;
    key id                     : String(18)          @title: 'SFDC record_id 데이터 구분키';
    key year                   : String(4)           @title: '회계연도연도';
        month                  : String(2)           @title: '마감월 - SFDC 마감x, 연결 대상 실적 데이터의 마감월';
        prj_no_sfdc            : String(20)          @title: '사업기회 매출귀속조직 ID';
        prj_no                 : String(20)          @title: '프로젝트 번호';
        prj_prfm_str_dt        : Date                @title: '사업수행 시작일자';
        prj_prfm_end_dt        : Date                @title: '사업수행 종료일자';
        prj_tp_cd              : String(20)          @title: '프로젝트 타입코드명';
        prj_tp_nm              : String(20)          @title: '프로젝트 타입명';
        prj_tp_detail            : Association to one common_prj_tp_view
                                       on prj_tp_detail.prj_tp_cd = $self.prj_tp_cd;
        biz_opp_no_sfdc        : String(18) not null @title: '사업기회 ID';
        biz_opp_no             : String(8)           @title: '사업기회번호';
        biz_opp_nm             : String(120)         @title: '사업기회명';
        deal_stage_cd          : String(20) not null @title: 'Deal Stage';
        deal_stage_chg_dt      : Date                @title: 'Deal Stage 변경일';
        cstco_cd               : String(10)          @title: '고객사 코드';
        cstco_nm               : String(100)         @title: '고객사 명';
        rodr_ccorg_cd          : String(6)           @title: '수주조직 코드';
        rodr_org_detail        : Association to one common_org_full_level_view
                                     on  rodr_org_detail.org_ccorg_cd = $self.rodr_ccorg_cd
                                     and rodr_org_detail.org_tag      = 'C';
        sale_ccorg_cd          : String(6)           @title: '매출조직 코드';
        sale_org_detail        : Association to one common_org_full_level_view
                                     on  sale_org_detail.org_ccorg_cd = $self.sale_ccorg_cd
                                     and sale_org_detail.org_tag      = 'C';
        dgtr_task_cd           : String(30)          @title: 'DT과제 코드';
        dgtr_task_nm           : String(30)          @title: 'DT과제 명';
        biz_tp_account_cd      : String(30)          @title: 'Account 구분 코드';
        biz_tp_account_nm      : String(30)          @title: 'Account 구분명';
        cls_rsn_tp_cd          : String(30)          @title: '사업기회 종료 구분코드';
        cls_rsn_tp_nm          : String(30)          @title: '사업기회 종료 구분명';
        bd_n2_cd               : String(20)          @title: '비즈니스도메인 2';
        relsco_yn              : Boolean             @title: '관계사 여부';
        expected_contract_date : Date                @title: '예상 계약일자';
        sales_ratio            : Decimal(5, 2)       @title: '매출액 비중';
        margin_rate            : Decimal(5, 2)       @title: '목표수익률';
        prj_ratio              : Decimal(3, 0)       @title: '손익추정 적용 비율'  @description: '(eg. 0.25 --> 25% 의미이며, 0.25로 보내줌)';
        private_contract_yn    : Boolean             @title: '수의계약여부';
        rodr_m1_amt            : Decimal(18, 2)      @title: '수주 1월 금액'    @description: 'prj_target_m1_amt ';
        rodr_m2_amt            : Decimal(18, 2)      @title: '수주 2월 금액'    @description: 'prj_target_m2_amt ';
        rodr_m3_amt            : Decimal(18, 2)      @title: '수주 3월 금액'    @description: 'prj_target_m3_amt ';
        rodr_m4_amt            : Decimal(18, 2)      @title: '수주 4월 금액'    @description: 'prj_target_m4_amt ';
        rodr_m5_amt            : Decimal(18, 2)      @title: '수주 5월 금액'    @description: 'prj_target_m5_amt ';
        rodr_m6_amt            : Decimal(18, 2)      @title: '수주 6월 금액'    @description: 'prj_target_m6_amt ';
        rodr_m7_amt            : Decimal(18, 2)      @title: '수주 7월 금액'    @description: 'prj_target_m7_amt ';
        rodr_m8_amt            : Decimal(18, 2)      @title: '수주 8월 금액'    @description: 'prj_target_m8_amt ';
        rodr_m9_amt            : Decimal(18, 2)      @title: '수주 9월 금액'    @description: 'prj_target_m9_amt ';
        rodr_m10_amt           : Decimal(18, 2)      @title: '수주 10월 금액'   @description: 'prj_target_m10_amt';
        rodr_m11_amt           : Decimal(18, 2)      @title: '수주 11월 금액'   @description: 'prj_target_m11_amt';
        rodr_m12_amt           : Decimal(18, 2)      @title: '수주 12월 금액'   @description: 'prj_target_m12_amt';
        sale_m1_amt            : Decimal(18, 2)      @title: '매출 1월 금액';
        sale_m2_amt            : Decimal(18, 2)      @title: '매출 2월 금액';
        sale_m3_amt            : Decimal(18, 2)      @title: '매출 3월 금액';
        sale_m4_amt            : Decimal(18, 2)      @title: '매출 4월 금액';
        sale_m5_amt            : Decimal(18, 2)      @title: '매출 5월 금액';
        sale_m6_amt            : Decimal(18, 2)      @title: '매출 6월 금액';
        sale_m7_amt            : Decimal(18, 2)      @title: '매출 7월 금액';
        sale_m8_amt            : Decimal(18, 2)      @title: '매출 8월 금액';
        sale_m9_amt            : Decimal(18, 2)      @title: '매출 9월 금액';
        sale_m10_amt           : Decimal(18, 2)      @title: '매출 10월 금액';
        sale_m11_amt           : Decimal(18, 2)      @title: '매출 11월 금액';
        sale_m12_amt           : Decimal(18, 2)      @title: '매출 12월 금액';
        prj_prfm_m1_amt        : Decimal(18, 2)      @title: '수행 1월 금액'    @description: 'prj_cost_m1_amt ';
        prj_prfm_m2_amt        : Decimal(18, 2)      @title: '수행 2월 금액'    @description: 'prj_cost_m2_amt ';
        prj_prfm_m3_amt        : Decimal(18, 2)      @title: '수행 3월 금액'    @description: 'prj_cost_m3_amt ';
        prj_prfm_m4_amt        : Decimal(18, 2)      @title: '수행 4월 금액'    @description: 'prj_cost_m4_amt ';
        prj_prfm_m5_amt        : Decimal(18, 2)      @title: '수행 5월 금액'    @description: 'prj_cost_m5_amt ';
        prj_prfm_m6_amt        : Decimal(18, 2)      @title: '수행 6월 금액'    @description: 'prj_cost_m6_amt ';
        prj_prfm_m7_amt        : Decimal(18, 2)      @title: '수행 7월 금액'    @description: 'prj_cost_m7_amt ';
        prj_prfm_m8_amt        : Decimal(18, 2)      @title: '수행 8월 금액'    @description: 'prj_cost_m8_amt ';
        prj_prfm_m9_amt        : Decimal(18, 2)      @title: '수행 9월 금액'    @description: 'prj_cost_m9_amt ';
        prj_prfm_m10_amt       : Decimal(18, 2)      @title: '수행 10월 금액'   @description: 'prj_cost_m10_amt';
        prj_prfm_m11_amt       : Decimal(18, 2)      @title: '수행 11월 금액'   @description: 'prj_cost_m11_amt';
        prj_prfm_m12_amt       : Decimal(18, 2)      @title: '수행 12월 금액'   @description: 'prj_cost_m12_amt';
        margin_m1_amt          : Decimal(18, 2)      @title: '마진 1월 금액';
        margin_m2_amt          : Decimal(18, 2)      @title: '마진 2월 금액';
        margin_m3_amt          : Decimal(18, 2)      @title: '마진 3월 금액';
        margin_m4_amt          : Decimal(18, 2)      @title: '마진 4월 금액';
        margin_m5_amt          : Decimal(18, 2)      @title: '마진 5월 금액';
        margin_m6_amt          : Decimal(18, 2)      @title: '마진 6월 금액';
        margin_m7_amt          : Decimal(18, 2)      @title: '마진 7월 금액';
        margin_m8_amt          : Decimal(18, 2)      @title: '마진 8월 금액';
        margin_m9_amt          : Decimal(18, 2)      @title: '마진 9월 금액';
        margin_m10_amt         : Decimal(18, 2)      @title: '마진 10월 금액';
        margin_m11_amt         : Decimal(18, 2)      @title: '마진 11월 금액';
        margin_m12_amt         : Decimal(18, 2)      @title: '마진 12월 금액';
}

extend sfdc_contract with {
    rodr_year_amt           : Decimal(18, 2) = (
        case
            when (
                     (
                         year                  = year(current_date)
                         and to_integer(month) < 1
                     )
                     or year > year(current_date)
                 )
                 then rodr_m1_amt
            else 0
        end + case
                  when (
                           (
                               year                  = year(current_date)
                               and to_integer(month) < 2
                           )
                           or year > year(current_date)
                       )
                       then rodr_m2_amt
                  else 0
              end + case
                        when (
                                 (
                                     year                  = year(current_date)
                                     and to_integer(month) < 3
                                 )
                                 or year > year(current_date)
                             )
                             then rodr_m3_amt
                        else 0
                    end + case
                              when (
                                       (
                                           year                  = year(current_date)
                                           and to_integer(month) < 4
                                       )
                                       or year > year(current_date)
                                   )
                                   then rodr_m4_amt
                              else 0
                          end + case
                                    when (
                                             (
                                                 year                  = year(current_date)
                                                 and to_integer(month) < 5
                                             )
                                             or year > year(current_date)
                                         )
                                         then rodr_m5_amt
                                    else 0
                                end + case
                                          when (
                                                   (
                                                       year                  = year(current_date)
                                                       and to_integer(month) < 6
                                                   )
                                                   or year > year(current_date)
                                               )
                                               then rodr_m6_amt
                                          else 0
                                      end + case
                                                when (
                                                         (
                                                             year                  = year(current_date)
                                                             and to_integer(month) < 7
                                                         )
                                                         or year > year(current_date)
                                                     )
                                                     then rodr_m7_amt
                                                else 0
                                            end + case
                                                      when (
                                                               (
                                                                   year                  = year(current_date)
                                                                   and to_integer(month) < 8
                                                               )
                                                               or year > year(current_date)
                                                           )
                                                           then rodr_m8_amt
                                                      else 0
                                                  end + case
                                                            when (
                                                                     (
                                                                         year                  = year(current_date)
                                                                         and to_integer(month) < 9
                                                                     )
                                                                     or year > year(current_date)
                                                                 )
                                                                 then rodr_m9_amt
                                                            else 0
                                                        end + case
                                                                  when (
                                                                           (
                                                                               year                  = year(current_date)
                                                                               and to_integer(month) < 10
                                                                           )
                                                                           or year > year(current_date)
                                                                       )
                                                                       then rodr_m10_amt
                                                                  else 0
                                                              end + case
                                                                        when (
                                                                                 (
                                                                                     year                  = year(current_date)
                                                                                     and to_integer(month) < 11
                                                                                 )
                                                                                 or year > year(current_date)
                                                                             )
                                                                             then rodr_m11_amt
                                                                        else 0
                                                                    end + case
                                                                              when (
                                                                                       (
                                                                                           year                  = year(current_date)
                                                                                           and to_integer(month) < 12
                                                                                       )
                                                                                       or year > year(current_date)
                                                                                   )
                                                                                   then rodr_m12_amt
                                                                              else 0
                                                                          end
    ) stored;
    sale_year_amt           : Decimal(18, 2) = (
        case
            when (
                     (
                         year                  = year(current_date)
                         and to_integer(month) < 1
                     )
                     or year > year(current_date)
                 )
                 then sale_m1_amt
            else 0
        end + case
                  when (
                           (
                               year                  = year(current_date)
                               and to_integer(month) < 2
                           )
                           or year > year(current_date)
                       )
                       then sale_m2_amt
                  else 0
              end + case
                        when (
                                 (
                                     year                  = year(current_date)
                                     and to_integer(month) < 3
                                 )
                                 or year > year(current_date)
                             )
                             then sale_m3_amt
                        else 0
                    end + case
                              when (
                                       (
                                           year                  = year(current_date)
                                           and to_integer(month) < 4
                                       )
                                       or year > year(current_date)
                                   )
                                   then sale_m4_amt
                              else 0
                          end + case
                                    when (
                                             (
                                                 year                  = year(current_date)
                                                 and to_integer(month) < 5
                                             )
                                             or year > year(current_date)
                                         )
                                         then sale_m5_amt
                                    else 0
                                end + case
                                          when (
                                                   (
                                                       year                  = year(current_date)
                                                       and to_integer(month) < 6
                                                   )
                                                   or year > year(current_date)
                                               )
                                               then sale_m6_amt
                                          else 0
                                      end + case
                                                when (
                                                         (
                                                             year                  = year(current_date)
                                                             and to_integer(month) < 7
                                                         )
                                                         or year > year(current_date)
                                                     )
                                                     then sale_m7_amt
                                                else 0
                                            end + case
                                                      when (
                                                               (
                                                                   year                  = year(current_date)
                                                                   and to_integer(month) < 8
                                                               )
                                                               or year > year(current_date)
                                                           )
                                                           then sale_m8_amt
                                                      else 0
                                                  end + case
                                                            when (
                                                                     (
                                                                         year                  = year(current_date)
                                                                         and to_integer(month) < 9
                                                                     )
                                                                     or year > year(current_date)
                                                                 )
                                                                 then sale_m9_amt
                                                            else 0
                                                        end + case
                                                                  when (
                                                                           (
                                                                               year                  = year(current_date)
                                                                               and to_integer(month) < 10
                                                                           )
                                                                           or year > year(current_date)
                                                                       )
                                                                       then sale_m10_amt
                                                                  else 0
                                                              end + case
                                                                        when (
                                                                                 (
                                                                                     year                  = year(current_date)
                                                                                     and to_integer(month) < 11
                                                                                 )
                                                                                 or year > year(current_date)
                                                                             )
                                                                             then sale_m11_amt
                                                                        else 0
                                                                    end + case
                                                                              when (
                                                                                       (
                                                                                           year                  = year(current_date)
                                                                                           and to_integer(month) < 12
                                                                                       )
                                                                                       or year > year(current_date)
                                                                                   )
                                                                                   then sale_m12_amt
                                                                              else 0
                                                                          end
    ) stored;
    prj_prfm_year_amt       : Decimal(18, 2) = (
        case
            when (
                     (
                         year                  = year(current_date)
                         and to_integer(month) < 1
                     )
                     or year > year(current_date)
                 )
                 then prj_prfm_m1_amt
            else 0
        end + case
                  when (
                           (
                               year                  = year(current_date)
                               and to_integer(month) < 2
                           )
                           or year > year(current_date)
                       )
                       then prj_prfm_m2_amt
                  else 0
              end + case
                        when (
                                 (
                                     year                  = year(current_date)
                                     and to_integer(month) < 3
                                 )
                                 or year > year(current_date)
                             )
                             then prj_prfm_m3_amt
                        else 0
                    end + case
                              when (
                                       (
                                           year                  = year(current_date)
                                           and to_integer(month) < 4
                                       )
                                       or year > year(current_date)
                                   )
                                   then prj_prfm_m4_amt
                              else 0
                          end + case
                                    when (
                                             (
                                                 year                  = year(current_date)
                                                 and to_integer(month) < 5
                                             )
                                             or year > year(current_date)
                                         )
                                         then prj_prfm_m5_amt
                                    else 0
                                end + case
                                          when (
                                                   (
                                                       year                  = year(current_date)
                                                       and to_integer(month) < 6
                                                   )
                                                   or year > year(current_date)
                                               )
                                               then prj_prfm_m6_amt
                                          else 0
                                      end + case
                                                when (
                                                         (
                                                             year                  = year(current_date)
                                                             and to_integer(month) < 7
                                                         )
                                                         or year > year(current_date)
                                                     )
                                                     then prj_prfm_m7_amt
                                                else 0
                                            end + case
                                                      when (
                                                               (
                                                                   year                  = year(current_date)
                                                                   and to_integer(month) < 8
                                                               )
                                                               or year > year(current_date)
                                                           )
                                                           then prj_prfm_m8_amt
                                                      else 0
                                                  end + case
                                                            when (
                                                                     (
                                                                         year                  = year(current_date)
                                                                         and to_integer(month) < 9
                                                                     )
                                                                     or year > year(current_date)
                                                                 )
                                                                 then prj_prfm_m9_amt
                                                            else 0
                                                        end + case
                                                                  when (
                                                                           (
                                                                               year                  = year(current_date)
                                                                               and to_integer(month) < 10
                                                                           )
                                                                           or year > year(current_date)
                                                                       )
                                                                       then prj_prfm_m10_amt
                                                                  else 0
                                                              end + case
                                                                        when (
                                                                                 (
                                                                                     year                  = year(current_date)
                                                                                     and to_integer(month) < 11
                                                                                 )
                                                                                 or year > year(current_date)
                                                                             )
                                                                             then prj_prfm_m11_amt
                                                                        else 0
                                                                    end + case
                                                                              when (
                                                                                       (
                                                                                           year                  = year(current_date)
                                                                                           and to_integer(month) < 12
                                                                                       )
                                                                                       or year > year(current_date)
                                                                                   )
                                                                                   then prj_prfm_m12_amt
                                                                              else 0
                                                                          end
    ) stored;

    margin_year_amt         : Decimal(18, 2) = (
        case
            when (
                     (
                         year                  = year(current_date)
                         and to_integer(month) < 1
                     )
                     or year > year(current_date)
                 )
                 then margin_m1_amt
            else 0
        end + case
                  when (
                           (
                               year                  = year(current_date)
                               and to_integer(month) < 2
                           )
                           or year > year(current_date)
                       )
                       then margin_m2_amt
                  else 0
              end + case
                        when (
                                 (
                                     year                  = year(current_date)
                                     and to_integer(month) < 3
                                 )
                                 or year > year(current_date)
                             )
                             then margin_m3_amt
                        else 0
                    end + case
                              when (
                                       (
                                           year                  = year(current_date)
                                           and to_integer(month) < 4
                                       )
                                       or year > year(current_date)
                                   )
                                   then margin_m4_amt
                              else 0
                          end + case
                                    when (
                                             (
                                                 year                  = year(current_date)
                                                 and to_integer(month) < 5
                                             )
                                             or year > year(current_date)
                                         )
                                         then margin_m5_amt
                                    else 0
                                end + case
                                          when (
                                                   (
                                                       year                  = year(current_date)
                                                       and to_integer(month) < 6
                                                   )
                                                   or year > year(current_date)
                                               )
                                               then margin_m6_amt
                                          else 0
                                      end + case
                                                when (
                                                         (
                                                             year                  = year(current_date)
                                                             and to_integer(month) < 7
                                                         )
                                                         or year > year(current_date)
                                                     )
                                                     then margin_m7_amt
                                                else 0
                                            end + case
                                                      when (
                                                               (
                                                                   year                  = year(current_date)
                                                                   and to_integer(month) < 8
                                                               )
                                                               or year > year(current_date)
                                                           )
                                                           then margin_m8_amt
                                                      else 0
                                                  end + case
                                                            when (
                                                                     (
                                                                         year                  = year(current_date)
                                                                         and to_integer(month) < 9
                                                                     )
                                                                     or year > year(current_date)
                                                                 )
                                                                 then margin_m9_amt
                                                            else 0
                                                        end + case
                                                                  when (
                                                                           (
                                                                               year                  = year(current_date)
                                                                               and to_integer(month) < 10
                                                                           )
                                                                           or year > year(current_date)
                                                                       )
                                                                       then margin_m10_amt
                                                                  else 0
                                                              end + case
                                                                        when (
                                                                                 (
                                                                                     year                  = year(current_date)
                                                                                     and to_integer(month) < 11
                                                                                 )
                                                                                 or year > year(current_date)
                                                                             )
                                                                             then margin_m11_amt
                                                                        else 0
                                                                    end + case
                                                                              when (
                                                                                       (
                                                                                           year                  = year(current_date)
                                                                                           and to_integer(month) < 12
                                                                                       )
                                                                                       or year > year(current_date)
                                                                                   )
                                                                                   then margin_m12_amt
                                                                              else 0
                                                                          end
    ) stored;

    origin_sale_m1_amt      : Decimal(18, 2) = case
                                                   when prj_ratio        is not null
                                                        and prj_ratio    <>     0
                                                        then sale_m1_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 1월 매출금액';
    origin_sale_m2_amt      : Decimal(18, 2) = case
                                                   when prj_ratio        is not null
                                                        and prj_ratio    <>     0
                                                        then sale_m2_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 2월 매출금액';
    origin_sale_m3_amt      : Decimal(18, 2) = case
                                                   when prj_ratio        is not null
                                                        and prj_ratio    <>     0
                                                        then sale_m3_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 3월 매출금액';
    origin_sale_m4_amt      : Decimal(18, 2) = case
                                                   when prj_ratio        is not null
                                                        and prj_ratio    <>     0
                                                        then sale_m4_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 4월 매출금액';
    origin_sale_m5_amt      : Decimal(18, 2) = case
                                                   when prj_ratio        is not null
                                                        and prj_ratio    <>     0
                                                        then sale_m5_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 5월 매출금액';
    origin_sale_m6_amt      : Decimal(18, 2) = case
                                                   when prj_ratio        is not null
                                                        and prj_ratio    <>     0
                                                        then sale_m6_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 6월 매출금액';
    origin_sale_m7_amt      : Decimal(18, 2) = case
                                                   when prj_ratio        is not null
                                                        and prj_ratio    <>     0
                                                        then sale_m7_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 7월 매출금액';
    origin_sale_m8_amt      : Decimal(18, 2) = case
                                                   when prj_ratio        is not null
                                                        and prj_ratio    <>     0
                                                        then sale_m8_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 8월 매출금액';
    origin_sale_m9_amt      : Decimal(18, 2) = case
                                                   when prj_ratio        is not null
                                                        and prj_ratio    <>     0
                                                        then sale_m9_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 9월 매출금액';
    origin_sale_m10_amt     : Decimal(18, 2) = case
                                                   when prj_ratio         is not null
                                                        and prj_ratio     <>     0
                                                        then sale_m10_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 10월 매출금액';
    origin_sale_m11_amt     : Decimal(18, 2) = case
                                                   when prj_ratio         is not null
                                                        and prj_ratio     <>     0
                                                        then sale_m11_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 11월 매출금액';
    origin_sale_m12_amt     : Decimal(18, 2) = case
                                                   when prj_ratio         is not null
                                                        and prj_ratio     <>     0
                                                        then sale_m12_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 12월 매출금액';
    origin_prj_prfm_m1_amt  : Decimal(18, 2) = case
                                                   when prj_ratio            is not null
                                                        and prj_ratio        <>     0
                                                        then prj_prfm_m1_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 1월 마진금액';
    origin_prj_prfm_m2_amt  : Decimal(18, 2) = case
                                                   when prj_ratio            is not null
                                                        and prj_ratio        <>     0
                                                        then prj_prfm_m2_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 2월 마진금액';
    origin_prj_prfm_m3_amt  : Decimal(18, 2) = case
                                                   when prj_ratio            is not null
                                                        and prj_ratio        <>     0
                                                        then prj_prfm_m3_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 3월 마진금액';
    origin_prj_prfm_m4_amt  : Decimal(18, 2) = case
                                                   when prj_ratio            is not null
                                                        and prj_ratio        <>     0
                                                        then prj_prfm_m4_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 4월 마진금액';
    origin_prj_prfm_m5_amt  : Decimal(18, 2) = case
                                                   when prj_ratio            is not null
                                                        and prj_ratio        <>     0
                                                        then prj_prfm_m5_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 5월 마진금액';
    origin_prj_prfm_m6_amt  : Decimal(18, 2) = case
                                                   when prj_ratio            is not null
                                                        and prj_ratio        <>     0
                                                        then prj_prfm_m6_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 6월 마진금액';
    origin_prj_prfm_m7_amt  : Decimal(18, 2) = case
                                                   when prj_ratio            is not null
                                                        and prj_ratio        <>     0
                                                        then prj_prfm_m7_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 7월 마진금액';
    origin_prj_prfm_m8_amt  : Decimal(18, 2) = case
                                                   when prj_ratio            is not null
                                                        and prj_ratio        <>     0
                                                        then prj_prfm_m8_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 8월 마진금액';
    origin_prj_prfm_m9_amt  : Decimal(18, 2) = case
                                                   when prj_ratio            is not null
                                                        and prj_ratio        <>     0
                                                        then prj_prfm_m9_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 9월 마진금액';
    origin_prj_prfm_m10_amt : Decimal(18, 2) = case
                                                   when prj_ratio             is not null
                                                        and prj_ratio         <>     0
                                                        then prj_prfm_m10_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 10월 마진금액';
    origin_prj_prfm_m11_amt : Decimal(18, 2) = case
                                                   when prj_ratio             is not null
                                                        and prj_ratio         <>     0
                                                        then prj_prfm_m11_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 11월 마진금액';
    origin_prj_prfm_m12_amt : Decimal(18, 2) = case
                                                   when prj_ratio             is not null
                                                        and prj_ratio         <>     0
                                                        then prj_prfm_m12_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 12월 마진금액';
    origin_margin_m1_amt    : Decimal(18, 2) = case
                                                   when prj_ratio          is not null
                                                        and prj_ratio      <>     0
                                                        then margin_m1_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 1월 마진금액';
    origin_margin_m2_amt    : Decimal(18, 2) = case
                                                   when prj_ratio          is not null
                                                        and prj_ratio      <>     0
                                                        then margin_m2_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 2월 마진금액';
    origin_margin_m3_amt    : Decimal(18, 2) = case
                                                   when prj_ratio          is not null
                                                        and prj_ratio      <>     0
                                                        then margin_m3_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 3월 마진금액';
    origin_margin_m4_amt    : Decimal(18, 2) = case
                                                   when prj_ratio          is not null
                                                        and prj_ratio      <>     0
                                                        then margin_m4_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 4월 마진금액';
    origin_margin_m5_amt    : Decimal(18, 2) = case
                                                   when prj_ratio          is not null
                                                        and prj_ratio      <>     0
                                                        then margin_m5_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 5월 마진금액';
    origin_margin_m6_amt    : Decimal(18, 2) = case
                                                   when prj_ratio          is not null
                                                        and prj_ratio      <>     0
                                                        then margin_m6_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 6월 마진금액';
    origin_margin_m7_amt    : Decimal(18, 2) = case
                                                   when prj_ratio          is not null
                                                        and prj_ratio      <>     0
                                                        then margin_m7_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 7월 마진금액';
    origin_margin_m8_amt    : Decimal(18, 2) = case
                                                   when prj_ratio          is not null
                                                        and prj_ratio      <>     0
                                                        then margin_m8_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 8월 마진금액';
    origin_margin_m9_amt    : Decimal(18, 2) = case
                                                   when prj_ratio          is not null
                                                        and prj_ratio      <>     0
                                                        then margin_m9_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 9월 마진금액';
    origin_margin_m10_amt   : Decimal(18, 2) = case
                                                   when prj_ratio           is not null
                                                        and prj_ratio       <>     0
                                                        then margin_m10_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 10월 마진금액';
    origin_margin_m11_amt   : Decimal(18, 2) = case
                                                   when prj_ratio           is not null
                                                        and prj_ratio       <>     0
                                                        then margin_m11_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 11월 마진금액';
    origin_margin_m12_amt   : Decimal(18, 2) = case
                                                   when prj_ratio           is not null
                                                        and prj_ratio       <>     0
                                                        then margin_m12_amt /      (
                                                                 prj_ratio / 100
                                                             )
                                                   else null
                                               end stored @title: '사업기회별 비율 적용전 12월 마진금액';
// origin_sale_year_amt     : Decimal(18, 2) = (
//     case
//         when (
//                  (
//                      year                  = year(current_date)
//                      and to_integer(month) < 1
//                  )
//                  or year > year(current_date)
//              )
//              then origin_sale_m1_amt
//         else 0
//     end + case
//               when (
//                        (
//                            year                  = year(current_date)
//                            and to_integer(month) < 2
//                        )
//                        or year > year(current_date)
//                    )
//                    then origin_sale_m2_amt
//               else 0
//           end + case
//                     when (
//                              (
//                                  year                  = year(current_date)
//                                  and to_integer(month) < 3
//                              )
//                              or year > year(current_date)
//                          )
//                          then origin_sale_m3_amt
//                     else 0
//                 end + case
//                           when (
//                                    (
//                                        year                  = year(current_date)
//                                        and to_integer(month) < 4
//                                    )
//                                    or year > year(current_date)
//                                )
//                                then origin_sale_m4_amt
//                           else 0
//                       end + case
//                                 when (
//                                          (
//                                              year                  = year(current_date)
//                                              and to_integer(month) < 5
//                                          )
//                                          or year > year(current_date)
//                                      )
//                                      then origin_sale_m5_amt
//                                 else 0
//                             end + case
//                                       when (
//                                                (
//                                                    year                  = year(current_date)
//                                                    and to_integer(month) < 6
//                                                )
//                                                or year > year(current_date)
//                                            )
//                                            then origin_sale_m6_amt
//                                       else 0
//                                   end + case
//                                             when (
//                                                      (
//                                                          year                  = year(current_date)
//                                                          and to_integer(month) < 7
//                                                      )
//                                                      or year > year(current_date)
//                                                  )
//                                                  then origin_sale_m7_amt
//                                             else 0
//                                         end + case
//                                                   when (
//                                                            (
//                                                                year                  = year(current_date)
//                                                                and to_integer(month) < 8
//                                                            )
//                                                            or year > year(current_date)
//                                                        )
//                                                        then origin_sale_m8_amt
//                                                   else 0
//                                               end + case
//                                                         when (
//                                                                  (
//                                                                      year                  = year(current_date)
//                                                                      and to_integer(month) < 9
//                                                                  )
//                                                                  or year > year(current_date)
//                                                              )
//                                                              then origin_sale_m9_amt
//                                                         else 0
//                                                     end + case
//                                                               when (
//                                                                        (
//                                                                            year                  = year(current_date)
//                                                                            and to_integer(month) < 10
//                                                                        )
//                                                                        or year > year(current_date)
//                                                                    )
//                                                                    then origin_sale_m10_amt
//                                                               else 0
//                                                           end + case
//                                                                     when (
//                                                                              (
//                                                                                  year                  = year(current_date)
//                                                                                  and to_integer(month) < 11
//                                                                              )
//                                                                              or year > year(current_date)
//                                                                          )
//                                                                          then origin_sale_m11_amt
//                                                                     else 0
//                                                                 end + case
//                                                                           when (
//                                                                                    (
//                                                                                        year                  = year(current_date)
//                                                                                        and to_integer(month) < 12
//                                                                                    )
//                                                                                    or year > year(current_date)
//                                                                                )
//                                                                                then origin_sale_m12_amt
//                                                                           else 0
//                                                                       end
// ) stored;
// origin_prj_prfm_year_amt : Decimal(18, 2) = (
//     case
//         when (
//                  (
//                      year                  = year(current_date)
//                      and to_integer(month) < 1
//                  )
//                  or year > year(current_date)
//              )
//              then origin_prj_prfm_m1_amt
//         else 0
//     end + case
//               when (
//                        (
//                            year                  = year(current_date)
//                            and to_integer(month) < 2
//                        )
//                        or year > year(current_date)
//                    )
//                    then origin_prj_prfm_m2_amt
//               else 0
//           end + case
//                     when (
//                              (
//                                  year                  = year(current_date)
//                                  and to_integer(month) < 3
//                              )
//                              or year > year(current_date)
//                          )
//                          then origin_prj_prfm_m3_amt
//                     else 0
//                 end + case
//                           when (
//                                    (
//                                        year                  = year(current_date)
//                                        and to_integer(month) < 4
//                                    )
//                                    or year > year(current_date)
//                                )
//                                then origin_prj_prfm_m4_amt
//                           else 0
//                       end + case
//                                 when (
//                                          (
//                                              year                  = year(current_date)
//                                              and to_integer(month) < 5
//                                          )
//                                          or year > year(current_date)
//                                      )
//                                      then origin_prj_prfm_m5_amt
//                                 else 0
//                             end + case
//                                       when (
//                                                (
//                                                    year                  = year(current_date)
//                                                    and to_integer(month) < 6
//                                                )
//                                                or year > year(current_date)
//                                            )
//                                            then origin_prj_prfm_m6_amt
//                                       else 0
//                                   end + case
//                                             when (
//                                                      (
//                                                          year                  = year(current_date)
//                                                          and to_integer(month) < 7
//                                                      )
//                                                      or year > year(current_date)
//                                                  )
//                                                  then origin_prj_prfm_m7_amt
//                                             else 0
//                                         end + case
//                                                   when (
//                                                            (
//                                                                year                  = year(current_date)
//                                                                and to_integer(month) < 8
//                                                            )
//                                                            or year > year(current_date)
//                                                        )
//                                                        then origin_prj_prfm_m8_amt
//                                                   else 0
//                                               end + case
//                                                         when (
//                                                                  (
//                                                                      year                  = year(current_date)
//                                                                      and to_integer(month) < 9
//                                                                  )
//                                                                  or year > year(current_date)
//                                                              )
//                                                              then origin_prj_prfm_m9_amt
//                                                         else 0
//                                                     end + case
//                                                               when (
//                                                                        (
//                                                                            year                  = year(current_date)
//                                                                            and to_integer(month) < 10
//                                                                        )
//                                                                        or year > year(current_date)
//                                                                    )
//                                                                    then origin_prj_prfm_m10_amt
//                                                               else 0
//                                                           end + case
//                                                                     when (
//                                                                              (
//                                                                                  year                  = year(current_date)
//                                                                                  and to_integer(month) < 11
//                                                                              )
//                                                                              or year > year(current_date)
//                                                                          )
//                                                                          then origin_prj_prfm_m11_amt
//                                                                     else 0
//                                                                 end + case
//                                                                           when (
//                                                                                    (
//                                                                                        year                  = year(current_date)
//                                                                                        and to_integer(month) < 12
//                                                                                    )
//                                                                                    or year > year(current_date)
//                                                                                )
//                                                                                then origin_prj_prfm_m12_amt
//                                                                           else 0
//                                                                       end
// ) stored;
// origin_margin_year_amt   : Decimal(18, 2) = (
//     case
//         when (
//                  (
//                      year                  = year(current_date)
//                      and to_integer(month) < 1
//                  )
//                  or year > year(current_date)
//              )
//              then origin_margin_m1_amt
//         else 0
//     end + case
//               when (
//                        (
//                            year                  = year(current_date)
//                            and to_integer(month) < 2
//                        )
//                        or year > year(current_date)
//                    )
//                    then origin_margin_m2_amt
//               else 0
//           end + case
//                     when (
//                              (
//                                  year                  = year(current_date)
//                                  and to_integer(month) < 3
//                              )
//                              or year > year(current_date)
//                          )
//                          then origin_margin_m3_amt
//                     else 0
//                 end + case
//                           when (
//                                    (
//                                        year                  = year(current_date)
//                                        and to_integer(month) < 4
//                                    )
//                                    or year > year(current_date)
//                                )
//                                then origin_margin_m4_amt
//                           else 0
//                       end + case
//                                 when (
//                                          (
//                                              year                  = year(current_date)
//                                              and to_integer(month) < 5
//                                          )
//                                          or year > year(current_date)
//                                      )
//                                      then origin_margin_m5_amt
//                                 else 0
//                             end + case
//                                       when (
//                                                (
//                                                    year                  = year(current_date)
//                                                    and to_integer(month) < 6
//                                                )
//                                                or year > year(current_date)
//                                            )
//                                            then origin_margin_m6_amt
//                                       else 0
//                                   end + case
//                                             when (
//                                                      (
//                                                          year                  = year(current_date)
//                                                          and to_integer(month) < 7
//                                                      )
//                                                      or year > year(current_date)
//                                                  )
//                                                  then origin_margin_m7_amt
//                                             else 0
//                                         end + case
//                                                   when (
//                                                            (
//                                                                year                  = year(current_date)
//                                                                and to_integer(month) < 8
//                                                            )
//                                                            or year > year(current_date)
//                                                        )
//                                                        then origin_margin_m8_amt
//                                                   else 0
//                                               end + case
//                                                         when (
//                                                                  (
//                                                                      year                  = year(current_date)
//                                                                      and to_integer(month) < 9
//                                                                  )
//                                                                  or year > year(current_date)
//                                                              )
//                                                              then origin_margin_m9_amt
//                                                         else 0
//                                                     end + case
//                                                               when (
//                                                                        (
//                                                                            year                  = year(current_date)
//                                                                            and to_integer(month) < 10
//                                                                        )
//                                                                        or year > year(current_date)
//                                                                    )
//                                                                    then origin_margin_m10_amt
//                                                               else 0
//                                                           end + case
//                                                                     when (
//                                                                              (
//                                                                                  year                  = year(current_date)
//                                                                                  and to_integer(month) < 11
//                                                                              )
//                                                                              or year > year(current_date)
//                                                                          )
//                                                                          then origin_margin_m11_amt
//                                                                     else 0
//                                                                 end + case
//                                                                           when (
//                                                                                    (
//                                                                                        year                  = year(current_date)
//                                                                                        and to_integer(month) < 12
//                                                                                    )
//                                                                                    or year > year(current_date)
//                                                                                )
//                                                                                then origin_margin_m12_amt
//                                                                           else 0
//                                                                       end
// ) stored;
};
