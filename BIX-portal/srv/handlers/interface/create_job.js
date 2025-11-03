const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const get_job_access_token = require('./function/get_job_access_token');
const xsenv = require('@sap/xsenv');

module.exports = (srv) => {
    srv.on('create_job', async (req) => {
        const { job, schedule, refresh = false } = req.data;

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

            await executeHttpRequest(
                { url: `${jobService.jobscheduler?.url}` },
                {
                    method: 'post',
                    url: `/scheduler/jobs`,
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'Cache-Control': 'no-cache'
                    },
                    data: {
                        name: job.name,
                        description: job.description,
                        action: `${sHostName}/odata/v4/interface/execute_batch`,
                        active: true,
                        // active: job.active,
                        httpMethod: "POST",
                        schedules: [
                            {
                                description: "closing",
                                type: schedule.type,
                                active: schedule.active,
                                time: schedule.time,
                                cron: schedule.cron,
                                data: JSON.stringify({ job_name: job.name })
                            }
                        ],
                    }
                },
                {
                    fetchCsrfToken: true
                }
            ).then(async (oResult) => {
                // 생성된 job과 schedule
                const oJob = oResult.data;
                const oSchedule = oJob?.schedules?.[0];

                const jobId = String(oJob._id);
                const scheduleId = String(oSchedule.scheduleId);

                // refresh가 true이고 schedule이 존재할 때
                if (refresh && oSchedule) {
                    // 생성된 Job ID를 HANA DB에 반영
                    const db = await cds.connect.to('db');
                    const common_interface_schedule = db.entities('common').interface_schedule;
                    const tx = cds.tx();
                    await tx.run(UPDATE(common_interface_schedule)
                        .set({ job_id: jobId, schedule_id: scheduleId })
                        .where({ job_name: oJob.name }));
                    await tx.commit();

                    // 유예 시간
                    await new Promise(resolve => setTimeout(resolve, 10000));

                    // job 정보를 HANA DB와 동기화
                    const interface_srv = await cds.connect.to('InterfaceService');
                    let oResponse = await interface_srv.refresh_job({ jobId: jobId, scheduleId: scheduleId });
                    if (oResponse.status === "error") throw new Error(oResponse.message);
                }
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