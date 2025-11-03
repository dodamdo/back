const cds = require('@sap/cds');
const settings = require('../config/settings');
const { createLogger } = require('../util/logger');

class ReportListTool {
    constructor() {
        this.logger = createLogger('report-list-tool');
    }

    /**
     * 보고서 목록 조회
     * @param {Object} inputs - 입력 파라미터
     */
    async execute(inputs) {
        try {
            let { auth_org } = inputs;

            this.logger.info(`보고서 목록 조회 시작 - 권한조직: ${auth_org || '없음'}`);

            // CDS DB 연결
            const db = await cds.connect.to('db');

            // 기본 쿼리
            let query = `
                SELECT DISTINCT RE.REPORT_ID
                     , RR.NAME
                     , RR.DESCRIPTION
                     , RR.TRIGGER_PATTERNS
                  FROM REPORT_REPORT RR
                 INNER JOIN REPORT_EXECUTION RE
                         ON RR.ID = RE.REPORT_ID
                 WHERE RR.TYPE != 'T'
            `;

            let queryParams = [];

            // auth_org가 'ALL'이 아니고 값이 있으면 조건 추가
            if (auth_org && auth_org !== 'ALL') {
                query += ` AND RE.TARGET_ORG_ID = ?`;
                queryParams.push(auth_org);
                this.logger.info(`조직 필터 적용: ${auth_org}`);
            }
            else {
                this.logger.info('전사 권한 - 조직 필터 없음');
            }

            query += ` ORDER BY RE.REPORT_ID`;

            const reportList = queryParams.length > 0 
                ? await db.run(query, queryParams)
                : await db.run(query);
            
            const enhancedReportList = reportList.map(report => ({
                REPORT_ID: report.REPORT_ID,
                NAME: report.NAME,
                DESCRIPTION: report.DESCRIPTION,
                TRIGGER_PATTERNS: report.TRIGGER_PATTERNS
            }));
            
            this.logger.info(`보고서 목록 조회 완료: ${enhancedReportList.length}개`);
            return JSON.stringify(enhancedReportList, null, 2);
        } catch (error) {
            this.logger.error('보고서 목록 조회 실패:', error);
            throw error;
        }
    }
}

module.exports = ReportListTool;