const cdsQl = require("@sap/cds/lib/ql/cds-ql");

module.exports = (srv) => {
    srv.on('execute_expense_co_batch', async (req) => {

        const { year, month } = req.data;
        const db = await cds.connect.to('db');
        const tx = cds.tx(req);

        const common_version = db.entities('common').version;

        try {
            let ver = '';

            const ver_no = await SELECT.one.columns('ver').from(common_version).where({ tag: { in: ['C', 'P', 'N'] }, year: year, month: month });

            if (!ver_no) {
                // 해당 연월에 해당하는 버전 정보가 없을 경우, 해당 연월의 버전코드 값을 사용
                const new_ver = `P${year}${month}01`;
                const _ver = await SELECT.one.columns('ver').from(common_version).where({ ver: new_ver });

                // 사용하려는 버전코드가 DB에 존재할 경우 에러처리
                if (_ver) throw new Error(`${_ver} <- 버전 데이터 중복확인`);

                ver = new_ver;
            } else {
                ver = ver_no.ver;
            }

            await tx.run(`CALL P_IF_SGA_EXPENSE_CO_ERP_TRSF( VER => '${ver}', O_RESULT => ? )`)
                .then(res => {
                    if (res.O_RESULT.find(o => o.RESULT_CODE === 'NG')) {
                        throw new Error(res.O_RESULT.find(o => o.RESULT_CODE === 'NG').SQL_ERROR_MESSAGE);
                    }
                })
                .catch(err => {
                    throw new Error(err);
                });

            let oReturn = {
                code: "ok",
                message: "Interface Batch Success!"
            }

            return oReturn;
        } catch (e) {
            return { code: "error", message: e.message };
        }
    })
}
