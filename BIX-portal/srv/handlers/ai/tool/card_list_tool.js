const cds = require('@sap/cds');
const settings = require('../config/settings');
const { createLogger } = require('../util/logger');

class CardListTool {
    constructor() {
        this.logger = createLogger('card-list-tool');
    }

    /**
     * 카드 목록 조회
     * @param {Object} inputs - 입력 파라미터
     */
    async execute(inputs) {
        try {
            const { filters = [] } = inputs;

            this.logger.info('카드 메뉴 목록 조회 시작');

            // CDS DB 연결
            const db = await cds.connect.to('db');

            let query = `
                SELECT ID AS CARD_ID
                     , NAME
                     , TRIGGER_PATTERNS
                     , INPUT_PARAMS
                  FROM REPORT_COMPONENT
                 WHERE IS_AI_TARGET = TRUE
                 ORDER BY ID
            `;

            const cardList = await db.run(query);
            
            const enhancedCardList = cardList.map(card => ({
                CARD_ID: card.CARD_ID,
                NAME: card.NAME,
                TRIGGER_PATTERNS: card.TRIGGER_PATTERNS,
                INPUT_PARAMS: card.INPUT_PARAMS ? JSON.parse(card.INPUT_PARAMS.toString('utf8')) : {}
            }));
            
            this.logger.info(`카드 목록 조회 완료: ${enhancedCardList.length}개`);
            return JSON.stringify(enhancedCardList, null, 2);
        } catch (error) {
            this.logger.error('카드 목록 조회 실패:', error);
            throw error;
        }
    }
}

module.exports = CardListTool;