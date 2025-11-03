module.exports = (srv) => {
    srv.on('execute_account_closing', async (req) => {

        const db = await cds.connect.to('db');
        /**
         * 버전코드 처리 트랜젝션
         */
        const tx_ver = cds.tx();

        const interface_srv = await cds.connect.to('InterfaceService');
        const common_version = db.entities('common').version;
        const common_interface_schedule = db.entities('common').interface_schedule;

        // 코드 관리의 배치 실행 시간 반환
        const common_code_header = db.entities('common').code_header;
        const code_batch_header = await SELECT.one.from(common_code_header).where({ category: 'batch_time' });
        if (!code_batch_header) throw new Error('배치 코드가 존재하지 않습니다.');

        // 배치 실행 시작 시간(시, 분)에 대한 코드 반환
        const common_code_item = db.entities('common').code_item;
        const code_batch_item = await SELECT.from(common_code_item).where({ header_ID: code_batch_header.ID });
        if (!code_batch_item) throw new Error('배치 코드가 존재하지 않습니다.');

        const execution_hour = code_batch_item.find(item => item.value === "hour")?.name;
        const execution_minute = code_batch_item.find(item => item.value === "minute")?.name;
        if (!execution_hour || !execution_minute) throw new Error('배치 코드가 존재하지 않습니다.');

        const now = new Date();
        const now_kr = new Date(now.toLocaleString("en-US", {
            timeZone: "Asia/Seoul",
        }));

        /**
         * 마감월 기준 (호출시점의 전월, 1월 호출 시 작년 12월 호출)
         */
        let _year = (now_kr.getMonth() === 0 ? (now_kr.getFullYear() - 1) : now_kr.getFullYear()).toString();
        let _month = (now_kr.getMonth() === 0 ? 12 : now_kr.getMonth()).toString().padStart(2, '0'); // 인터페이스 시점 직전 월

        const oReturn = {
            code: "",
            message: ""
        }

        let ver_no;

        try {
            // [step-1 버전코드 생성]
            // 이번 달 최신 버전정보 조회
            const ver_info = await SELECT.one.from(common_version)
                .where({ year: _year, month: _month })
                .orderBy('ver desc');

            // 이번 달 최신 버전이 존재 할 경우, [최신 버전 + 1] 신규 버전코드 생성
            if (ver_info) {
                // ver_no = ver_info.ver.substr(0, 7) + (Number(ver_info.ver.slice(7)) + 1).toString().padStart(2, '0');
                ver_no = ver_info.ver;

                // 버전이 있을 때는 tag를 P로 변경
                await tx_ver.run(UPDATE(common_version).set({ tag: 'P' }).where({ year: _year, month: _month }));
            } else {
                ver_no = `P${_year}${_month}01`;

                // 버전이 없을 때는 생성
                await tx_ver.run(INSERT([{
                    if_id: func('SYSUUID')[0], ver: ver_no, year: _year, month: _month, tag: 'P', auto_yn: true
                }]).into(common_version));
            }

            // 버전 저장
            await tx_ver.commit();

            // [step-3 월간 job 목록 조회]
            const job_list = await SELECT.from(common_interface_schedule)
                .where({ use_yn: true, period: 'monthly' });

            /**
             * 현재 시각에서 due_date만큼 더한 날짜를 반환
             * @param {Number} dayToAdd 더할 날짜
             * @returns {String} UTC가 적용된 타임스탬프
             */
            const fnAddDays = function (dayToAdd) {
                const result = new Date(now_kr);

                // day가 0일 때, now로 고정
                if (!dayToAdd) {
                    return "now";
                }

                let count = 0;
                while (count < dayToAdd) {
                    result.setDate(result.getDate() + 1);   // 하루 추가

                    const day = result.getDay();
                    if (day !== 6 && day !== 0) {   // 토요일 및 일요일 제외
                        count++;
                    }
                }

                // 시간은 코드 관리의 execution_hour, execution_minute으로 설정
                result.setHours(execution_hour - 9, execution_minute, 0, 0);  // hour는 UTC 기준

                return new Date(result).toISOString();
            }

            // [step-4 job schedule 실행정보 수정 + activate]
            job_list.forEach(async (job) => {
                // 스케쥴ID 반환 (이름이 closing, type이 one-time)
                let schedule_list = await interface_srv.get_job_schedule({ jobId: job.job_id });
                const schedule = schedule_list.find(schedule => schedule.description === "closing" && schedule.type === "one-time");

                if (schedule) { // closing 스케쥴이 존재할 때 시간 변경
                    let oUpdateSchedule = {
                        jobId: job?.job_id,
                        scheduleId: schedule.scheduleId,
                        time: fnAddDays(job.due_date),
                        active: true,
                        data: JSON.stringify({
                            year: _year,
                            month: _month,
                            job_name: job.job_name
                        })
                    }
                    await interface_srv.update_job_schedule({ schedule: oUpdateSchedule });
                } else {    // 존재하지 않을 때 스케쥴 생성
                    let oCreateSchedule = {
                        jobId: job?.job_id,
                        time: fnAddDays(job.due_date),
                        active: true,
                        description: "closing",
                        type: "one-time",
                        data: JSON.stringify({
                            year: _year,
                            month: _month,
                            job_name: job.job_name
                        })
                    }
                    await interface_srv.create_job_schedule({ schedule: oCreateSchedule });
                }
            })

            // 배치 실행 성공 시
            oReturn.status = "ok";
            oReturn.message = `${ver_no} : 회계마감 인터페이스 배치잡 설정완료`;

            return oReturn;
        } catch (e) {
            oReturn.status = "error";
            oReturn.message = e.message;

            return oReturn;
        }
    })
}