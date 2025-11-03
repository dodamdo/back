const cds = require('@sap/cds');
const settings = require('../config/settings');
const { createLogger } = require('../util/logger');

class CardMetaExtractTool {
    constructor() {
        this.logger = createLogger('card-meta-extract-tool');
    }

    /**
     * 카드 메타데이터 조회 및 API 정보 추출
     * @param {Object} inputs
     * @param {string} inputs.selected_cards - 선택된 카드 정보 (JSON 문자열)
     * @param {Object} [inputs.user_context] - 사용자 컨텍스트
     * @returns {Promise<string>} DataFetcherTool의 inputs 형식으로 반환
     */
    async execute(inputs) {
        try {
            let { selected_cards, user_context = {} } = inputs;

            if (!selected_cards) {
                throw new Error('selected_cards parameter is required');
            }

            // 마크다운 코드 블록 제거 및 JSON 추출
            const cleanedJson = this.extractJsonFromMarkdown(selected_cards);
            const parsedData = JSON.parse(cleanedJson);
            const { card_id } = parsedData;

            if (!card_id) {
                throw new Error('card_id is required in selected_cards');
            }

            // 카드 ID 유효성 검사
            this.validateCardId(card_id);

            this.logger.info(`카드 메타데이터 조회: ${card_id}`);

            // CDS DB 연결
            const db = await cds.connect.to('db');

            // 카드 메타데이터 조회
            const query = `
                SELECT ID
                     , NAME
                     , FUNCTION_NAME
                     , API_FUNCTION
                     , API_ENDPOINT
                     , INPUT_PARAMS
                     , OUTPUT_PARAMS
                     , DEFAULT_PARAMS
                  FROM REPORT_COMPONENT 
                 WHERE ID = '${this.escapeString(card_id)}'
                   AND IS_AI_TARGET = TRUE
            `;

            const dbResult = await db.run(query);
            
            if (!dbResult || dbResult.length === 0) {
                throw new Error(`Card not found: ${card_id}`);
            }

            const component = dbResult[0];
            this.logger.info(`카드 메타데이터 조회 완료: ${component.NAME}`);

            // MAP 타입(Buffer) 변환
            const cardName = component.FUNCTION_NAME;
            const inputParams = component.INPUT_PARAMS ? JSON.parse(component.INPUT_PARAMS.toString('utf8')) : {};
            const outputParams = component.OUTPUT_PARAMS ? JSON.parse(component.OUTPUT_PARAMS.toString('utf8')) : null;
            const defaultParams = component.DEFAULT_PARAMS ? JSON.parse(component.DEFAULT_PARAMS.toString('utf8')) : {};
            
            // user_context 병합
            if (parsedData.user_context) {
                user_context = { ...user_context, ...parsedData.user_context };
            }

            // API 파라미터 구성
            const apiFunctionName = component.API_FUNCTION
            const apiParams = this.buildApiParams(inputParams, defaultParams, user_context);
            
            this.logger.info('Function Name:', apiFunctionName);
            this.logger.info('API 파라미터:', JSON.stringify(apiParams, null, 2));
            
            const result = {
                card_name: cardName,
                function_name: apiFunctionName,
                function_params: apiParams
            };

            return result;
        } catch (error) {
            this.logger.error('카드 메타데이터 조회 실패:', error);
            throw error;
        }
    }

    /**
     * 마크다운 코드 블록에서 JSON 추출
     */
    extractJsonFromMarkdown(input) {
        if (input.trim().startsWith('{') && input.trim().endsWith('}')) {
            return input.trim();
        }

        let content = input.trim();
        
        if (content.startsWith('```')) {
            const firstNewline = content.indexOf('\n');
            if (firstNewline !== -1) {
                content = content.substring(firstNewline + 1);
            }
            
            if (content.endsWith('```')) {
                content = content.substring(0, content.length - 3);
            }
            
            content = content.trim();
        }
        
        return content;
    }

    /**
     * API 파라미터 구성
     * @param {Object} inputParams - INPUT_PARAMS (템플릿 정의)
     * @param {Object} defaultParams - DEFAULT_PARAMS (DB의 기본값)
     * @param {Object} userContext - 사용자 컨텍스트 (런타임 값)
     * @returns {Object} 최종 파라미터 객체
     */
    buildApiParams(inputParams, defaultParams, userContext) {
        if (!inputParams) return {};

        const params = {};

        for (const [key, template] of Object.entries(inputParams)) {
            // 템플릿에서 변수명 추출 (예: "${year}" -> "year")
            const match = template.match(/\$\{(\w*)\}/);
            
            if (match) {
                const varName = match[1] || key;
                
                // userContext에서 값 찾기
                if (userContext[varName] !== undefined && userContext[varName] !== null) {
                    params[key] = this.normalizeParamValue(key, userContext[varName]);
                    this.logger.debug(`${key}: userContext에서 사용 = ${params[key]}`);
                } 
                // DEFAULT_PARAMS에서 값 찾기
                else if (defaultParams[key] !== undefined && defaultParams[key] !== null) {
                    params[key] = this.normalizeParamValue(key, defaultParams[key]);
                    this.logger.debug(`${key}: DEFAULT_PARAMS에서 사용 = ${params[key]}`);
                }
                // settings의 defaultParams에서 값 찾기
                else if (settings.dataFetcher?.defaultParams?.[varName]) {
                    const defaultValue = settings.dataFetcher.defaultParams[varName];
                    params[key] = this.normalizeParamValue(key, defaultValue);
                    this.logger.debug(`${key}: settings.defaultParams에서 사용 = ${params[key]}`);
                }
                // 값을 찾을 수 없는 경우
                else {
                    this.logger.warn(`파라미터 값을 찾을 수 없음: ${varName} (key: ${key})`);
                    params[key] = null;
                }
            } 
            // 템플릿이 아닌 고정값
            else {
                params[key] = template;
                this.logger.debug(`${key}: 고정값 사용 = ${template}`);
            }
        }

        return params;
    }

    /**
     * 파라미터 값 정규화
     * @param {string} key - 파라미터 키
     * @param {any} value - 파라미터 값
     * @returns {any} 정규화된 값
     */
    normalizeParamValue(key, value) {
        // 'ALL' → '5' 변환 (전사 조직 ID)
        if (key === 'org_id' && value === 'ALL') {
            return '5';
        }
        
        return value;
    }

    /**
     * SQL 인젝션 방지
     */
    escapeString(str) {
        if (!str) return '';
        return str.replace(/'/g, "''");
    }

    /**
     * 카드 ID 유효성 검사
     */
    validateCardId(cardId) {
        if (!/^[A-Za-z0-9_-]+$/.test(cardId)) {
            throw new Error(`Invalid card_id format: ${cardId}`);
        }
    }
}

module.exports = CardMetaExtractTool;