using common.account_view as common_account_view from './view/account_view';
using common.customer_view as common_customer_view from './view/customer_view';
using {managed} from '@sap/cds/common';

namespace common;

/**
 * 고객코드 - 고객 어카운트 커스텀 매핑 테이블
 * 
 * MASTER TABLE
 * [BIX 테이블]
 * 
 * - 고객 마스터 (ERP - COMMON_CUSTOMER)에 없는 조직에 한해 고객어카운트 별도 관리
 */
entity account_customer_map : managed {
    key cstco_cd              : String(18)          @title: '고객 코드';
        cstco_detail          : Association to one common_customer_view
                                    on cstco_detail.code = $self.cstco_cd;
        biz_tp_account_cd     : String(30) not null @title: 'Account 코드';
        biz_tp_account_detail : Association to one common_account_view
                                    on biz_tp_account_detail.biz_tp_account_cd = $self.biz_tp_account_cd;
        cstco_nm              : String(100)         @title: '고객사 명';
}
