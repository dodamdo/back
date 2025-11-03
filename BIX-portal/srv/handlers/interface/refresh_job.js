const SELECT = require("@sap/cds/lib/ql/SELECT");

module.exports = (srv) => {
    srv.on('refresh_job', async (req) => {
        const { jobId, scheduleId } = req.data;

        // Return 객체
        const oReturn = {
            status: "",
            message: ""
        }

        // 파라미터 없으면 오류
        if (!jobId || !scheduleId) throw new Error("필수 파라미터가 입력되지 않았습니다.");

        // 서버에 따른 SRV 서비스 URL 변경
        // const services = xsenv.getServices({ "hana": { "name": "db" } });
        let sHostName = "https://skcc-prd-skerp1-bix-bix-portal-srv.cfapps.ap12.hana.ondemand.com"; // 운영 서버
        if (process.env.NODE_ENV !== 'production') {
            sHostName = "https://skcc-dev-skerp1-bix-bix-portal-srv.cfapps.ap12.hana.ondemand.com"; // 로컬 및 개발 서버
        }

        try {
            const db = await cds.connect.to('db');
            const tx = cds.tx();
            const interface_srv = await cds.connect.to('InterfaceService');

            // jobId를 기준으로 스케쥴 정보 반환
            const aSchedule = await interface_srv.get_job_schedule({ jobId: jobId });
            if (aSchedule.length === 0) throw new Error("스케쥴이 존재하지 않습니다.");

            // 선택한 스케쥴 반환
            let oSchedule = aSchedule.find(oSchedule => oSchedule.scheduleId === scheduleId);
            if (oSchedule.active === false) {
                var oUtcRunAt = null;   // active가 false면 null로 변경
            } else {
                var oUtcRunAt = new Date(new Date(oSchedule?.nextRunAt)?.getTime() + 9 * 60 * 60 * 1000)?.toJSON()?.replace("T", " ")?.split(".")[0];   // 서버 시간을 한국 시간(UTC+9)로 변경
            }

            // job이 HANA DB에 있는지 확인
            const common_interface_schedule = db.entities('common').interface_schedule;
            let oJob = await tx.run(SELECT.one.from(common_interface_schedule).where({ job_id: jobId }));
            if (!oJob) throw new Error("HANA DB에 Job이 없습니다.");

            // 선택한 스케쥴을 기준으로 interface_schedule 업데이트
            await tx.run(UPDATE(common_interface_schedule)
                .set({ schedule_id: scheduleId, next_run_at: oSchedule?.nextRunAt ? oUtcRunAt : null })
                .where({ job_id: jobId }));
            await tx.commit();

            oReturn.status = "success";
            oReturn.message = "Refresh Success!";
        } catch (oError) {
            oReturn.status = "error";
            oReturn.message = oError.message;
        }

        return oReturn;
    });
}