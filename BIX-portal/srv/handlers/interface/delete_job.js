const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const get_job_access_token = require('./function/get_job_access_token');
const SELECT = require('@sap/cds/lib/ql/SELECT');

module.exports = (srv) => {
    srv.on('delete_job', async (req) => {
        const { job } = req.data;

        // Job ID가 존재하지 않을 때 Return
        if (!job.jobId) throw new Error("삭제할 Job이 존재하지 않습니다.");

        // 서버에 따른 SRV 서비스 URL 변경
        // const services = xsenv.getServices({ "hana": { "name": "db" } });
        let sHostName = "https://skcc-prd-skerp1-bix-bix-portal-srv.cfapps.ap12.hana.ondemand.com"; // 운영 서버
        if (process.env.NODE_ENV !== 'production') {
            sHostName = "https://skcc-dev-skerp1-bix-bix-portal-srv.cfapps.ap12.hana.ondemand.com"; // 로컬 및 개발 서버
        }

        // Return 객체
        let oReturn = {};

        try {
            const jobInfo = await get_job_access_token();
            const accessToken = jobInfo.token;
            const jobService = jobInfo.service;

            await executeHttpRequest(
                { url: `${jobService.jobscheduler?.url}` },
                {
                    method: 'delete',
                    url: `/scheduler/jobs/${job.jobId}`,
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'Cache-Control': 'no-cache'
                    }
                },
                {
                    fetchCsrfToken: true
                }
            ).then(async (oResponse) => {
                // DB에 삭제한 job이 있으면 삭제
                const tx = cds.tx();
                const db = await cds.connect.to('db');
                const common_interface_schedule = db.entities('common').interface_schedule;
                await tx.run(DELETE(common_interface_schedule).where({ job_id: job.jobId }));
                await tx.commit();

                oReturn.status = oResponse.status;
                oReturn.message = oResponse.statusText;
            }).catch(oError => {
                let oResponse = oError.response.data;
                throw new Error(oResponse.message);
            });
        } catch (oError) {
            oReturn.status = "error";
            oReturn.message = oError.message;
        }

        return oReturn;
    });
}