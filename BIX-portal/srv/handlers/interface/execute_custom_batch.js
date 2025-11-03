const cds = require('@sap/cds');

module.exports = (srv) => {
    srv.on('execute_custom_batch', async (req) => {
        // 파라미터
        const { ver_info, job_name } = req.data;

        try {
            if (job_name === "ai_monthly_report") { // AI 월간 보고서 스냅샷
                /**
                 * AI 월간 보고서 스냅샷 로직
                 */
            } else if (job_name === "ai_weekly_report") {   // AI 주간 보고서 스냅샷
                const sReportId = 'all_weekly_report';
                const sType = 'W';
                const sOrgId = '5';

                // 주간 보고서 기준 날짜 계산
                const now = new Date();
                const now_kr = new Date(now.toLocaleString("en-US", {
                    timeZone: "Asia/Seoul",
                }));

                const y = String(now_kr.getUTCFullYear());
                const mN = now_kr.getUTCMonth() + 1;
                const m = String(mN).padStart(2, '0');

                // 이번 달 1일
                const firstDay = new Date(Date.UTC(now_kr.getUTCFullYear(), mN - 1, 1));
                const dow = firstDay.getUTCDay();

                // 달의 첫 토요일
                const daysToSat = (6 - dow + 7) % 7;  // 6=토
                const firstSat = new Date(firstDay);
                firstSat.setUTCDate(firstDay.getUTCDate() + daysToSat);

                // 오늘이 속한 주의 토요일
                const thisSat = new Date(now_kr);
                const thisDow = thisSat.getUTCDay(); // 0=일, ..., 6=토
                thisSat.setUTCDate(thisSat.getUTCDate() - ((thisDow + 1) % 7));

                // 주차 계산 (첫 토요일부터 며칠 차이인지)
                const diffDays = Math.floor((thisSat - firstSat) / (24 * 60 * 60 * 1000));
                const w = (diffDays < 0) ? 1 : Math.floor(diffDays / 7) + 1;

                const sReportPeriod = `${y}-${m}-W${w}`;

                const payload = {
                    type: sType,
                    report_id: sReportId,
                    report_period: sReportPeriod,
                    target_org_id: sOrgId,
                };

                console.log(`[execute_weekly_batch] 스냅샷 시작: ${sReportId} (${sReportPeriod})`);

                const reportService = await cds.connect.to('ReportService');
                await reportService.create_snapshot(payload);

                console.log(`[execute_weekly_batch] 스냅샷 성공: ${sReportId} (${sReportPeriod})`);
            }
        } catch (oError) {
            throw new Error(oError.message);
        }
    })
}
