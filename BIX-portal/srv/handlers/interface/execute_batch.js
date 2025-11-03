const insert_if_log = require('./function/insert_if_log');
const get_if_ver = require('./function/get_if_ver');

module.exports = (srv) => {
    srv.on('execute_batch', async (req) => {

        /**
         * job_name : 실행하려는 job_name
         * procedure_name : 실행하려는 특정 프로시저명 (optional)
         * weekly : 주간 배치에서 사용하는 파라미터를 담은 객체
         */
        const { year, month, job_name, procedure_name, weekly, direct_yn } = req.data;

        /**
         * 메인 트랜젝션
         */
        const db = await cds.connect.to('db');
        const tx_main = cds.tx();

        /**
         * 서비스 및 엔티티 설정
         */
        const interface_srv = await cds.connect.to('InterfaceService');
        const common_interface_schedule = db.entities('common').interface_schedule;
        const common_interface_log = db.entities('common').interface_log;

        // 반환 객체
        const oReturn = {};
        let ver_info;

        try {
            // job_name을 기반으로 실행 주기 반환
            const if_schedule = await SELECT.one.from(common_interface_schedule)
                .columns('job_id', 'schedule_id', 'period')
                .where({ job_name: job_name });

            // 스케쥴이 없을 때
            if (!if_schedule) throw new Error("스케쥴 정보가 없습니다.");

            // 실행 주기에 따른 action 실행
            if (if_schedule.period === "monthly") { // 월간
                // 배치 실행조건 연월값으로 버전정보 조회
                ver_info = await get_if_ver(year, month);

                await interface_srv.execute_monthly_batch({ ver_info: ver_info, job_name: job_name, procedure_name: procedure_name });

                // 유예 시간 (10초)
                await new Promise(resolve => setTimeout(resolve, 10000));

                // 실행한 스케쥴에 대해서 interface_schedule에 정보 업데이트
                if (!direct_yn) await interface_srv.refresh_job({ jobId: if_schedule.job_id, scheduleId: if_schedule.schedule_id });
            } else if (if_schedule.period === "weekly") {   // 주간
                await interface_srv.execute_weekly_batch({ job_name: job_name, weekly: weekly });
            } else if (if_schedule.period === "custom") {   // 비주기
                // await interface_srv.execute_custom_batch({ ver: ver, job_name: job_name, procedure_name: procedure_name });
            }

            oReturn.status = "ok";
            oReturn.message = "Interface Batch Success!";
            return oReturn;
        } catch (oError) {
            if (ver_info?.ver) {
                await tx_main.run(
                    UPDATE(common_interface_log).set({ current_yn: false })
                        .where({ ver: ver_info?.ver, if_step: job_name, source: job_name, table_name: job_name })
                );
                await tx_main.commit();

                insert_if_log(ver_info?.ver, job_name, job_name, job_name, '', false, null, null);
            }

            throw new Error(oError.message);
        }
    })
}