const cds = require('@sap/cds');
const call_sfdc_pipeline_batch = require('./function/call_sfdc_pipeline_batch');
const get_job_list = require('./function/get_job_list');

module.exports = (srv) => {
    srv.on('execute_weekly_batch', async (req) => {
        const { job_name, weekly } = req.data;

        try {
            const db = await cds.connect.to('db');
            const interface_srv = await cds.connect.to('InterfaceService');

            // 주간 배치 Job 반환
            let aJob = await get_job_list();
            var oJob = aJob.find(oJob => oJob.name === job_name);
            if (!oJob) throw new Error(`${job_name}이 존재하지 않습니다.`);

            // 10분 후에 실행되는 스케줄 반환 (description에 10m이 포함된 스케줄을 가져옴)
            let aSchedule = await interface_srv.get_job_schedule({ jobId: String(oJob.jobId) });
            let oSchedule = aSchedule.find(oSchedule => oSchedule.description.includes("10m"));
            if (!oSchedule) throw new Error(`10m 스케쥴이 존재하지 않습니다.`);

            // 저장된 ver를 프로시저에 전달
            if (weekly?.status === "P" && !!weekly?.ver) {  // status가 P(Pending)일 때는 ver을 넘김
                req.data.ver = weekly.ver;
            }

            // cust_param 전달
            req.data.cust_param = weekly?.cust_param;

            // 주간 배치 실행
            await call_sfdc_pipeline_batch(req).then(async (oResponse) => {
                if (oResponse.status === 'ok') {    // 성공
                    // 스케줄 업데이트 (count : 0)
                    var oUpdateSchedule = {
                        jobId: oSchedule.jobId,
                        scheduleId: oSchedule.scheduleId,
                        data: JSON.stringify({ job_name: job_name, weekly: { count: 0, ver: oResponse.ver_no, status: "S" } }),
                        active: false,
                    }
                    await interface_srv.update_job_schedule({ schedule: oUpdateSchedule });

                    // 선행 작업이 pipeline_weekly인 스케쥴 목록 반환
                    const common_interface_schedule = db.entities('common').interface_schedule;
                    const if_schedule = await SELECT.from(common_interface_schedule)
                        .columns('job_name')
                        .where({ before_step_job_name: "pipeline_weekly" });

                    // 후속 스케쥴 실행
                    if_schedule.forEach(schedule => {
                        interface_srv.execute_batch({ job_name: schedule.job_name });
                    })
                } else {    // 실패
                    if (weekly?.count >= 3) {   // 3회 초과 실패 시
                        // 스케줄 업데이트 (count : 0)
                        var oUpdateSchedule = {
                            jobId: oSchedule.jobId,
                            scheduleId: oSchedule.scheduleId,
                            data: JSON.stringify({ job_name: job_name, weekly: { count: 0, ver: oResponse.ver_no, status: "E" } }),
                            active: false,
                        }
                        await interface_srv.update_job_schedule({ schedule: oUpdateSchedule });

                        // Pending 데이터의 tag를 E로 변경
                        const tx = cds.tx();
                        const common_version_sfdc = db.entities('common').version_sfdc;

                        // version_sfdc 테이블에서 해당 버전에 대한 tag를 E로 변경
                        // await tx.run(UPDATE(common_version_sfdc).set({ tag: 'E' }).where({ ver_sfdc: oResponse.ver_no }));   // P(Pending) -> E(Error)
                        await tx.commit();
                    } else {    // 3회 이하 실패
                        // 스케줄 업데이트 (count : +1)
                        var oUpdateSchedule = {
                            jobId: oSchedule.jobId,
                            scheduleId: oSchedule.scheduleId,
                            data: JSON.stringify({
                                job_name: job_name,
                                weekly: {
                                    count: weekly?.count ? ++weekly.count : 1,
                                    ver: oResponse.ver_no,
                                    status: "P",
                                    cust_param: weekly?.cust_param
                                }
                            }),  // 실패 시 ver 정보를 같이 보냄
                            active: true,
                        }
                        await interface_srv.update_job_schedule({ schedule: oUpdateSchedule });
                    }

                    throw new Error(oResponse.message);
                }
            });
        } catch (oError) {
            throw new Error(oError.message);
        }

        // 반환 객체
        const oReturn = {
            status: "ok",
            message: "Interface Batch Success!"
        };

        return oReturn;
    })
}
