using common.org_conversion as common_org_conversion from '../org_conversion';
using common.version as common_version from '../version';
using common.org as common_org from '../org';

using common.commitment_item_view as common_commitment_item_view from '../../common/view/commitment_item_view';
using sga.expense_convertion_target_view as sga_expense_convertion_target_view from '../../sga/view/expense_convertion_target_view';
using sga.investment_convertion_target_view as sga_investment_convertion_target_view from '../../sga/view/investment_convertion_target_view';
using rsp.org_total_labor_convertion_target_view as rsp_org_total_labor_convertion_target_view from '../../rsp/view/org_total_labor_convertion_target_view';
using rsp.org_b_labor_convertion_target_view as rsp_org_b_labor_convertion_target_view from '../../rsp/view/org_b_labor_convertion_target_view';

namespace common;

view org_conversion_list_view as
    select from (
        select distinct
            ver_detail.year,
            ver_detail.month,
            ver_detail.ver
        from common_org
        where
                Convert_org.id is null
            // and ver_detail.tag <> 'C'
            and ver_detail.ver <  (
                select ver from common_version
                where
                    tag = 'C'
                limit 1
            )
    ) {
        key ver,
            year,
            month
    }

view org_conversion_count_view as
    select
        (
            select count( * ) from sga_expense_convertion_target_view
        ) as exp_count,
        (
            select count( * ) from sga_investment_convertion_target_view
        ) as invest_count,
        (
            select count( * ) from rsp_org_total_labor_convertion_target_view
        ) as org_total_count,
        (
            select count( * ) from rsp_org_b_labor_convertion_target_view
        ) as org_bill_count
    from common_version
    where
        tag in ('C');

view org_conversion_table_view as
    select from (
        select
            org_conversion.ID,
            org_conversion.origin_ccorg_cd,
            org_conversion.origin_org_name,
            org_conversion.convert_ccorg_cd,
            org_conversion.convert_org_name,
            org_conversion.convert_std_dt,
            org_conversion.convert_end_dt,
            org_conversion.memo,
            org_conversion.delete_yn,
            org_conversion.createdAt,
            org_conversion.createdBy,
            org_conversion.modifiedAt,
            org_conversion.modifiedBy,
            org_conversion.convert_tp,
            org_conversion.commitment_item,
            commitment_item.description as commitment_item_description,
            org_conversion.ratio,
            org_conversion.ratio * 100  as ratio_int
        from common_org_conversion as org_conversion
        left join common_commitment_item_view as commitment_item
            on  org_conversion.commitment_item = commitment_item.commitment_item
            and commitment_item.tag            = 'C'
        where
            org_conversion.delete_yn = false
    ) {
        key ID,
            origin_ccorg_cd,
            origin_org_name,
            convert_ccorg_cd,
            convert_org_name,
            convert_std_dt,
            convert_end_dt,
            memo,
            delete_yn,
            commitment_item,
            commitment_item_description,
            ratio,
            ratio_int : Integer,
            convert_tp,
            createdAt,
            createdBy,
            modifiedAt,
            modifiedBy
    }

view org_conversion_view as
    select
        *,
        case
            when convert_tp = 'all'
                 and row_number() over(partition by origin_ccorg_cd, convert_ccorg_cd order by case
                                                                                                   when convert_tp = 'labor'
                                                                                                        then 0
                                                                                                   when convert_tp = 'all'
                                                                                                        then 1
                                                                                                   else 2
                                                                                               end) = 1
                 then all_ratio
            else labor_ratio
        end as labor_ratio  : Decimal(5, 2),
        case
            when convert_tp = 'all'
                 and row_number() over(partition by origin_ccorg_cd, convert_ccorg_cd order by case
                                                                                                   when convert_tp = 'exp'
                                                                                                        then 0
                                                                                                   when convert_tp = 'all'
                                                                                                        then 1
                                                                                                   else 2
                                                                                               end) = 1
                 then all_ratio
            else exp_ratio
        end as exp_ratio    : Decimal(5, 2),
        case
            when convert_tp = 'all'
                 and row_number() over(partition by origin_ccorg_cd, convert_ccorg_cd order by case
                                                                                                   when convert_tp = 'invest'
                                                                                                        then 0
                                                                                                   when convert_tp = 'all'
                                                                                                        then 1
                                                                                                   else 2
                                                                                               end) = 1
                 then all_ratio
            else invest_ratio
        end as invest_ratio : Decimal(5, 2)
    from org_conversion_edit_view
    where
               active_yn        = true
        and    duple_check_yn   = false
        and (
               all_ratio_sum    = 0
            or all_ratio_sum    = 1
        )
        and (
               labor_ratio_sum  = 0
            or labor_ratio_sum  = 1
        )
        and (
               exp_ratio_sum    = 0
            or exp_ratio_sum    = 1
        )
        and (
               invest_ratio_sum = 0
            or invest_ratio_sum = 1
        );


view org_conversion_edit_view as
    select
        ID,
        modifiedAt,
        modifiedBy,
        convert_std_dt,
        convert_end_dt,
        origin_ccorg_cd,
        origin_org_name,
        convert_ccorg_cd,
        convert_org_name,
        convert_tp,
        commitment_item,
        ratio,
        memo,
        convert_org_detail.*,
        case
            when convert_tp in ('all')
                 then ratio
            else 0
        end                                                                                                    as all_ratio        : Decimal(5, 2),
        case
            when convert_tp in ('labor')
                 then ratio
            else 0
        end                                                                                                    as labor_ratio      : Decimal(5, 2),
        case
            when convert_tp in ('exp')
                 then ratio
            else 0
        end                                                                                                    as exp_ratio        : Decimal(5, 2),
        case
            when convert_tp in ('invest')
                 then ratio
            else 0
        end                                                                                                    as invest_ratio     : Decimal(5, 2),
        case
            when max(case
                         when convert_std_dt <= to_varchar(
                                  current_date, 'YYYYMMDD'
                              )
                              then convert_std_dt
                     end) over(partition by origin_ccorg_cd, convert_tp order by origin_ccorg_cd, convert_tp) = convert_std_dt
                 and convert_end_dt >= to_varchar(
                     current_date, 'YYYYMMDD'
                 )
                 and delete_yn = false
                 then true
            else false
        end                                                                                                    as active_yn        : Boolean,
        case
            when count( * ) over(partition by origin_ccorg_cd, convert_ccorg_cd, commitment_item, convert_tp) > 1
                 then true
            else false
        end                                                                                                    as duple_check_yn   : Boolean,
        sum(case
                when convert_tp in ('all')
                     then ratio
                else 0
            end) over(partition by origin_ccorg_cd, commitment_item order by origin_ccorg_cd, commitment_item) as all_ratio_sum    : Decimal(5, 2),
        sum(case
                when convert_tp in ('labor')
                     then ratio
                else 0
            end) over(partition by origin_ccorg_cd, commitment_item order by origin_ccorg_cd, commitment_item) as labor_ratio_sum  : Decimal(5, 2),
        sum(case
                when convert_tp in ('exp')
                     then ratio
                else 0
            end) over(partition by origin_ccorg_cd, commitment_item order by origin_ccorg_cd, commitment_item) as exp_ratio_sum    : Decimal(5, 2),
        sum(case
                when convert_tp in ('invest')
                     then ratio
                else 0
            end) over(partition by origin_ccorg_cd, commitment_item order by origin_ccorg_cd, commitment_item) as invest_ratio_sum : Decimal(5, 2)
    from common_org_conversion
    where
        delete_yn = false;
