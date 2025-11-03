const { parse } = require('@sap/cds');
const { createLogger } = require('../util/logger');

class DataTransformTool {
    constructor() {
        this.logger = createLogger('data-transform-tool');
    }

    /**
     * 데이터 변환 도구
     * @param {Object} inputs - 입력 파라미터
     * @param {Object|String} inputs.table_schema - 테이블 스키마 정보
     * @param {String} inputs.collected_data - 수집된 데이터 (JSON 문자열)
     * @param {String} inputs.drilldown_data - 상세 데이터 (JSON 문자열)
     * @param {String} inputs.selected_info - 클릭한 데이터 (JSON 문자열)
     * @returns {Promise<string>} 변환된 데이터
     */
    async execute(inputs) {
        try {
            const { table_schema, collected_data, drilldown_data, selected_info } = inputs;

            if (!table_schema) {
                throw new Error('table_schema is required');
            }

            // 스키마에서 매핑 정보 추출
            const { columnMapping, domainMapping } = this.extractMappings(table_schema);
            
            this.logger.debug("컬럼 매핑 수:", Object.keys(columnMapping).length);
            this.logger.debug("도메인 매핑 수:", Object.keys(domainMapping).length);
            
            const result = {};

            if (selected_info) {
                this.logger.info('selected_info 변환 시작');
                const parsedSelected = JSON.parse(selected_info);
                const processedSelected = this.processData([parsedSelected]);
                result.selected_info = this.translateData(processedSelected, columnMapping, domainMapping);
                this.logger.info('selected_info 변환 완료');
            }

            if (drilldown_data) {
                this.logger.info('drilldown_data 변환 시작');
                const parsedDrilldown = JSON.parse(drilldown_data);
                const processedDrilldown = this.processData(parsedDrilldown);
                result.drilldown_data = this.translateData(processedDrilldown, columnMapping, domainMapping);
                this.logger.info(`drilldown_data 변환 완료: ${result.drilldown_data.length}개 항목`);
            }
            
            if (collected_data) {
                this.logger.info('collected_data 변환 시작');
                result.collected_data = await this.processCollectedData(collected_data, columnMapping, domainMapping);
                this.logger.info('collected_data 변환 완료');
            }

            return JSON.stringify(result, null, 2);
        } catch (error) {
            this.logger.error('DataTransformTool 실행 실패:', error);
           
            // 에러 응답 구성
            const errorResponse = {
                success: false,
                error: error.message,
                processed_at: new Date().toISOString()
            };

            return JSON.stringify(errorResponse, null, 2)
        }
    }

    /**
     * collected_data 처리
     * @param {String} collected_data - 수집된 데이터 (JSON 문자열)
     * @param {Object} columnMapping - 컬럼 매핑
     * @param {Object} domainMapping - 도메인 매핑
     * @returns {Object} 처리된 데이터
     */
    async processCollectedData(collected_data, columnMapping, domainMapping) {
        try {
            const parsedData = JSON.parse(collected_data);
            const result = {};

            for (const [functionName, functionResult] of Object.entries(parsedData)) {
                this.logger.debug(`함수 ${functionName} 데이터 처리 중`);
                
                if (functionResult.data && Array.isArray(functionResult.data)) {
                    let processedData = functionResult.data;
                    
                    // 항상 숫자 처리
                    if (processedData.length > 0) {
                        processedData = this.processData(processedData);
                    }
                    
                    // 항상 컬럼명/도메인 값 번역
                    processedData = this.translateData(processedData, columnMapping, domainMapping);
                    
                    result[functionName] = {
                        ...functionResult,
                        data: processedData,
                        processed_at: new Date().toISOString(),
                        original_count: functionResult.data.length,
                        processed_count: processedData.length
                    };
                }
                else {
                    // 에러가 있거나 데이터가 없는 경우 그대로 전달
                    result[functionName] = functionResult;
                }
            }

            return result;
        } catch (error) {
            this.logger.error('collected_data 처리 실패:', error);
            throw new Error(`collected_data 처리 중 오류: ${error.message}`);
        }
    }

    /**
     * 숫자 정상 변환 → "억 원" 및 "%" 단위 전처리
     * @param {Object|Array} data - 변환할 데이터
     * @returns {Object|Array} 정상 변환된 데이터
     */
    processData(data) {

        // 동일 값임에도 컬럼명 통일이 되어있지 않아 아래처럼 사용함
        const groupedColumns = {
            // 실적
            target: ["target_curr_y_value", "target_last_y_value", "curr_target_value", "last_target_value"],
            actual_values: ["actual_curr_ym_value", "curr_value", "actual_curr_ym_profit", "actual_curr_ym_labor"],
            last_values: ["actual_last_ym_value", "last_value", "actual_last_ym_profit", "actual_last_ym_labor"],
            gap_values: ["actual_curr_ym_value_gap", "actual_ym_gap", "actual_curr_ym_profit_gap", "actual_curr_ym_labor_gap"],
            rate_curr: ["actual_curr_ym_rate", "curr_rate"],
            rate_last: ["actual_last_ym_rate", "last_rate"],
            rate_gap: ["actual_curr_ym_rate_gap", "rate_gap"],
            
            //추정
            values: ["forecast", "forecast_value", "plan_value", "secured", "secured_value", "not_secured", "not_secured_value", 
                    "last_forecast_value", "last_plan_value", "last_secured_value", "last_not_secured_value", "plan_ratio", "yoy"],
            rates: []
        };
        
        data.forEach((item) => {
            const isActual = ("actual_curr_ym_value" in item || "curr_value" in item);
            const hasType = "type" in item;
            const type = String(item.type || ""); 
            
            // [1] 실적PL
            if (isActual) {
                const targetCol = groupedColumns.target.find(col => col in item);
        
                // 조건 1: 구분이 있고, "마진율" 또는 BR 포함 => 마진율 & BR
                // → 백분율 환산 + "%" 단위 변환
                const isOne = (hasType && (type === "마진율" || type.includes("BR")));
                // const isTwo = (!hasType && targetCol && item[targetCol] < 10);
                if (isOne) { //||isTwo
                    Object.keys(item).forEach((col) => {
                        if (typeof item[col] === "number") {
                            item[col] = String(Number((item[col] * 100).toFixed(4))) + "%";
                        }
                    });
                }
            
                // 조건 3: 그 외
                else {
                    // 목표 컬럼
                    groupedColumns.target.forEach(col => {
                        if (col in item && typeof item[col] === "number") {
                            // 전년 동기 목표 → 억 단위 환산 + "억 원" 단위 변환
                            if (col.includes("last")) {
                                item[col] = String((Math.round(item[col])/1e8).toFixed(1)) + "억 원";
                            }

                            // 당월 목표 → flatten 되어 있으므로 억 단위 환산 불필요 + "억 원" 단위 변환
                            else { 
                                item[col] = String(item[col]) + "억 원";
                            }
                        }
                    });
                
                    // 당월 누계/전년 동기/GAP 컬럼 → 억 단위 환산 + "억 원" 단위 변환
                    [...groupedColumns.actual_values, ...groupedColumns.last_values, ...groupedColumns.gap_values].forEach(col => {
                        if (col in item && typeof item[col] === "number") {
                        item[col] = String((Math.round(item[col])/1e8).toFixed(1)) + "억 원";
                        }
                    });
                
                    // 진척도 당월 / 진척도 전년 동기 / 진척도 GAP → 백분율 환산 + "%"
                    [...groupedColumns.rate_curr, ...groupedColumns.rate_last, ...groupedColumns.rate_gap].forEach(col => {
                        if (col in item && typeof item[col] === "number") {
                        item[col] = String(Number((item[col] * 100).toFixed(4))) + "%";
                        }
                    });
                }
            }
            // [2] 추정PL
            else {
                // 조건 1: 구분이 있고, "마진율" 또는 BR 포함 => 마진율 & BR
                // → 백분율 환산 + "%"
                const isOne = (hasType && (type === "마진율" || type.includes("BR")));
                if (isOne) { 
                    Object.keys(item).forEach((col) => {
                        if (typeof item[col] === "number") {
                            item[col] = String(Number((item[col] * 100).toFixed(4))) + "%";
                        }
                    });
                    return;
                }

                // 조건 2: 구분이 있고, ["수주", "매출"] 중 하나인 경우 => 전사/부문 Pipeline상세, Account상세
                // → 억 단위 환산 + "억 원" 단위 변환
                const isTwo = (hasType && (["수주", "매출"].includes(type)));
                if (isTwo) {
                    Object.keys(item).forEach((col) => {
                        if (typeof item[col] === "number" && !col.includes("order")) {
                            item[col] = String((Math.round(item[col])/1e8).toFixed(1)) + "억 원";
                        }
                    });
                    return;
                }

                // 조건 3: 구분이 있고, ["건수"]인 경우 => 전사/부문 Pipeline상세, Account상세
                // → round(0)
                const isThird = (hasType && (["건수"].includes(type)));
                if (isThird) {
                    Object.keys(item).forEach((col) => {
                        if (typeof item[col] === "number") {
                            item[col] = Math.round(item[col]);
                        }
                    });
                    return;
                }

                // 조건 4: 이외
                // [합계, 실적, 확보 추정, 미확보, 확보] → 억 단위 환산 + "억 원" 단위 변환
                groupedColumns.values.forEach(col => {
                    if (col in item && typeof item[col] === "number") {
                    item[col] = String((Math.round(item[col])/1e8).toFixed(1)) + "억 원";
                    }
                });
            
                // [계획비, 전년비] → 백분율 환산 + "%"
                groupedColumns.rates.forEach(col => {
                    if (col in item && typeof item[col] === "number") {
                    item[col] = String(Number((item[col] * 100).toFixed(4))) + "%";
                    }
                });
            }
        });
        return data;
    }
      

    /**
     * 테이블 스키마에서 컬럼 매핑과 도메인 매핑 정보 추출
     * @param {Object} table_schema - 테이블 스키마 정보
     * @returns {Object} {columnMapping, domainMapping} 객체
     */
    extractMappings(table_schema) {
        this.logger.info('매핑 추출 시작');
        
        const columnMapping = {};
        const domainMapping = {};
        
        try {
            // table_schema가 문자열인 경우 파싱
            const schema = typeof table_schema === 'string' 
                ? JSON.parse(table_schema) 
                : table_schema;
            
            // 테이블 정보에 접근
            if (schema) {
                this.logger.info('스키마 내 테이블 수:', Object.keys(schema).length);
                
                Object.entries(schema).forEach(([tableName, tableInfo]) => {
                    console.log("tableinfo !! ", tableInfo);
                    if (tableInfo.cols) {
                        this.logger.debug(`${tableName} 컬럼 수:`, Object.keys(tableInfo.cols).length);
                        
                        Object.entries(tableInfo.cols).forEach(([colName, colInfo]) => {
                            // 컬럼명 매핑: name이 있으면 name을 사용, 없으면 desc 사용
                            if (colInfo.name) {
                                columnMapping[colName] = colInfo.name;
                            }
                            else if (colInfo.desc) {
                                columnMapping[colName] = colInfo.desc;
                            }
                            
                            // 도메인 매핑 추출
                            if (colInfo.domain) {
                                try {
                                    let domainData;
                                    if (typeof colInfo.domain === 'string') {
                                        domainData = JSON.parse(colInfo.domain);
                                    }
                                    else {
                                        domainData = colInfo.domain;
                                    }
                                    
                                    // 원본 컬럼명과 변환된 컬럼명 모두에 대해 도메인 매핑 설정
                                    domainMapping[colName] = domainData;
                                    if (columnMapping[colName]) {
                                        domainMapping[columnMapping[colName]] = domainData;
                                    }
                                    
                                    this.logger.debug(`도메인 매핑 추가: ${colName} ->`, domainData);
                                } catch (e) {
                                    this.logger.warn(`도메인 파싱 실패 [${colName}]:`, e);
                                }
                            }
                        });
                    }
                    else {
                        this.logger.warn(`테이블 ${tableName}에 cols가 없습니다`);
                    }
                });
            }
            else {
                this.logger.warn('스키마가 비어있습니다');
            }
            this.logger.info(`컬럼 매핑 추출 완료: ${Object.keys(columnMapping).length}개 컬럼`);
            this.logger.info(`도메인 매핑 추출 완료: ${Object.keys(domainMapping).length}개 컬럼`);
    
            return { columnMapping, domainMapping };
        } catch (error) {
            this.logger.error('스키마 파싱 실패:', error);
            return { columnMapping: {}, domainMapping: {} };
        }
    }

    /**
     * 데이터 객체의 영문 키를 한글명으로 변환하고 도메인 값 변환
     * @param {Object|Array} data - 변환할 데이터
     * @param {Object} columnMapping - 영문-한글 매핑 정보
     * @param {Object} domainMapping - 도메인 매핑 정보
     * @returns {Object|Array} 한글명으로 변환된 데이터
     */
    translateData(data, columnMapping, domainMapping) {
        if (Array.isArray(data)) {
            return data.map((item, index) => {
                this.logger.debug(`배열 항목 ${index} 변환 중`);
                return this.translateObject(item, columnMapping, domainMapping);
            });
        }
        else if (typeof data === 'object' && data !== null) {
            return this.translateObject(data, columnMapping, domainMapping);
        }
        
        return data;
    }

    /**
     * 객체의 키를 한글명으로 변환하고 도메인 값 변환
     * @param {Object} obj - 변환할 객체
     * @param {Object} columnMapping - 영문-한글 매핑 정보
     * @param {Object} domainMapping - 도메인 매핑 정보
     * @returns {Object} 한글명으로 변환된 객체
     */
    translateObject(obj, columnMapping, domainMapping) {
        if (typeof obj !== 'object' || obj === null) {
            return obj;
        }
        
        const translatedObj = {};

        Object.entries(obj).forEach(([key, value]) => {
            // 한글명이 있으면 한글명으로, 없으면 원래 키 사용
            const translatedKey = columnMapping[key] || key;
            
            // 값 변환 처리
            let translatedValue = value;

            // 도메인 매핑이 있는 경우 값 변환
            if (domainMapping[key] && typeof value === 'string') {
                const domainMap = domainMapping[key];
                if (domainMap[value]) {
                    translatedValue = domainMap[value];
                    this.logger.debug(`도메인 값 변환: ${key}[${value}] -> ${translatedKey}[${translatedValue}]`);
                }
            }
            
            translatedObj[translatedKey] = translatedValue;
        });
        
        return translatedObj;
    }

    /**
     * 변환 결과 통계 정보 반환
     * @param {Object} originalData - 원본 데이터
     * @param {Object} translatedData - 변환된 데이터
     * @returns {Object} 변환 통계
     */
    getTranslationStats(originalData, translatedData) {
        const originalKeys = this.extractAllKeys(originalData);
        const translatedKeys = this.extractAllKeys(translatedData);

        return {
            originalKeyCount: originalKeys.length,
            translatedKeyCount: translatedKeys.length,
            translationRate: translatedKeys.length / originalKeys.length * 100
        };
    }

    /**
     * 객체에서 모든 키 추출 (재귀적)
     * @param {Object|Array} data - 데이터
     * @returns {Array} 모든 키 배열
     */
    extractAllKeys(data) {
        const keys = [];

        const traverse = (obj) => {
            if (Array.isArray(obj)) {
                obj.forEach(item => traverse(item));
            }
            else if (typeof obj === 'object' && obj !== null) {
                Object.keys(obj).forEach(key => {
                    keys.push(key);
                    traverse(obj[key]);
                });
            }
        };

        traverse(data);
        return [...new Set(keys)]; // 중복 제거
    }
}

module.exports = DataTransformTool;