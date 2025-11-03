using pl.wideview_view as pl_wideview_view from '../../pl/view/wideview_view';
using rsp.org_total_labor as rsp_org_total_labor from '../../rsp/org_total_labor';
using sga.expense as sga_expense from '../../sga/expense';
using sga.investment as sga_investment from '../../sga/investment';

namespace common;

view org_close_list_view as
                select
                        key ccorg_cd,
                            string_agg(
                                    source, ','
                            ) as source : String(100)
                from (
                        select distinct
                                sale_ccorg_cd as ccorg_cd,
                                'pl_sale'     as source
                        from pl_wideview_view
                        where
                                    lv1_ccorg_cd  is     null
                                and sale_ccorg_cd is not null
                                and sale_ccorg_cd <>     ''
                union
                        select distinct
                                rodr_ccorg_cd as ccorg_cd,
                                'pl_rodr'     as source
                        from pl_wideview_view
                        where
                                    rodr_lv1_ccorg_cd is     null
                                and rodr_ccorg_cd     is not null
                                and rodr_ccorg_cd     <>     ''
                union
                        select distinct
                                ccorg_cd,
                                'org_total' as source
                        from rsp_org_total_labor
                        where
                                    org_detail.org_ccorg_cd is null
                                and ver_detail.tag          in (
                                        'C', 'Y', 'P'
                                )
                union
                        select distinct
                                ccorg_cd,
                                'expense' as source
                        from sga_expense
                        where
                                    org_detail.org_ccorg_cd is null
                                and ver_detail.tag          in (
                                        'C', 'Y', 'P'
                                )
                union
                        select distinct
                                ccorg_cd,
                                'invest' as source
                        from sga_investment
                        where
                                    org_detail.org_ccorg_cd is null
                                and ver_detail.tag          in (
                                        'C', 'Y', 'P'
                                )
                )
                group by
                        ccorg_cd;
