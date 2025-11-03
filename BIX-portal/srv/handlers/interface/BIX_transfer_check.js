const { handle_crud } = require("@sap/cds/srv/app-service");

module.exports = (srv) => {
    srv.on('BIX_transfer_check', async (req) => {
        const { I_CODE } = req.data;

        try {
            /* I_CODE String(100) -> 즉시 실행
            // 일괄전송 01
            // 수주매출 02
            // 인건비   03 
            // 경비     04
            // 투자     05
            */

            // 한국 시간
            const now = new Date();
            const now_kr = new Date(now.toLocaleString("en-US", {
                timeZone: "Asia/Seoul",
            }));

            // I_CODE에 따른 실행할 job_name 및 procedure_name
            const job_name = "bix_erp"; // bix_erp 고정
            let procedure_name = ""
            if (I_CODE === "02") {
                procedure_name = "P_IF_PL_WIDEVIEW_ERP_RCV";
            } else if (I_CODE === "03") {
                procedure_name = "P_IF_RSP_ORG_TOTAL_LABOR_ERP_RCV";
            } else if (I_CODE === "04") {
                procedure_name = "P_IF_SGA_INVESTMENT_ERP_RCV";
            } else if (I_CODE === "05") {
                procedure_name = "P_IF_SGA_EXPENSE_ERP_RCV";
            }

            // 즉시 실행을 위한 direct_execute_batch 실행
            const db = await cds.connect.to('db');
            const interface_srv = await cds.connect.to('InterfaceService');
            await interface_srv.direct_execute_batch({
                year: String(now_kr.getFullYear()),
                month: String(now_kr.getMonth() + 1).padStart(2, "0"),
                job_name: job_name,
                procedure_name: procedure_name
            });

            return {
                O_RTCD: 'S',
                O_MESSAGE: `Your Input is [ ${I_CODE} ] - Connection Test OK`
            };
        } catch (oError) {
            throw new Error(oError.message);
        }
    })
}
