const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const get_job_access_token = require('./function/get_job_access_token');

module.exports = (srv) => {
    srv.on('get_job_schedule', async (req) => {
        let { jobId, jobName } = req.data;

        // Return 객체
        const oReturn = {
            code: "",
            message: ""
        }

        // 최종 반환 스케쥴 배열
        let aJob, aResult = [];

        try {
            // jobId가 없고, jobName이 있을 때 jobId 반환
            if (!jobId && jobName) {
                const interface_srv = await cds.connect.to('InterfaceService');
                let job_list = await interface_srv.get_job_list();
                let job = job_list.find(job => job.name === jobName);
                if (!job) {
                    throw new Error('존재하지 않는 Job입니다.');
                }

                jobId = job.jobId;
            }

            const jobInfo = await get_job_access_token();
            const accessToken = jobInfo.token;
            const jobService = jobInfo.service;

            // 스케쥴을 불러오는 function
            const getSchedule = async (_jobId) => {
                await executeHttpRequest(
                    { url: `${jobService.jobscheduler?.url}` },
                    {
                        method: 'get',
                        url: `/scheduler/jobs/${_jobId}/schedules`,
                        headers: {
                            'Authorization': `Bearer ${accessToken}`,
                            'Cache-Control': 'no-cache'
                        }
                    },
                    {
                        fetchCsrfToken: true
                    }
                ).then(res => {
                    let schedules = res.data.results;
                    /**
                     * jobId 응답 정보 추가
                     */
                    for (const schedule of schedules) {
                        schedule['jobId'] = _jobId;
                    }
                    aResult.push(...schedules);
                }).catch(oError => {
                    let oResponse = oError.response.data;
                    throw new Error(oResponse.message);
                });
            }

            // jobId가 없을 때는 전체 job에 대한 스케쥴 반환
            if (!jobId) {
                await executeHttpRequest(
                    { url: `${jobService.jobscheduler?.url}` },
                    {
                        method: 'get',
                        url: '/scheduler/jobs',
                        headers: {
                            'Authorization': `Bearer ${accessToken}`,
                            'Cache-Control': 'no-cache'
                        }
                    },
                    {
                        fetchCsrfToken: false
                    }
                ).then(res => {
                    aJob = res.data.results;
                }).catch(oError => {
                    let oResponse = oError.response.data;
                    throw new Error(oResponse.message);
                });

                for (const job of aJob) {
                    await getSchedule(job.jobId);
                };
            } else {    // jobId가 있을 때는 해당 job에 대한 스케쥴만 반환
                await getSchedule(jobId);
            }

            return aResult;
        } catch {
            oReturn.status = "error";
            oReturn.message = oError.message;
            // 오류일 때 빈 배열 반환
            return [];
        }
    });
}