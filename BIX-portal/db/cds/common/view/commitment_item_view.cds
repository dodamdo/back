using common.commitment_item as common_commitment_item from '../../common/commitment_item';

namespace common;

view commitment_item_view as
    select
        *,
        ver_detail.year,
        ver_detail.tag
    from common_commitment_item
    where
        ver_detail.tag in (
            'C', 'P'
        );
