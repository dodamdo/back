const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const get_job_access_token = require('./function/get_job_access_token');

module.exports = (srv) => {
    srv.on('update_job', async (req) => {
        const { job } = req.data;

        // 서버에 따른 SRV 서비스 URL 변경
        // const services = xsenv.getServices({ "hana": { "name": "db" } });
        let sHostName = "https://skcc-prd-skerp1-bix-bix-portal-srv.cfapps.ap12.hana.ondemand.com"; // 운영 서버
        if (process.env.NODE_ENV !== 'production') {
            sHostName = "https://skcc-dev-skerp1-bix-bix-portal-srv.cfapps.ap12.hana.ondemand.com"; // 로컬 및 개발 서버
        }

        // 반환 객체
        let oReturn = {};
        try {
            const jobInfo = await get_job_access_token();
            const accessToken = jobInfo.token;
            const jobService = jobInfo.service;

            // job 수정
            await executeHttpRequest(
                { url: `${jobService.jobscheduler?.url}` },
                {
                    method: 'put',
                    url: `/scheduler/jobs/${job.jobId}`,
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'Cache-Control': 'no-cache'
                    },
                    data: {
                        name: job.name,
                        description: job.description,
                        // action: `${sHostName}/odata/v4/interface/execute_batch`,
                        active: job.active,
                    }
                },
                {
                    fetchCsrfToken: true
                }
            ).then(async (oResult) => {
                // 수정된 job
                const oJob = oResult.data;

                oReturn.status = oResult.status;
                oReturn.message = oResult.statusText;
                oReturn.data = oJob;
            }).catch(oError => {
                let oResponse = oError?.response?.data;
                throw new Error(oResponse?.message || oError.message);
            });
        } catch (oError) {
            oReturn.status = "error";
            oReturn.message = oError.message;
        }

        return oReturn;
    });
}