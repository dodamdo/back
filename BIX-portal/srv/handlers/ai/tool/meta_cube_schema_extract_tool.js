const cds = require('@sap/cds');
const { createLogger } = require('../util/logger');

/**
 * 메타스토어 스키마를 추출하는 도구 (FACT 기준 자동 연관 테이블 포함)
 */
class MetaCubeSchemaExtractTool {
    constructor() {
        this.logger = createLogger('meta-cube-schema-extract-tool');
    }

    /**
     * FACT 테이블을 기준으로 연관된 모든 테이블의 스키마 정보를 추출
     * @param {Object} inputs - 입력 파라미터
     * @param {string} inputs.relevant_tables - 선택된 FACT 테이블 정보 (JSON 문자열)
     * @returns {Promise<string>} JSON 형태의 스키마 정보
     */
    async execute(inputs) {
        try {
            console.log("inputs:::", inputs);

            const { relevant_tables } = inputs;

            if (!relevant_tables) {
                throw new Error('relevant_tables is required');
            }

            // JSON 문자열 파싱
            let parsedTables;
            try {
                // 마크다운 코드 블록 제거 및 JSON 추출
                const cleanedInput = this.extractJsonFromMarkdown(relevant_tables);
                parsedTables = JSON.parse(cleanedInput);
            } catch (error) {
                throw new Error(`Invalid JSON in relevant_tables: ${error.message}`);
            }
            
            // selected_facts 또는 selected_tables 배열 추출 (둘 다 지원)
            const fact_tables = parsedTables.selected_facts || parsedTables.selected_tables;
            
            if (!fact_tables || !Array.isArray(fact_tables) || fact_tables.length === 0) {
                this.logger.info('선택된 FACT 테이블이 없어 빈 스키마 반환');
                return JSON.stringify({ schema: [] }, null, 2);
            }

            this.logger.info(`FACT 테이블 기준 스키마 추출: ${fact_tables.join(', ')}`);

            const db = await cds.connect.to('db');

            // 1. FACT 테이블들의 연관 테이블 찾기
            const relatedTables = await this.findRelatedTables(db, fact_tables);
            
            // 2. 전체 테이블 리스트 (FACT + 연관 테이블)
            const allTables = [...new Set([...fact_tables, ...relatedTables])];
            
            this.logger.info(`연관 테이블 포함 총 ${allTables.length}개: ${allTables.join(', ')}`);

            // 3. 테이블 및 컬럼 정보 조회
            const [tables, columns] = await this.getTableAndColumnInfo(db, allTables);

            if (tables.length === 0) {
                this.logger.warn(`테이블을 찾을 수 없음: ${allTables.join(', ')}`);
                return JSON.stringify({ schema: [] }, null, 2);
            }

            const result = this.buildSchemaResult(tables, columns);

            this.logger.info(`스키마 추출 완료: ${tables.length}개 테이블, ${columns.length}개 컬럼`);
            return JSON.stringify(result, null, 2);
        } catch (error) {
            this.logger.error('스키마 추출 실패:', error);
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
     * FACT 테이블의 FK를 분석하여 연관된 차원/브릿지 테이블 찾기
     * @param {Object} db - 데이터베이스 연결 객체
     * @param {Array} factTables - FACT 테이블 목록
     * @returns {Promise<Array>} 연관된 테이블 목록
     */
    async findRelatedTables(db, factTables) {
        const relatedTables = new Set();

        // FK 관계로 직접 연결된 테이블 찾기
        const fkQuery = `
            SELECT DISTINCT REF_TABLE_NAME
              FROM METASTORE_COLUMN
             WHERE TABLE_NAME IN (${factTables.map(() => '?').join(',')})
               AND IS_FK = TRUE
               AND REF_TABLE_NAME IS NOT NULL
               AND IS_AI_TARGET = TRUE
        `;

        const directlyRelated = await db.run(fkQuery, factTables);
        directlyRelated.forEach(row => {
            if (row.REF_TABLE_NAME) {
                relatedTables.add(row.REF_TABLE_NAME);
            }
        });

        // 스노우플레이크 관계 찾기 (차원 테이블의 FK)
        const dimTables = Array.from(relatedTables).filter(table => 
            table.startsWith('CUBE_DIM_') || table.includes('_DIM_')
        );

        if (dimTables.length > 0) {
            const snowflakeQuery = `
                SELECT DISTINCT REF_TABLE_NAME
                  FROM METASTORE_COLUMN
                 WHERE TABLE_NAME IN (${dimTables.map(() => '?').join(',')})
                   AND IS_FK = TRUE
                   AND REF_TABLE_NAME IS NOT NULL
                   AND IS_AI_TARGET = TRUE
            `;

            const snowflakeRelated = await db.run(snowflakeQuery, dimTables);
            snowflakeRelated.forEach(row => {
                if (row.REF_TABLE_NAME) {
                    relatedTables.add(row.REF_TABLE_NAME);
                }
            });
        }

        // 브릿지 테이블 찾기 (FACT 테이블을 참조하는 브릿지)
        const bridgeQuery = `
            SELECT DISTINCT TABLE_NAME
              FROM METASTORE_COLUMN
             WHERE REF_TABLE_NAME IN (${factTables.map(() => '?').join(',')})
               AND (TABLE_NAME LIKE '%BRIDGE%' OR TABLE_NAME LIKE 'CUBE_BRIDGE_%')
               AND IS_AI_TARGET = TRUE
        `;

        const bridgeTables = await db.run(bridgeQuery, factTables);
        bridgeTables.forEach(row => {
            relatedTables.add(row.TABLE_NAME);
        });

        return Array.from(relatedTables);
    }

    /**
     * 테이블 및 컬럼 정보 조회
     * @param {Object} db - 데이터베이스 연결 객체
     * @param {Array} tableNames - 테이블 목록
     * @returns {Promise<Array>} [테이블 정보, 컬럼 정보] 배열
     */
    async getTableAndColumnInfo(db, tableNames) {
        const tableQuery = `
            SELECT NAME
                 , KOR_NAME
                 , TYPE
                 , COALESCE(NULLIF(USER_DESCRIPTION, ''), DESCRIPTION) AS DESCRIPTION
              FROM METASTORE_TABLE
             WHERE NAME IN (${tableNames.map(() => '?').join(',')})
               AND IS_AI_TARGET = TRUE
        `;

        const columnQuery = `
            SELECT C.TABLE_NAME
                 , C.NAME
                 , C.KOR_NAME
                 , COALESCE(NULLIF(C.USER_DESCRIPTION, ''), C.DESCRIPTION) AS DESCRIPTION
                 , C.DATA_TYPE
                 , C.TERM_NAME
                 , C.IS_PK
                 , C.IS_FK
                 , C.REF_TABLE_NAME
                 , C.DOMAIN
                 , T.DESCRIPTION AS TERM_DESCRIPTION
              FROM METASTORE_COLUMN C
              LEFT JOIN METASTORE_TERM T ON C.TERM_NAME = T.NAME
             WHERE C.TABLE_NAME IN (${tableNames.map(() => '?').join(',')})
               AND C.IS_AI_TARGET = TRUE
             ORDER BY C.TABLE_NAME, C.NAME
        `;
        
        return await Promise.all([
            db.run(tableQuery, tableNames),
            db.run(columnQuery, tableNames)
        ]);
    }

    /**
     * 테이블과 컬럼 정보를 Text2SQL용 스키마 형태로 구성
     * @param {Array} tables - 테이블 정보 배열
     * @param {Array} columns - 컬럼 정보 배열
     * @returns {Array} Text2SQL용 스키마 배열
     */
    buildSchemaResult(tables, columns) {
        const result = [];
        
        // 테이블별로 처리 (FACT → DIM → BRIDGE 순서로 정렬)
        const sortedTables = tables.sort((a, b) => {
            const typeOrder = { 'FACT': 1, 'DIMENSION': 2, 'BRIDGE': 3 };
            return (typeOrder[a.TYPE] || 4) - (typeOrder[b.TYPE] || 4);
        });
        
        sortedTables.forEach(tableData => {
            const tableName = tableData.NAME;
            const tableColumns = columns.filter(col => col.TABLE_NAME === tableName);
            
            const tableSchema = {
                table_name: tableName,
                table_type: tableData.TYPE || '',
                desc: tableData.DESCRIPTION || '',
                cols: {}
            };
            
            // 모든 컬럼을 일반 컬럼으로 처리
            tableColumns.forEach(col => {
                const columnInfo = this.buildColumnInfo(col);
                if (columnInfo) {
                    tableSchema.cols[col.NAME] = columnInfo;
                }
            });
            
            result.push(tableSchema);
        });
        
        return result;
    }

    /**
     * 개별 컬럼 정보를 Text2SQL 형태로 구성
     */
    buildColumnInfo(columnData) {
        if (!columnData.NAME) return null;

        const info = {
            type: columnData.DATA_TYPE || 'NVARCHAR'
        };

        if (columnData.KOR_NAME) info.name = columnData.KOR_NAME;
        if (columnData.DESCRIPTION) info.desc = columnData.DESCRIPTION;

        if (columnData.IS_PK === 'Y') info.pk = true;
        if (columnData.IS_FK === 'Y' && columnData.REF_TABLE_NAME) {
            info.fk = columnData.REF_TABLE_NAME;
        }

        if (columnData.DOMAIN) {
            try {
                info.domain = JSON.parse(columnData.DOMAIN);
            } catch (e) {
                info.domain = columnData.DOMAIN;
            }
        }

        if (columnData.TERM_NAME) info.term_name = columnData.TERM_NAME;
        if (columnData.TERM_DESCRIPTION) info.term_description = columnData.TERM_DESCRIPTION;

        return info;
    }
}

module.exports = MetaCubeSchemaExtractTool;