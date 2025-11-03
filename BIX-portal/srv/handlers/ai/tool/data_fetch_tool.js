const cds = require('@sap/cds');
const settings = require('../config/settings');
const { createLogger } = require('../util/logger');

/**
 * 데이터 조회 도구
 */
class DataFetcherTool {
    constructor() {
        this.logger = createLogger('data-fetcher-tool');
        // API 설정 정보 로드
        this.apiConfigs = settings.dataFetcher.apis;
        // 기본 파라미터 설정 (year, month, org_id)
        this.defaultParams = settings.dataFetcher.defaultParams;
    }

    /**
     * AI Tool 메인 실행 인터페이스
     * @param {Object} inputs - 입력 파라미터
     * @param {string} inputs.function_name - 실행할 함수명 (예: 'get_actual_sale_org_pl')
     * @param {Object} [inputs.function_params] - 함수 실행 파라미터
     * @param {Object} [inputs.params] - 함수 실행 파라미터 (대체 키명)
     * @param {string} [inputs.function_params.year] - 조회 년도
     * @param {string} [inputs.function_params.month] - 조회 월
     * @param {string} [inputs.function_params.org_id] - 조직 ID
     * @param {string} [inputs.filter_type] - 필터 타입
     * @returns {Promise<Object>} 실행 결과 객체
     */
    async execute(inputs) {
        try {
            // 입력 파라미터에서 함수명과 파라미터 추출
            const { function_name, filter_type } = inputs;
            const params = inputs.function_params || inputs.params || {};

            this.logger.info(`DataFetcherTool 실행: ${function_name}`);
            this.logger.debug('입력 파라미터:', inputs);

            // 함수명 필수 체크
            if (!function_name) {
                throw new Error('function_name is required');
            }

            // API 설정 존재 여부 확인
            const apiConfig = this.apiConfigs[function_name];
            if (!apiConfig) {
                throw new Error(`Function '${function_name}' not found`);
            }

            // 기본값과 입력 파라미터 병합
            const mergedParams = { ...this.defaultParams, ...params };
            this.logger.debug('최종 파라미터:', mergedParams);

            // 필수 파라미터 유효성 검증
            this.validateRequiredParams(apiConfig.params, mergedParams);
            
            // CDS 서비스 컨텍스트에서 핸들러 실행
            const result = await this.executeHandlerWithCDS(apiConfig.handlerPath, mergedParams);  
            
            let filteredResult = [];
               
            if (typeof result !== "undefined" && result) {
                // filter_type 존재 여부 및 유효성 확인
                const hasFilterType = filter_type && typeof filter_type === 'string';
                
                this.logger.info('filterType:', filter_type || 'none');
                
                // 결과 데이터에 type 필드가 있는지 확인
                const hasType = result.length > 0 && 
                               Object.prototype.hasOwnProperty.call(result[0], 'type');

                // 필터 적용 여부 결정
                // - filter_type이 있고
                // - 길이가 4가 아니고 (연도 형식이 아님)
                // - '-'나 '_'를 포함하지 않고 (대내/대외, account 관련이 아님)
                // - 결과 데이터에 type 필드가 있을 때만 필터 적용
                const shouldFilter = hasFilterType && 
                                    filter_type.length !== 4 && 
                                    !filter_type.includes("-") && 
                                    !filter_type.includes("_") && 
                                    hasType;

                if (shouldFilter) {
                    this.logger.debug(`타입 필터 적용: ${filter_type}`);
                    filteredResult = result.filter(item => item.type === filter_type);
                }
                else {
                    this.logger.debug('필터 적용하지 않음');
                    filteredResult = result;
                }
            }
            else {
                this.logger.info(`== result is undefined ==`);
                filteredResult = [];
            }

            this.logger.info(`데이터 조회 완료: ${function_name}, 결과 개수: ${filteredResult.length}`);
            return JSON.stringify(filteredResult, null, 2);
        } catch (error) {
            this.logger.error('DataFetcherTool 실행 실패:', error);

            const errorResponse = {
                success: false,
                function_name: inputs.function_name || 'unknown',
                error: error.message,
                executed_at: new Date().toISOString()
            };

            return JSON.stringify(errorResponse, null, 2);
        }
    }

    /**
     * 필수 파라미터 유효성 검증
     * @param {Array<string>} requiredParams - 필수 파라미터 목록
     * @param {Object} providedParams - 제공된 파라미터 객체
     * @throws {Error} 필수 파라미터가 누락된 경우 에러 발생
     */
    validateRequiredParams(requiredParams, providedParams) {
        const missingParams = [];
        
        // 각 필수 파라미터의 존재 여부 확인
        for (const param of requiredParams) {
            // 값이 없거나 빈 문자열인 경우 (단, 0은 유효한 값으로 처리)
            if (!providedParams[param] && providedParams[param] !== 0) {
                missingParams.push(param);
            }
        }

        // 누락된 파라미터가 있으면 에러 발생
        if (missingParams.length > 0) {
            throw new Error(`Missing required parameters: ${missingParams.join(', ')}`);
        }
    }

    /**
     * CDS 서비스 컨텍스트에서 핸들러 실행
     * @param {string} handlerPath - 핸들러 파일 경로 (상대 경로)
     * @param {Object} params - 핸들러에 전달할 파라미터
     * @param {string} params.year - 조회 년도
     * @param {string} params.month - 조회 월
     * @param {string} params.org_id - 조직 ID
     * @returns {Promise<any>} 핸들러 실행 결과
     */
    async executeHandlerWithCDS(handlerPath, params) {
        try {
            // 동적으로 핸들러 모듈 로딩
            const handler = require(handlerPath);
            this.logger.debug(`핸들러 로딩 완료: ${handlerPath}`);

            // 핸들러가 함수인지 확인
            if (typeof handler !== 'function') {
                throw new Error(`Handler is not a function: ${handlerPath}`);
            }

            // 실제 CDS ApplicationService 인스턴스 생성
            const srv = new cds.ApplicationService();
            
            // 데이터베이스 연결 확보
            srv.db = await cds.connect.to('db');

            return new Promise((resolve, reject) => {
                // CDS 이벤트 핸들러 등록 (모든 이벤트 캐치)
                srv.on('*', async (req) => {
                    try {
                        // 요청 객체에 파라미터 데이터 설정
                        req.data = params;
                        
                        // 핸들러 실행을 위한 임시 서비스 객체 생성
                        // 실제 CDS 서비스의 주요 기능들을 포함
                        const tempSrv = {
                            on: (eventName, handlerFunc) => {
                                // 핸들러 함수 실행 후 결과 반환
                                handlerFunc(req)
                                    .then(resolve)
                                    .catch(reject);
                            }
                        };

                        // 실제 API 핸들러 함수 호출
                        handler(tempSrv);
                    } catch (error) {
                        reject(error);
                    }
                });

                // 커스텀 이벤트 발생하여 핸들러 실행 트리거
                srv.emit('custom_event', { data: params });
            });

        } catch (requireError) {
            // 핸들러 로딩 실패 시 에러 처리
            this.logger.error(`핸들러 로딩 실패: ${handlerPath}`, requireError);
            throw new Error(`Failed to load handler: ${handlerPath} - ${requireError.message}`);
        }
    }
}

module.exports = DataFetcherTool;