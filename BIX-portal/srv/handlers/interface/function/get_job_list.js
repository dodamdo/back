const { executeHttpRequest } = require('@sap-cloud-sdk/http-client');
const get_job_access_token = require('./get_job_access_token');

module.exports = async function () {

    let result;
    const jobInfo = await get_job_access_token();
    const accessToken = jobInfo.token;
    const jobService = jobInfo.service;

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
        result = res.data.results;
    }).catch(err => {
        result = {
            status: err.status,
            message: err.message
        }
    });

    return result;
};