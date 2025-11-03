using common.org_map as common_org_map from '../org_map';
using common.org_map_bix as common_org_map_bix from '../org_map_bix';

namespace common;

/**
 * 사원별 접근가능 조직 조회 뷰
 *
 * 본부장 이상에 대한 겸직 포함 조회가능 최상위조직 리턴
 */
view org_accessible_emp_mgt_view as
          select from (
               select
                    key false                   as bix_auth            : Boolean,
                    key emp_no,
                        null                    as emp_nm              : String(50),
                        null                    as email               : String(50),
                        null                    as memo                : String(200),
                    key case
                             when org_detail.org_level  =      'lv2' // 사장은 전사 권한 허용
                                  then org_detail.lv1_id
                             when org_detail.org_level  =      'hdqt' // 본부장은 부문권한 허용
                                  and org_detail.div_id is not null
                                  then org_detail.div_id
                             else org_id
                        end                     as org_id              : String(20),
                        case
                             when org_detail.org_level  =      'lv2' // 사장은 전사 권한 허용
                                  then org_detail.lv1_name
                             when org_detail.org_level  =      'hdqt' // 본부장은 부문권한 허용
                                  and org_detail.div_id is not null
                                  then org_detail.div_name
                             else org_detail.org_name
                        end                     as org_name            : String(50),
                        case
                             when org_detail.org_level  =      'lv2' // 사장은 전사 권한 허용
                                  then org_detail.lv1_ccorg_cd
                             when org_detail.org_level  =      'hdqt' // 본부장은 부문권한 허용
                                  and org_detail.div_id is not null
                                  then org_detail.div_ccorg_cd
                             else org_detail.org_ccorg_cd
                        end                     as org_ccorg_cd        : String(8),
                        case
                             when org_detail.org_level  =      'lv2' // 사장은 전사 권한 허용
                                  then 'lv1'
                             when org_detail.org_level  =      'hdqt' // 본부장은 부문권한 허용
                                  and org_detail.div_id is not null
                                  then 'div'
                             else org_detail.org_level
                        end                     as org_level           : String(10),
                    key order_type,
                        str_date,
                        end_date,
                        primary_status,
                        formal_status,
                    key org_id                  as origin_org_id       : String(20),
                        org_detail.org_name     as origin_org_name     : String(20),
                        org_detail.org_ccorg_cd as origin_org_ccorg_cd : String(20),
                        org_detail.org_level    as origin_org_level    : String(10),
                        case
                             when org_detail.org_level  =      'hdqt' // 본부장은 부문권한 허용
                                  and org_detail.div_id is not null
                                  then true
                             else false
                        end                     as hdqt_to_div_yn      : Boolean,
                        false                   as delete_yn           : Boolean,
                        case
                             when closed_dt             is     null
                                  or closed_dt          >=     current_timestamp
                                  then true
                             else false
                        end                     as active_yn           : Boolean,
                        modifiedAt,
                        modifiedBy
               from common_org_map
               where
                        ver_detail.tag       =  'C'
                    and org_detail.org_level <> 'team'

          union all

               select
                    key true                    as bix_auth            : Boolean,
                    key emp_no,
                        emp_nm,
                        email,
                        memo,
                    key org_id,
                        org_detail.org_name,
                        org_detail.org_ccorg_cd,
                        org_detail.org_level,
                    key order_type,
                        str_date,
                        end_date,
                        primary_status,
                        formal_status,
                    key org_id                  as origin_org_id       : String(20),
                        org_detail.org_name     as origin_org_name     : String(20),
                        org_detail.org_ccorg_cd as origin_org_ccorg_cd : String(20),
                        org_detail.org_level    as origin_org_level    : String(10),
                        false                   as hdqt_to_div_yn      : Boolean,
                        delete_yn,
                        case
                             when delete_yn             =      false
                                  and (
                                       closed_dt    is null
                                       or closed_dt >= current_timestamp
                                  )
                                  then true
                             else false
                        end                     as active_yn           : Boolean,
                        modifiedAt,
                        modifiedBy
               from common_org_map_bix
          );
