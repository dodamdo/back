const get_job_list = require('./function/get_job_list');

module.exports = (srv) => {
    srv.on('get_job_list', async (req) => {
        // Job 목록 반환
        let result = await get_job_list();

        if (result.status) {    // 호출 실패
            console.log(result.message);
            return [];
        } else {    // 호출 성공
            return result;
        }
    });
}