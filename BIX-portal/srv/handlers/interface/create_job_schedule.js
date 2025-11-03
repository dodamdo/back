const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const get_job_access_token = require('./function/get_job_access_token');

module.exports = (srv) => {
    srv.on('create_job_schedule', async (req) => {
        const { schedule, refresh = false } = req.data;

        // 스케쥴 생성
        let oReturn = {};
        try {
            // const { schedule } = req.data;
            if (!schedule) throw new Error("입력값 없음");
            if (!schedule.active) schedule.active = false

            const jobId = schedule.jobId;
            if (!jobId || jobId === '') throw new Error("필수값 누락");

            const jobInfo = await get_job_access_token();
            const accessToken = jobInfo.token;
            const jobService = jobInfo.service;

            await executeHttpRequest(
                { url: `${jobService.jobscheduler?.url}` },
                {
                    method: 'post',
                    url: `/scheduler/jobs/${jobId}/schedules`,
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'Cache-Control': 'no-cache'
                    },
                    data: schedule
                },
                {
                    fetchCsrfToken: true
                }
            ).then(async(oResult) => {
                // 생성된 job과 schedule
                const oSchedule = oResult?.data;
                
                // refresh가 true이고 schedule이 존재할 때
                if (refresh && oSchedule) {
                    // 유예 시간
                    await new Promise(resolve => setTimeout(resolve, 10000));
                    
                    // job 정보를 HANA DB와 동기화
                    const interface_srv = await cds.connect.to('InterfaceService');
                    let oResponse = await interface_srv.refresh_job({ jobId: String(oSchedule.jobId), scheduleId: oSchedule.scheduleId });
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
    })
}