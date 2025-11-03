using common.org_full_level_view as common_org_full_level_view from './org_full_level_view';
using common.project as common_project from '../project';
using common.project_master_map as common_project_master_map from '../project_master_map';

namespace common;

view project_master_map_view as
    select
        key prj.prj_no,
            prj.prj_nm,
            bd.dgtr_task_cd,
            bd.prj_tp_cd,
            prj.bd_n1_cd,
            case
                bd.bd_n2_cd
                when null
                     then prj.bd_n2_cd
                else bd.bd_n2_cd
            end as bd_n2_cd : String(20),
            case
                bd.bd_n3_cd
                when null
                     then prj.bd_n3_cd
                else bd.bd_n3_cd
            end as bd_n3_cd : String(20),
            bd.bd_n4_cd,
            bd.bd_n5_cd,
            bd.bd_n6_cd,
            org.*,
            bd.createdAt,
            bd.createdBy,
            bd.modifiedAt,
            bd.modifiedBy
    from common_project as prj
    left join common_project_master_map as bd
        on prj.prj_no = bd.prj_no
    left join common_org_full_level_view as org
        on prj.sale_ccorg_cd = org.org_ccorg_cd
        and org.org_tag = 'C'        
    where
        (
                ver_detail.tag =  'C'
            and prj.if_source  <> 'PLATFORM'
        )
        or (
                ver_detail.tag in (
                'C', 'Y'
            )
            and prj.if_source  =  'PLATFORM'
        );
