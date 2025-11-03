const fs = require('fs').promises;
const path = require('path');

/**
 * 메일 템플릿 및 데이터 처리 유틸리티
 */
class MailTemplateService {
    constructor() {
        this.baseUrl = "https://bix.skax.co.kr";
    }
    
    /**
     * HTML 템플릿 로드 및 변수 치환
     */
    async loadTemplate(templateName, variables) {
        const templatePath = path.join(__dirname, 'templates', `${templateName}.html`);
        
        console.log("템플릿 경로:", templatePath);
        console.log("템플릿 이름:", templateName);
        console.log("현재 디렉토리:", __dirname);
        
        // 파일 존재 여부 먼저 확인
        const fs = require('fs');
        if (!fs.existsSync(templatePath)) {
            throw new Error(`템플릿 파일을 찾을 수 없습니다: ${templatePath}`);
        }
        
        console.log("템플릿 파일 존재 확인");
        
        let htmlContent = await fs.promises.readFile(templatePath, 'utf8');
        
        Object.keys(variables).forEach(key => {
            const regex = new RegExp(`\\$\\{${key}\\}`, 'g');
            htmlContent = htmlContent.replace(regex, variables[key] || '');
        });
        
        console.log("템플릿 로드 및 변수 치환 완료");
        return htmlContent;
    }
    
    /**
     * CCORG_CD를 ORG_ID로 변환 및 조직 이름 조회
     */
    async convertCcorgToOrgInfo(ccorgCd) {
        try {
            if (ccorgCd === '100300') {
                return { orgId: '5', orgName: 'SK주식회사 AX' };
            }
            
            const query = `
                SELECT org_id
                     , org_name
                  FROM common_org_full_level_view
                 WHERE ORG_CCORG_CD = ? AND org_tag = 'C'
                 LIMIT 1
            `;
            
            const result = await cds.run(query, [ccorgCd]);
            
            if (result && result.length > 0) {
                return {
                    orgId: result[0].org_id || result[0].ORG_ID,
                    orgName: result[0].org_name || result[0].ORG_NAME || `${ccorgCd} 부문`
                };
            }
            
            return { orgId: ccorgCd, orgName: `${ccorgCd} 부문` };
        } catch (error) {
            console.error("조직 정보 변환 실패:", error.message);
            return { orgId: ccorgCd, orgName: `${ccorgCd} 부문` };
        }
    }
    
    /**
     * 보고서 상세 정보 조회
     */
    async getReportDetails(reportId, reportPeriod) {
        try {
            const query = `
                SELECT DISTINCT RR.ID
                     , RR.NAME
                     , RR.TYPE
                     , RR.ROUTE_TEMPLATE
                     , RR.PARAM_KEYS
                     , FIRST_VALUE(RE.REPORT_PERIOD) OVER (PARTITION BY RR.ID ORDER BY RE.START_TIME DESC) as REPORT_PERIOD
                     , FIRST_VALUE(RE.TARGET_ORG_ID) OVER (PARTITION BY RR.ID ORDER BY RE.START_TIME DESC) as TARGET_ORG_ID
                  FROM REPORT_REPORT RR
                 INNER JOIN REPORT_EXECUTION RE ON RR.ID = RE.REPORT_ID
                 WHERE RR.ID = ?
                   AND RE.REPORT_PERIOD = ?
                   AND RE.STATUS = 'SUCCESS'
                   AND RR.TYPE != 'T'
                 LIMIT 1
            `;
            
            const result = await cds.run(query, [reportId, reportPeriod]);
            console.log(`보고서 조회: ${reportId} (${reportPeriod}) ->`, result.length > 0 ? "발견" : "없음");
            
            if (result && result.length > 0) {
                return {
                    name: result[0].NAME || result[0].name,
                    type: result[0].TYPE || result[0].type,
                    route_template: result[0].ROUTE_TEMPLATE || result[0].route_template,
                    param_keys: result[0].PARAM_KEYS || result[0].param_keys,
                    report_period: result[0].REPORT_PERIOD || result[0].report_period,
                    target_org_id: result[0].TARGET_ORG_ID || result[0].target_org_id
                };
            }
            
            return null;
        } catch (error) {
            console.error("보고서 정보 조회 실패:", error.message);
            return null;
        }
    }
    
    /**
     * 보고서 기간 파싱
     */
    parseReportPeriod(reportPeriod) {
        const periodMatch = reportPeriod.match(/^(\d{4})-(\d{2})(?:-W(\d+))?$/);
        
        if (!periodMatch) return null;
        
        return {
            year: periodMatch[1],
            month: periodMatch[2],
            week: periodMatch[3] || ''
        };
    }
    
    /**
     * 보고서 URL 생성
     */
    generateReportUrl(reportInfo, dateInfo, orgId) {
        let completedUrl = reportInfo.route_template || '';
        
        // PARAM_KEYS에서 필요한 변수들 파악
        const paramKeys = reportInfo.param_keys ? reportInfo.param_keys.split(',') : [];
        
        // 각 파라미터 키에 따라 동적으로 치환
        paramKeys.forEach(key => {
            const trimmedKey = key.trim();
            let value = '';
            
            switch(trimmedKey) {
                case 'year':
                    value = dateInfo.year;
                    break;
                case 'month':
                    value = dateInfo.month;
                    break;
                case 'weekNo':
                    value = dateInfo.week;
                    break;
                case 'org_id':
                    value = orgId;
                    break;
                default:
                    console.warn(`알 수 없는 파라미터 키: ${trimmedKey}`);
                    value = '';
            }
            
            // 템플릿에서 변수 치환
            const regex = new RegExp(`{${trimmedKey}}`, 'g');
            completedUrl = completedUrl.replace(regex, value);
        });

        return `${this.baseUrl}/${completedUrl}`;
    }
    
    /**
     * 메일 제목 생성
     */
    generateMailTitle(reportInfo, dateInfo, orgName) {
        const { year, month, week } = dateInfo;
        
        if (reportInfo.type === 'W') {
            return `[주간 AI 보고서] ${year}년 ${month}월 ${week}주차 주간 Pipeline 보고서`;
        }
        else {
            return `[월간 AI 보고서] ${year}년 ${month}월 ${orgName} 월간 보고서`;
        }
    }
}

module.exports = MailTemplateService;