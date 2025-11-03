const cds = require('@sap/cds');
const settings = require('../config/settings');
const { createLogger } = require('../util/logger');

class ReportRouteExtractTool {
    constructor() {
        this.logger = createLogger('report-route-extract-tool');
    }

    /**
     * 보고서 상세 정보 조회 (URL 추출)
     * @param {Object} inputs
     * @param {string} inputs.auth_org - 권한 조직
     * @param {string} inputs.selected_reports - 선택된 보고서들 JSON 문자열
     */
    async execute(inputs) {
        try {
            let { auth_org, selected_reports } = inputs;

            if (!selected_reports) {
                throw new Error('selected_reports parameter is required');
            }

            // 마크다운 코드 블록 제거 및 JSON 추출
            const cleanedJson = this.extractJsonFromMarkdown(selected_reports);
            const parsedData = JSON.parse(cleanedJson);
            const { report_ids } = parsedData;

            if (!report_ids || !Array.isArray(report_ids) || report_ids.length === 0) {
                return JSON.stringify([], null, 2);
            }

            // 보고서 ID 검증
            this.validateReportIds(report_ids);
            this.logger.info(`보고서 URL 조합 시작: ${report_ids.join(', ')}, 권한조직: ${auth_org || '없음'}`);

            // CDS DB 연결
            const db = await cds.connect.to('db');

            // REPORT_REPORT를 기준으로 하고, 각 보고서의 최신 실행 정보를 가져오는 쿼리
            const placeholders = report_ids.map(id => `'${id}'`).join(',');
            
            let query = `
                SELECT DISTINCT RR.ID
                     , RR.NAME  
                     , RR.ROUTE_TEMPLATE
                     , RR.PARAM_KEYS
                     , FIRST_VALUE(RE.REPORT_PERIOD) OVER (PARTITION BY RR.ID ORDER BY RE.START_TIME DESC) as REPORT_PERIOD
                     , FIRST_VALUE(RE.TARGET_ORG_ID) OVER (PARTITION BY RR.ID ORDER BY RE.START_TIME DESC) as TARGET_ORG_ID
                     , '${auth_org}' as AUTH_ORG
                  FROM REPORT_REPORT RR
                 INNER JOIN REPORT_EXECUTION RE ON RR.ID = RE.REPORT_ID
                 WHERE RR.ID IN (${placeholders})
                   AND RE.STATUS = 'SUCCESS'
                   AND RR.TYPE != 'T'
            `;

            let queryParams = [];

            // auth_org가 'ALL'이 아니고 값이 있으면 조건 추가
            if (auth_org && auth_org !== 'ALL') {
                query += ` AND RE.TARGET_ORG_ID = ?`;
                queryParams.push(auth_org);
                this.logger.info(`조직 필터 적용: ${auth_org}`);
            }

            query += ` ORDER BY RR.ID, RE.REPORT_PERIOD DESC`;

            // 쿼리 실행
            const dbResult = queryParams.length > 0 
                ? await db.run(query, queryParams)
                : await db.run(query);
            
            // URL 조합
            const result = dbResult.map(report => this.buildReportUrl(report));
            
            this.logger.info(`보고서 URL 조합 완료: ${result.length}개`);
            return JSON.stringify(result, null, 2);
        } catch (error) {
            this.logger.error('보고서 URL 조합 실패:', error);
            throw error;
        }
    }

    /**
     * 마크다운 코드 블록에서 JSON 추출
     * @param {string} input - 입력 문자열 (마크다운 코드 블록 포함 가능)
     * @returns {string} 순수한 JSON 문자열
     */
    extractJsonFromMarkdown(input) {
        // 이미 순수한 JSON인 경우 그대로 반환
        if (input.trim().startsWith('{') && input.trim().endsWith('}')) {
            return input.trim();
        }

        // 마크다운 코드 블록 제거 (```로 시작하고 ```로 끝나는 부분)
        let content = input.trim();
        
        // ```json, ```yaml, ``` 등으로 시작하는 경우
        if (content.startsWith('```')) {
            // 첫 번째 줄 제거 (```json, ```yaml, ``` 등)
            const firstNewline = content.indexOf('\n');
            if (firstNewline !== -1) {
                content = content.substring(firstNewline + 1);
            }
            
            // 마지막 ``` 제거
            if (content.endsWith('```')) {
                content = content.substring(0, content.length - 3);
            }
            
            content = content.trim();
        }
        
        return content;
    }

    /**
     * 보고서별 URL 조합
     * @param {Object} report - 보고서 데이터
     * @returns {Object} 조합된 보고서 정보
     */
    buildReportUrl(report) {
        let completedUrl = report.ROUTE_TEMPLATE || '';
        
        // PARAM_KEYS에서 필요한 변수들 파악
        const paramKeys = report.PARAM_KEYS ? report.PARAM_KEYS.split(',') : [];
        
        // REPORT_PERIOD 파싱
        const periodInfo = this.parseReportPeriod(report.REPORT_PERIOD);
        
        // 각 파라미터 키에 따라 동적으로 치환
        paramKeys.forEach(key => {
            const trimmedKey = key.trim();
            let value = '';
            
            switch(trimmedKey) {
                case 'year':
                    value = periodInfo.year;
                    break;
                case 'month':
                    value = periodInfo.month;
                    break;
                case 'weekNo':
                    value = periodInfo.weekNo || '';
                    break;
                case 'org_id':
                    value = report.TARGET_ORG_ID || '';
                    break;
                default:
                    this.logger.warn(`알 수 없는 파라미터 키: ${trimmedKey}`);
                    value = '';
            }
            
            // 템플릿에서 변수 치환
            const regex = new RegExp(`{${trimmedKey}}`, 'g');
            completedUrl = completedUrl.replace(regex, value);
        });

        return {
            id: report.ID,
            name: report.NAME,
            url: completedUrl,
            report_period: report.REPORT_PERIOD,
            target_org_id: report.TARGET_ORG_ID,
            auth_org: report.AUTH_ORG
        };
    }

    /**
     * 기간 정보 추출
     * @param {string} reportPeriod - 보고서 기간 (예: "2025-07", "2025-07-W3")
     * @returns {Object} 파싱된 기간 정보
     */
    parseReportPeriod(reportPeriod) {
        if (!reportPeriod) {
            return { year: '', month: '', weekNo: '' };
        }

        const result = { year: '', month: '', weekNo: '' };

        // 주간 보고서 형식 (2025-07-W3)
        const weeklyMatch = reportPeriod.match(/^(\d{4})-(\d{2})-W(\d+)$/);
        if (weeklyMatch) {
            result.year = weeklyMatch[1];
            result.month = weeklyMatch[2];
            result.weekNo = weeklyMatch[3];
            return result;
        }

        // 월간 보고서 형식 (2025-07)
        const monthlyMatch = reportPeriod.match(/^(\d{4})-(\d{2})$/);
        if (monthlyMatch) {
            result.year = monthlyMatch[1];
            result.month = monthlyMatch[2];
            return result;
        }

        this.logger.warn(`알 수 없는 REPORT_PERIOD 형식: ${reportPeriod}`);
        return result;
    }

    /**
     * 보고서 ID 유효성 검사 (SQL 인젝션 방지)
     * @param {Array} reportIds - 보고서 ID 배열
     */
    validateReportIds(reportIds) {
        for (const id of reportIds) {
            // ID 형식 검증 (영문자, 숫자, 언더스코어, 하이픈만 허용)
            if (!/^[A-Za-z0-9_-]+$/.test(id)) {
                throw new Error(`Invalid report_id format: ${id}`);
            }
        }
    }
}

module.exports = ReportRouteExtractTool;