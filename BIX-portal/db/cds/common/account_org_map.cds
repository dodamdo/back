/**
 * 수정일 : 250516
 */
using {managed} from '@sap/cds/common';

namespace common;

/**
 * 조직 - 고객 어카운트 커스텀 매핑 테이블
 *
 * MASTER TABLE
 * [BIX 테이블]
 *
 * - 조직과 고객어카운트 매핑정보
 * - AI Report 조회 뷰 기준정보
 */
entity account_org_map : managed {
    key biz_tp_account_cd : String(30) @title: 'Account 코드';
    key org_ccorg_cd      : String(20) @title: '조직 ccorg_cd';
}
