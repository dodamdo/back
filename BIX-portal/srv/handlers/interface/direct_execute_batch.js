const get_if_ver = require('./function/get_if_ver');

module.exports = (srv) => {
    srv.on('direct_execute_batch', async (req) => {
        // 파라미터
        const { year, month, job_name, procedure_name, weekly } = req.data;

        // 반환값(Return)
        const oReturn = {
            code: "",
            message: ""
        }

        let ver_info;

        try {
            // 서비스
            const db = await cds.connect.to('db');
            const interface_srv = await cds.connect.to('InterfaceService');

            // 파라미터 버전 유효성 검사
            // 배치 실행조건 연월값으로 버전정보 조회
            ver_info = await get_if_ver(year, month);
            // 요청연월에 버전정보가 없을경우(배치실행이 불가능한 조건일 경우) 에러처리
            if (!ver_info.ver) throw new Error('배치실행 가능한 연월조건이 아닙니다');

            // 코드 관리의 배치 실행 시간 반환
            const common_code_header = db.entities('common').code_header;
            const code_batch_header = await SELECT.one.from(common_code_header).where({ category: 'batch_time' });
            if (!code_batch_header) throw new Error('배치 코드가 존재하지 않습니다.');

            // 배치 실행 시작 시간(시, 분)에 대한 코드 반환
            const common_code_item = db.entities('common').code_item;
            const code_batch_item = await SELECT.from(common_code_item).where({ header_ID: code_batch_header.ID });
            if (!code_batch_item) throw new Error('배치 코드가 존재하지 않습니다.');

            // 코드 관리에 저장된 배치 실행 시간, 분 반환
            const execution_hour = code_batch_item.find(item => item.value === "hour")?.name;
            const execution_minute = code_batch_item.find(item => item.value === "minute")?.name;
            if (!execution_hour || !execution_minute) throw new Error('배치 코드가 존재하지 않습니다.');

            // 실행하려는 Job 정보
            const common_interface_schedule = db.entities('common').interface_schedule;
            const schedule_info = await SELECT.one.from(common_interface_schedule).where({ job_name: job_name });
            if (!schedule_info) {
                throw new Error('존재하지 않는 Job입니다.');
            }

            // execute_batch 실행
            const call_batch = await interface_srv.execute_batch({
                year: year,
                month: month,
                job_name: job_name,
                procedure_name: procedure_name,
                weekly: weekly,
                direct_yn: true
            });
            if (call_batch.status !== 'ok') {
                throw new Error(call_batch.message);
            }

            oReturn.status = "ok";
            oReturn.message = `${job_name} 배치 실행 완료!`;

            return oReturn;
        } catch (oError) {
            throw new Error(oError.message);
        }
    })
}