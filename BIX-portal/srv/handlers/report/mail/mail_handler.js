const ERPMailService = require('./erp_mail_service');
const MailTemplateService = require('./mail_template_service');

/**
 * 요청 파라미터 파싱
 */
function parseRequestParams(req) {
    let requestData = req.data || {};
    
    if (req._.req.url && req._.req.url.includes('send_report_mail(')) {
        const urlMatch = req._.req.url.match(/send_report_mail\(([^)]+)\)/);
        
        if (urlMatch) {
            const paramString = urlMatch[1];
            const params = {};
            
            const paramMatches = paramString.match(/(\w+)='([^']*)'/g);
            if (paramMatches) {
                paramMatches.forEach(match => {
                    const [, key, value] = match.match(/(\w+)='([^']*)'/);
                    params[key] = decodeURIComponent(value);
                });
            }
            
            requestData = { ...requestData, ...params };
        }
    }
    
    return requestData;
}

/**
 * 메인 메일 발송 핸들러
 */
module.exports = (srv) => {
    const mailService = new ERPMailService();
    const templateService = new MailTemplateService();
    
    srv.on('send_report_mail', async (req) => {
        try {
            // 1. 요청 파라미터 파싱
            const requestData = parseRequestParams(req);
            const { report_id, report_period, ccorg_cd, receiver_email } = requestData;
            
            console.log(`메일 발송 요청: ${report_id} (${report_period}) -> ${receiver_email}`);
            
            // 2. 필수 파라미터 검증
            if (!report_id || !report_period || !ccorg_cd || !receiver_email) {
                return { success: false, message: "필수 파라미터가 누락되었습니다." };
            }
            
            // 3. 보고서 기간 파싱
            const dateInfo = templateService.parseReportPeriod(report_period);
            if (!dateInfo) {
                return { success: false, message: "잘못된 report_period 형식입니다." };
            }
            
            // 4. 보고서 정보 조회
            const reportDetails = await templateService.getReportDetails(report_id, report_period);
            if (!reportDetails) {
                return { success: false, message: "보고서 정보를 찾을 수 없습니다." };
            }
            
            // 5. 조직 정보 변환
            const orgInfo = await templateService.convertCcorgToOrgInfo(ccorg_cd);
            
            // 6. 보고서 URL 생성
            const reportUrl = templateService.generateReportUrl(reportDetails, dateInfo, orgInfo.orgId);
            
            // 7. 템플릿 변수 준비
            const templateVariables = {
                year: dateInfo.year,
                month: dateInfo.month,
                weekNo: dateInfo.week,
                orgName: orgInfo.orgName,
                reportUrl: reportUrl,
                bixUrl: templateService.baseUrl,
                companyName: "SK"
            };
            
            // 8. HTML 템플릿 생성
            const templateName = reportDetails.type === 'W' ? 'mail_weekly_report' : 'mail_monthly_report';
            const htmlContent = await templateService.loadTemplate(templateName, templateVariables);
            
            // 9. 메일 제목 생성
            const title = templateService.generateMailTitle(reportDetails, dateInfo, orgInfo.orgName);
            
            // 10. 메일 페이로드 구성
            const payload = {
                SourceSystem: "EXP",
                Title: title,
                Content: Buffer.from(htmlContent, "utf8").toString("base64"),
                Receivers: JSON.stringify([{ RECEIVER: receiver_email }]),
                DocType: "HTM"
            };
            
            // 11. 메일 발송
            await mailService.sendMailWithToken(payload);

            console.log(`메일 발송 완료: ${title}`);
            
            return { 
                success: true, 
                message: "메일 발송 성공", 
                data: {
                    ccorgCd: ccorg_cd,
                    orgId: orgInfo.orgId,
                    orgName: orgInfo.orgName,
                    receiver: receiver_email,
                    title: title,
                    reportUrl: reportUrl,
                    reportPeriod: report_period
                }
            };
            
        } catch (error) {
            console.error(`메일 발송 실패: ${error.message}`);
            
            let errorMessage = "메일 발송 실패";
            
            if (error.code === 'ENOTFOUND') {
                errorMessage = "ERP 서버 주소를 찾을 수 없습니다. 네트워크 설정을 확인해주세요.";
            }
            else if (error.code === 'ECONNRESET') {
                errorMessage = "ERP 서버 연결이 끊어졌습니다.";
            }
            else if (error.code === 'ETIMEDOUT') {
                errorMessage = "ERP 서버 응답 시간이 초과되었습니다.";
            }
            else if (error.code === 'ECONNREFUSED') {
                errorMessage = "ERP 서버에 연결할 수 없습니다.";
            }
            else if (error.message?.includes('401') || error.message?.includes('403')) {
                errorMessage = "ERP 인증 오류입니다.";
            }
            
            return { 
                success: false, 
                message: errorMessage, 
                technicalError: error.message,
                errorCode: error.code
            };
        }
    });
};