using {
    managed,
    cuid
} from '@sap/cds/common';
using common.org_full_level_view as common_org_full_level_view from './view/org_full_level_view';

namespace common;

/**
 * 조직 실적이관 매핑 테이블
 * 
 * MASTER TABLE
 * [BIX 테이블]
 * 
 * - ERP 폐쇄조직 & ERP 개편조직 매핑
 */
@cds.autoexpose: true
entity org_conversion : cuid, managed {
    convert_std_dt     : String(8)                           @title: '적용시작일자';
    origin_ccorg_cd    : String(8)                           @title: '기존 ERP Cost Center';
    convert_ccorg_cd   : String(8)                           @title: '변경 ERP Cost Center';
    convert_org_detail : Association to one common_org_full_level_view
                             on convert_org_detail.org_ccorg_cd = $self.convert_ccorg_cd
                             and convert_org_detail.org_tag = 'C';
    convert_tp         : String(10) enum {
        ![all];
        labor;
        exp;
        invest;
    };
    commitment_item    : String(24);
    origin_org_name    : String(100);
    convert_org_name   : String(100);
    ratio              : Decimal(5, 2)                       @title: '실적 비율';
    convert_end_dt     : String(8) default 99991231 not null @title: '적용종료일자';
    memo               : String(500);
    delete_yn          : Boolean default false not null      @title: '삭제여부';
}
