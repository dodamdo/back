const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const get_job_access_token = require('./function/get_job_access_token');


module.exports = (srv) => {
    srv.on('update_job_schedule', async (req) => {
        const { schedule, refresh = false } = req.data;

        // Return 객체
        const oReturn = {
            status: "",
            message: ""
        }

        try {
            if (!schedule) throw new Error("스케쥴 입력값 없음");

            const jobId = schedule.jobId;
            const scheduleId = schedule.scheduleId;

            if (!jobId || !scheduleId || jobId === '' || !scheduleId === '') throw new Error("필수값이 누락되었습니다.");

            const jobInfo = await get_job_access_token();
            const accessToken = jobInfo.token;
            const jobService = jobInfo.service;

            await executeHttpRequest(
                { url: `${jobService.jobscheduler?.url}` },
                {
                    method: 'put',
                    url: `/scheduler/jobs/${jobId}/schedules/${scheduleId}`,
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'Cache-Control': 'no-cache'
                    },
                    data: schedule
                },
                {
                    fetchCsrfToken: true
                }
            ).then(async (oResult) => {
                let oSchedule = oResult.data;

                if (refresh === true) {
                    // 유예 시간
                    await new Promise(resolve => setTimeout(resolve, 10000));

                    // job 정보를 HANA DB와 동기화
                    const interface_srv = await cds.connect.to('InterfaceService');
                    let oResponse = await interface_srv.refresh_job({ jobId: jobId, scheduleId: oSchedule.scheduleId });
                    if (oResponse.status === "error") throw new Error("동기화 작업에 실패했습니다.");
                }

                oReturn.status = oResult.status;
                oReturn.message = oResult.statusText;
                oReturn.data = oResult.data;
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