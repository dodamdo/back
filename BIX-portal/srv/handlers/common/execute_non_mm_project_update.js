const cdsQl = require("@sap/cds/lib/ql/cds-ql");

module.exports = (srv) => {
    srv.on('execute_non_mm_project_update', async (req) => {

        const tx = cds.tx(req);

        try {

            await tx.run(`CALL P_IF_COMMON_NON_MM_PROJECT_BIX( VER => 'BIX', O_RESULT => ? )`)
                .then(res => {
                    if (res.O_RESULT.find(o => o.RESULT_CODE === 'NG')) {
                        throw new Error(res.O_RESULT.find(o => o.RESULT_CODE === 'NG'));
                    }
                })
                .catch(err => {
                    throw new Error(err);
                });

            let oReturn = {
                code: "ok",
                message: "Non-mm prj update finished"
            }

            return oReturn;
        } catch (e) {
            return { code: "error", message: e.message };
        }
    })
}
