using {managed} from '@sap/cds/common';

namespace common;

entity project_tc_map : managed {
    key prj_no        : String(20);
        rodr_ccorg_cd : String(8);
};
