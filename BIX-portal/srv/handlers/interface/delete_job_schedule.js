const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const get_job_access_token = require('./function/get_job_access_token');

module.exports = (srv) => {
    srv.on('delete_job_schedule', async (req) => {

        const { jobId, scheduleId } = req.data;

        let oReturn = {};

        const jobInfo = await get_job_access_token();
        const accessToken = jobInfo.token;
        const jobService = jobInfo.service;

        try {
            await executeHttpRequest(
                { url: `${jobService.jobscheduler?.url}` },
                {
                    method: 'delete',
                    url: `/scheduler/jobs/${jobId}/schedules/${scheduleId}`,
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'Cache-Control': 'no-cache'
                    }
                },
                {
                    fetchCsrfToken: false
                }
            ).then(async (oResponse) => {
                // DB에 삭제한 스케쥴이 있으면 삭제 특정 필드 null값으로 변경
                const tx = cds.tx();
                const db = await cds.connect.to('db');
                const common_interface_schedule = db.entities('common').interface_schedule;
                await tx.run(UPDATE(common_interface_schedule)
                    .set({ schedule_id: null, next_run_at: null })
                    .where({ schedule_id: scheduleId }));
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