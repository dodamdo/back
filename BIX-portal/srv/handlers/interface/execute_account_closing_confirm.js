module.exports = (srv) => {
    srv.on('execute_account_closing_confirm', async (req) => {

        /**
         * 메인 트랜젝션
         */
        const tx = cds.tx();

        const now = new Date();
        const now_kr = new Date(now.toLocaleString("en-US", {
            timeZone: "Asia/Seoul",
        }));
        
        // 서비스
        const db = await cds.connect.to('db');
        const common_version = db.entities('common').version;
        const common_interface_list_view = db.entities('common').interface_list_view;
        const common_interface_schedule = db.entities('common').interface_schedule;
        const common_org_full_level_view = db.entities('common').org_full_level_view;

        // Return 객체
        const oReturn = {
            code: "",
            message: ""
        }

        try {
            // P 버전 호출
            const ver_info = await SELECT.from(common_version).where({ tag: 'P' });
            if (ver_info.length > 1) throw new Error('마감 진행중 (P) 상태 버전 코드 다 건 존재!, common_version 테이블 확인 필요');
            if (ver_info.length === 0) throw new Error('마감 진행중 (P) 상태 버전 코드 부재!');

            // P 버전 인터페이스의 월간 스케줄 목록
            const interface_list = await SELECT.from(common_interface_list_view)
                .where({ period: 'monthly' })    // 일시적으로 custom 제외
                .orderBy("job_name");
            const interface_schedule = await SELECT.from(common_interface_schedule)
                .where({ period: 'monthly', use_yn: true })
                .orderBy("job_name");

            // P 버전의 모든 배치가 완료됐을 때
            if (JSON.stringify(interface_list.map(o => o.job_name)) !==
                JSON.stringify(interface_schedule.map(o => o.job_name))) {
                throw new Error('월마감 미완료상태. 마감불가');
            }

            await tx.run(UPDATE(common_version).set({ tag: 'O' }).where({ tag: 'C' }));
            await tx.run(UPDATE(common_version).set({ tag: 'C' }).where({ tag: 'P' }));
            await tx.commit();

            oReturn.status = "ok";
            oReturn.message = `${ver_info[0].ver} : 회계마감 BIX 등록 완료`;

            // AI 월간 리포트 스냅샷 처리
            try {
                const reportService = await cds.connect.to('ReportService');

                // 월간 보고서 기준 날짜 계산 (YYYY-MM)
                let y = now_kr.getUTCFullYear(), m = now_kr.getUTCMonth() + 1; m -= 1; if (m === 0) { m = 12; y -= 1; }
                const sReportPeriod = `${y}-${String(m).padStart(2,'0')}`;
                console.log('[DEBUG] sReportPeriod:', sReportPeriod);

                // delivery(service), account(biz) 부문 조회
                const exclude_div = ['630000','640000','110100','110600']; // Industry,서비스,전략기획,기업문화 부문 ccorg_cd 제외

                const rows = await db.run(
                    SELECT.from(common_org_full_level_view)
                        .columns('org_id','org_tp','div_ccorg_cd')
                        .where({
                            org_level: 'div',
                            org_tag: 'C',
                            org_tp: { in: ['delivery','account'] }
                            })
                );

                const accountTargets = rows
                    .filter(r => r.org_tp === 'account' && !exclude_div.includes(String(r.DIV_CCORG_CD || r.div_ccorg_cd)))
                    .map(r => String(r.ORG_ID || r.org_id));

                const deliveryTargets = rows
                    .filter(r => r.org_tp === 'delivery' && !exclude_div.includes(String(r.DIV_CCORG_CD || r.div_ccorg_cd)))
                    .map(r => String(r.ORG_ID || r.org_id));

                const allTarget = ['5']; // 전사 고정

                const snapshot_tasks = [
                    ...deliveryTargets.map(org_id => ({
                        type: 'M',
                        report_id: 'delivery_monthly_report',
                        report_period: sReportPeriod,
                        target_org_id: org_id })),
                    ...accountTargets.map(org_id => ({
                        type: 'M',
                        report_id: 'account_monthly_report',
                        report_period: sReportPeriod,
                        target_org_id: org_id })),
                    ...allTarget.map(org_id => ({
                        type: 'M',
                        report_id: 'all_monthly_report',
                        report_period: sReportPeriod,
                        target_org_id: org_id })),
                ];

                // 재시도 로직 추가
                const sleep = ms => new Promise(r => setTimeout(r, ms));
                async function withRetry(fn, n = 2) {
                    let last;
                    for (let i = 0; i <= n; i++) {
                        try { return await fn(); }
                        catch (e) { last = e; if (i < n) await sleep(300 * Math.pow(2, i)); }
                    }
                    throw last;
                }
                
                const results = []; // 결과 저장

                // 1개씩 순차 실행
                for (const payload of snapshot_tasks) {
                    try {
                        await withRetry(() => reportService.create_snapshot(payload), 2);
                        results.push({ status: 'fulfilled', value: payload });
                    } catch (e) {
                        results.push({ status: 'rejected', reason: e, value: payload });
                    }
                }

                // 실패 개수
                const failed = results.filter(r => r.status === 'rejected').length;
                console.log(`[snapshot] 스냅샷 생성: 성공=${results.length}, 실패=${failed}`);
            } catch (e) {
                console.error('[execute_account_closing_confirm] 스냅샷 실패:', e?.message || e);
            }

            return oReturn;
        } catch (e) {

            oReturn.status = "error";
            oReturn.message = e.message;

            return oReturn;
        }
    })
}