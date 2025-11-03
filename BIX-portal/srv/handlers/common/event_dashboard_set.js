const { UPDATE } = require("@sap/cds/lib/ql/cds-ql");

module.exports = (srv) => {
    srv.before('UPDATE', "dashboard_list", async (req) => {
        // cds 모듈을 통한 DB 커넥트
        const db = await cds.connect.to('db');

        // function 입력 파라미터
        const {use_yn} = req.data;
        /**
         * dashboard.dashboard_list [대시보드 정보]
         * 대시보드 테이블
         */
        const dashboard_list = db.entities('common').dashboard_list;
        if (use_yn) {
            await UPDATE(dashboard_list).set({use_yn : false})
        }
    });
}