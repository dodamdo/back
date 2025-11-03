// using sga.view from '../../../db/cds/sga/_sga_view';
using from '../../../db/cds/rsp/org_mm';
using from '../../../db/cds/rsp/view/org_mm_view';
using common.annual_target_temp_view from '../../../db/cds/common/view/target_view';


@impl    : 'srv/handlers/rsp/rsp_handler.js' // api 구현 코드위치
@path    : '/odata/v4/rsp-api'
@requires: 'authenticated-user'
@cds.server.body_parser.limit: '1000mb' // body 요청 사이즈 제한 증가
service RspService {
    
}
