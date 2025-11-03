sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/EventBus",
    "bix/common/ai/service/AgentService"
], (BaseController, MessageToast, JSONModel, EventBus, AgentService) => {
    "use strict";

    return BaseController.extend("bix.ai.text2sql.controller.Text2SQL", {
        _oEventBus: EventBus.getInstance(),

        /**
         * 컨트롤러 초기화
         */
        onInit() {
            this._initializeModel();
        },

        /**
         * 에이전트 A 실행
         */
        onExecuteAgentA() {
            const sQuestion = this.getView().getModel("text2sql").getProperty("/question");
            if (!sQuestion.trim()) {
                MessageToast.show("질문을 입력해주세요.");
                return;
            }
            this._executeAgentA(sQuestion);
        },

        /**
         * 에이전트 B 실행
         */
        onExecuteAgentB() {
            const sQuestion = this.getView().getModel("text2sql").getProperty("/question");
            if (!sQuestion.trim()) {
                MessageToast.show("질문을 입력해주세요.");
                return;
            }
            this._executeAgentB(sQuestion);
        },

        /**
         * 두 에이전트 동시 실행
         */
        onExecuteBoth() {
            const sQuestion = this.getView().getModel("text2sql").getProperty("/question");
            if (!sQuestion.trim()) {
                MessageToast.show("질문을 입력해주세요.");
                return;
            }
            this._executeBothAgents(sQuestion);
        },

        /**
         * 결과 초기화
         */
        onClearResults() {
            this._cancelAllRequests();
            this._initializeModel();
            MessageToast.show("결과가 초기화되었습니다.");
        },

        /**
         * 모델 초기화
         * @private
         */
        _initializeModel() {
            const oModel = new JSONModel({
                question: "",
                loadingA: false,
                loadingB: false,
                resultA: null,
                resultB: null,
                formattedSqlA: "",
                formattedSqlB: "",
                formattedSummaryA: "",
                formattedSummaryB: "",
                processingTimeA: 0,
                processingTimeB: 0,
                formattedTimeA: "",
                formattedTimeB: "",
                showComparison: false,
                comparisonResult: "",
                // 테이블 데이터 추가 (최소한)
                tableDataA: [],
                tableDataB: [],
                showTableA: false,
                showTableB: false
            });
            
            this.getView().setModel(oModel, "text2sql");
        },

        /**
         * 에이전트 A 실행 (기존 패턴 활용)
         * @param {string} sPrompt - 사용자 질문
         * @private
         */
        _executeAgentA: function(sPrompt) {
            const oModel = this.getView().getModel("text2sql");
            const sRequestId = this._generateRequestId();
            this._currentRequestIdA = sRequestId;
            
            // 로딩 시작
            oModel.setProperty("/loadingA", true);
            oModel.setProperty("/resultA", null);
            oModel.setProperty("/formattedSqlA", "");
            oModel.setProperty("/formattedTimeA", "");
            oModel.setProperty("/showComparison", false);
            // 테이블 초기화 추가
            oModel.setProperty("/tableDataA", []);
            oModel.setProperty("/showTableA", false);
            
            // AbortController 생성 (취소용)
            this._abortControllerA = new AbortController();
            
            const interactionData = {
                interaction: {
                    type: "chat_input", // 즉답형 에이전트
                    timestamp: new Date().toISOString()
                },
                context: {
                    userInput: sPrompt
                }
            };
            
            const options = {
                showBusyDialog: false,
                showProgressPercentage: false,
                signal: this._abortControllerA.signal,
                onProgress: function(progress) {
                    console.log("에이전트 A 처리 진행률:", progress + "%");
                },
                pollOptions: {
                    pollInterval: 2000,      // 2초
                    maxTries: 30,           // 60초까지 기다림
                    initialDelay: 1000      // 초기 지연 1초
                }
            };
            
            const startTime = Date.now();
            
            // 현재 요청 저장 (취소용)
            this._currentRequestA = AgentService.processInteraction(interactionData, options)
                .then(function(result) {
                    console.log("result::::", result);

                    // 요청 ID가 다르면 (새로운 요청이 시작된 경우) 결과 무시
                    if (sRequestId !== this._currentRequestIdA) {
                        console.log(`에이전트 A 이전 요청 결과 무시: ${sRequestId} !== ${this._currentRequestIdA}`);
                        return;
                    }
                                        
                    // 취소되었으면 결과 처리하지 않음
                    if (this._abortControllerA && this._abortControllerA.signal.aborted) {
                        console.log("에이전트 A 요청이 취소되어 결과를 무시합니다.");
                        return;
                    }
                    
                    const processingTime = Date.now() - startTime;
                    const parsedResult = typeof result === 'string' ? JSON.parse(result) : result;
                    this._processAgentAResult(parsedResult, processingTime, sRequestId);
                }.bind(this))
                .catch(function(error) {
                    // 요청 ID가 다르면 에러도 무시
                    if (sRequestId !== this._currentRequestIdA) {
                        console.log(`에이전트 A 이전 요청 에러 무시: ${sRequestId} !== ${this._currentRequestIdA}`);
                        return;
                    }
                    
                    // 취소 에러는 무시
                    if (error.name === 'AbortError' || (this._abortControllerA && this._abortControllerA.signal.aborted)) {
                        console.log("에이전트 A 요청이 사용자에 의해 취소되었습니다.");
                        return;
                    }
                    
                    console.error("에이전트 A 처리 오류:", error);
                    
                    // 폴링 타임아웃 에러 처리
                    let errorMessage = "처리 중 오류가 발생했습니다.";
                    if (error.message && error.message.includes("Maximum polling attempts reached")) {
                        errorMessage = "처리 시간이 초과되었습니다. 다시 시도해 주세요.";
                    } else if (error.message) {
                        errorMessage = error.message;
                    }
                    
                    this._processAgentAResult({
                        type: "error",
                        agent_result: {
                            error: errorMessage
                        }
                    }, Date.now() - startTime, sRequestId);
                    
                    MessageToast.show("에이전트 A: " + errorMessage);
                }.bind(this))
                .finally(function() {
                    // 현재 요청의 결과인 경우에만 로딩 상태 해제
                    if (sRequestId === this._currentRequestIdA) {
                        oModel.setProperty("/loadingA", false);
                    }
                    
                    // 현재 요청이 완료된 경우에만 정리
                    if (sRequestId === this._currentRequestIdA) {
                        this._currentRequestA = null;
                        this._abortControllerA = null;
                    }
                }.bind(this));
        },

        /**
         * 에이전트 B 실행 (기존 패턴 활용)
         * @param {string} sPrompt - 사용자 질문
         * @private
         */
        _executeAgentB: function(sPrompt) {
            const oModel = this.getView().getModel("text2sql");
            const sRequestId = this._generateRequestId();
            this._currentRequestIdB = sRequestId;
            
            // 로딩 시작
            oModel.setProperty("/loadingB", true);
            oModel.setProperty("/resultB", null);
            oModel.setProperty("/formattedSqlB", "");
            oModel.setProperty("/formattedTimeB", "");
            oModel.setProperty("/showComparison", false);
            // 테이블 초기화 추가
            oModel.setProperty("/tableDataB", []);
            oModel.setProperty("/showTableB", false);
            
            // AbortController 생성 (취소용)
            this._abortControllerB = new AbortController();
            
            const interactionData = {
                interaction: {
                    type: "olap", // OLAP 즉답형 에이전트
                    timestamp: new Date().toISOString()
                },
                context: {
                    userInput: sPrompt
                }
            };
            
            const options = {
                showBusyDialog: false,
                showProgressPercentage: false,
                signal: this._abortControllerB.signal,
                onProgress: function(progress) {
                    console.log("에이전트 B 처리 진행률:", progress + "%");
                },
                pollOptions: {
                    pollInterval: 2000,      // 2초
                    maxTries: 30,           // 60초까지 기다림
                    initialDelay: 1000      // 초기 지연 1초
                }
            };
            
            const startTime = Date.now();
            
            // 현재 요청 저장 (취소용)
            this._currentRequestB = AgentService.processInteraction(interactionData, options)
                .then(function(result) {
                    // 요청 ID가 다르면 (새로운 요청이 시작된 경우) 결과 무시
                    if (sRequestId !== this._currentRequestIdB) {
                        console.log(`에이전트 B 이전 요청 결과 무시: ${sRequestId} !== ${this._currentRequestIdB}`);
                        return;
                    }
                                        
                    // 취소되었으면 결과 처리하지 않음
                    if (this._abortControllerB && this._abortControllerB.signal.aborted) {
                        console.log("에이전트 B 요청이 취소되어 결과를 무시합니다.");
                        return;
                    }
                    
                    const processingTime = Date.now() - startTime;
                    const parsedResult = typeof result === 'string' ? JSON.parse(result) : result;
                    this._processAgentBResult(parsedResult, processingTime, sRequestId);
                }.bind(this))
                .catch(function(error) {
                    // 요청 ID가 다르면 에러도 무시
                    if (sRequestId !== this._currentRequestIdB) {
                        console.log(`에이전트 B 이전 요청 에러 무시: ${sRequestId} !== ${this._currentRequestIdB}`);
                        return;
                    }
                    
                    // 취소 에러는 무시
                    if (error.name === 'AbortError' || (this._abortControllerB && this._abortControllerB.signal.aborted)) {
                        console.log("에이전트 B 요청이 사용자에 의해 취소되었습니다.");
                        return;
                    }
                    
                    console.error("에이전트 B 처리 오류:", error);
                    
                    // 폴링 타임아웃 에러 처리
                    let errorMessage = "처리 중 오류가 발생했습니다.";
                    if (error.message && error.message.includes("Maximum polling attempts reached")) {
                        errorMessage = "처리 시간이 초과되었습니다. 다시 시도해 주세요.";
                    } else if (error.message) {
                        errorMessage = error.message;
                    }
                    
                    this._processAgentBResult({
                        type: "error",
                        agent_result: {
                            error: errorMessage
                        }
                    }, Date.now() - startTime, sRequestId);
                    
                    MessageToast.show("에이전트 B: " + errorMessage);
                }.bind(this))
                .finally(function() {
                    // 현재 요청의 결과인 경우에만 로딩 상태 해제
                    if (sRequestId === this._currentRequestIdB) {
                        oModel.setProperty("/loadingB", false);
                    }
                    
                    // 현재 요청이 완료된 경우에만 정리
                    if (sRequestId === this._currentRequestIdB) {
                        this._currentRequestB = null;
                        this._abortControllerB = null;
                    }
                }.bind(this));
        },

        /**
         * 두 에이전트 동시 실행
         * @param {string} sPrompt - 사용자 질문
         * @private
         */
        _executeBothAgents: function(sPrompt) {
            this._executeAgentA(sPrompt);
            this._executeAgentB(sPrompt);
        },

        /**
         * 에이전트 A 결과 처리 (테이블 데이터 추가)
         * @param {Object} result - 에이전트 결과
         * @param {number} processingTime - 처리 시간
         * @param {string} requestId - 요청 ID
         * @private
         */
        _processAgentAResult: function(result, processingTime, requestId) {
            if (requestId !== this._currentRequestIdA) {
                return;
            }

            const oModel = this.getView().getModel("text2sql");
            const processedResult = this._extractContent(result);
            const formattedSql = this._formatSQLAdvanced(processedResult.sql);
            const formattedSummary = this._formatSummary(processedResult.summary);
            const formattedTime = this._formatProcessingTime(processingTime);
            
            oModel.setProperty("/resultA", processedResult);
            oModel.setProperty("/formattedSqlA", formattedSql);
            oModel.setProperty("/formattedSummaryA", formattedSummary);
            oModel.setProperty("/processingTimeA", processingTime);
            oModel.setProperty("/formattedTimeA", formattedTime);
            
            // 테이블 데이터 설정 (추가)
            oModel.setProperty("/tableDataA", processedResult.tableData || []);
            oModel.setProperty("/showTableA", !!(processedResult.tableData && processedResult.tableData.length > 0));
            
            MessageToast.show(`Agent A 완료 (${formattedTime})`);
            this._checkComparisonReady();
        },

        /**
         * 에이전트 B 결과 처리 (테이블 데이터 추가)
         * @param {Object} result - 에이전트 결과
         * @param {number} processingTime - 처리 시간
         * @param {string} requestId - 요청 ID
         * @private
         */
        _processAgentBResult: function(result, processingTime, requestId) {
            if (requestId !== this._currentRequestIdB) {
                return;
            }

            const oModel = this.getView().getModel("text2sql");
            const processedResult = this._extractContent(result);
            const formattedSql = this._formatSQLAdvanced(processedResult.sql);
            const formattedSummary = this._formatSummary(processedResult.summary);
            const formattedTime = this._formatProcessingTime(processingTime);
            
            oModel.setProperty("/resultB", processedResult);
            oModel.setProperty("/formattedSqlB", formattedSql);
            oModel.setProperty("/formattedSummaryB", formattedSummary);
            oModel.setProperty("/processingTimeB", processingTime);
            oModel.setProperty("/formattedTimeB", formattedTime);
            
            // 테이블 데이터 설정 (추가)
            oModel.setProperty("/tableDataB", processedResult.tableData || []);
            oModel.setProperty("/showTableB", !!(processedResult.tableData && processedResult.tableData.length > 0));
            
            MessageToast.show(`Agent B 완료 (${formattedTime})`);
            this._checkComparisonReady();
        },

        /**
         * 비교 결과 준비 확인
         * @private
         */
        _checkComparisonReady: function() {
            const oModel = this.getView().getModel("text2sql");
            const oResultA = oModel.getProperty("/resultA");
            const oResultB = oModel.getProperty("/resultB");

            if (oResultA && oResultB) {
                this._generateSimpleComparison();
            }
        },

        /**
         * 간단한 비교 결과 생성
         * @private
         */
        _generateSimpleComparison: function() {
            const oModel = this.getView().getModel("text2sql");
            const iTimeA = oModel.getProperty("/processingTimeA");
            const iTimeB = oModel.getProperty("/processingTimeB");

            let sComparison;
            const timeDiff = Math.abs(iTimeA - iTimeB);
            const formattedDiff = this._formatProcessingTime(timeDiff);
            
            if (iTimeA < iTimeB) {
                sComparison = `Agent A가 ${formattedDiff} 더 빠름`;
            } else if (iTimeB < iTimeA) {
                sComparison = `Agent B가 ${formattedDiff} 더 빠름`;
            } else {
                sComparison = "처리 시간 동일";
            }

            oModel.setProperty("/comparisonResult", sComparison);
            oModel.setProperty("/showComparison", true);
        },

        /**
         * 응답 내용 추출 (테이블 데이터 추가)
         * @param {Object} result - AI 응답 결과
         * @returns {Object} 추출된 결과
         * @private
         */
        _extractContent: function(result) {
            console.log("result::", result);

            if (result.type === "error") {
                return {
                    hasError: true,
                    errorMessage: result.agent_result?.error || "오류가 발생했습니다.",
                    sql: "",
                    summary: "",
                    tableData: []  // 추가
                };
            }
            
            // 보안 위반 처리
            if (result.agent_result?.security_violation) {
                return {
                    hasError: true,
                    errorMessage: result.agent_result.executive_summary || "보안 정책에 따라 요청이 제한되었습니다.",
                    sql: "",
                    summary: "",
                    tableData: []  // 추가
                };
            }
            
            // 에이전트 상태별 처리
            if (result.agent_result?.status === "SECURITY_BLOCKED") {
                return {
                    hasError: true,
                    errorMessage: result.agent_result.executive_summary || "요청이 차단되었습니다.",
                    sql: "",
                    summary: "",
                    tableData: []  // 추가
                };
            }
            
            if (result.agent_result?.status === "error" || result.agent_result?.status === "ERROR") {
                return {
                    hasError: true,
                    errorMessage: result.agent_result.executive_summary || "처리 중 오류가 발생했습니다.",
                    sql: "",
                    summary: "",
                    tableData: []  // 추가
                };
            }
            
            // 정상 응답 처리 - SQL과 Summary 분리
            let sqlContent = "";
            let summaryContent = "";
            let tableData = [];  // 추가
            
            try {
                // Query에서 SQL 추출
                if (result.agent_result?.query) {
                    const queryData = JSON.parse(result.agent_result.query);
                    sqlContent = queryData.sql_query || "";
                }
                
                // Executive Summary에서 답변과 인사이트 추출
                if (result.agent_result?.executive_summary) {
                    const summaryData = JSON.parse(result.agent_result.executive_summary);
                    
                    // 답변과 인사이트를 하나의 텍스트로 합치기
                    let combinedSummary = "";
                    if (summaryData.answer) {
                        combinedSummary += summaryData.answer;
                    }
                    if (summaryData.insights && Array.isArray(summaryData.insights)) {
                        combinedSummary += "\n\n주요 인사이트:\n";
                        summaryData.insights.forEach((insight, index) => {
                            combinedSummary += `${index + 1}. ${insight}\n`;
                        });
                    }
                    summaryContent = combinedSummary;
                }
                
                // Query Result에서 테이블 데이터 추출 (추가)
                if (result.agent_result?.query_result) {
                    try {
                        tableData = JSON.parse(result.agent_result.query_result);
                        if (!Array.isArray(tableData)) {
                            tableData = [];
                        }
                    } catch (parseError) {
                        console.log("테이블 데이터 파싱 실패:", parseError);
                        tableData = [];
                    }
                }
                
            } catch (parseError) {
                console.error("JSON 파싱 오류:", parseError);
                // 파싱 실패 시 원본 데이터 사용
                sqlContent = result.agent_result?.query || "";
                summaryContent = result.agent_result?.executive_summary || "";
                tableData = [];  // 추가
            }

            return {
                hasError: false,
                errorMessage: "",
                sql: sqlContent,
                summary: summaryContent,
                tableData: tableData  // 추가
            };
        },

        /**
         * 테이블 HTML 포맷터 (뷰에서 사용)
         * @param {Array} data - 테이블 데이터
         * @returns {string} HTML 테이블
         */
        formatTableHTML: function(data) {
            if (!data || data.length === 0) return "";
            
            let html = "<table class='sapUiTable' style='width:100%; border-collapse: collapse;'>";
            
            // 헤더 생성
            html += "<thead><tr style='background-color: #f5f5f5;'>";
            Object.keys(data[0]).forEach(key => {
                html += `<th style='border: 1px solid #ddd; padding: 8px; text-align: left;'>${key}</th>`;
            });
            html += "</tr></thead>";
            
            // 데이터 행 생성
            html += "<tbody>";
            data.forEach(row => {
                html += "<tr>";
                Object.values(row).forEach(value => {
                    const formattedValue = this._formatTableCellValue(value);
                    html += `<td style='border: 1px solid #ddd; padding: 8px;'>${formattedValue}</td>`;
                });
                html += "</tr>";
            });
            html += "</tbody></table>";
            
            return html;
        },

        /**
         * 테이블 셀 값 포맷팅
         * @param {*} value - 셀 값
         * @returns {string} 포맷된 값
         * @private
         */
        _formatTableCellValue: function(value) {
            if (value === null || value === undefined) return "";
            
            // 숫자인 경우 천 단위 구분자 추가
            if (!isNaN(value) && !isNaN(parseFloat(value))) {
                const num = parseFloat(value);
                if (num > 1000) {
                    return num.toLocaleString('ko-KR');
                }
            }
            
            return value.toString();
        },

        /**
         * SQL 포맷팅
         * @param {string} sql - 원본 SQL
         * @returns {string} 포맷된 HTML
         * @private
         */
        _formatSQLAdvanced: function(sql) {
            if (!sql) return "";
            
            let formattedSql = sql.replace(/\s+/g, ' ').trim();
            
            // 서브쿼리 처리를 위한 괄호 매칭
            const formatWithIndentation = (text, indentLevel = 0) => {
                const indent = '  '.repeat(indentLevel);
                
                return text
                    .replace(/\bSELECT\b/gi, `\n${indent}SELECT`)
                    .replace(/\bFROM\b/gi, `\n${indent}FROM`)
                    .replace(/\bWHERE\b/gi, `\n${indent}WHERE`)
                    .replace(/\bGROUP\s+BY\b/gi, `\n${indent}GROUP BY`)
                    .replace(/\bHAVING\b/gi, `\n${indent}HAVING`)
                    .replace(/\bORDER\s+BY\b/gi, `\n${indent}ORDER BY`)
                    .replace(/\bLIMIT\b/gi, `\n${indent}LIMIT`)
                    .replace(/\bAND\b/gi, `\n${indent}  AND`)
                    .replace(/\bOR\b/gi, `\n${indent}  OR`)
                    .replace(/,\s*(?![^()]*\))/g, `,\n${indent}  `);
            };
            
            formattedSql = formatWithIndentation(formattedSql);
            formattedSql = formattedSql.replace(/^\n+/, '');
            
            // 나머지 하이라이팅은 동일...
            formattedSql = formattedSql
                .replace(/\b(SELECT|DISTINCT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|JOIN|LEFT JOIN|RIGHT JOIN|INNER JOIN|AS|IN|NOT|NULL|COUNT|SUM|AVG|MAX|MIN)\b/gi, 
                    '<span class="sql-keyword">$1</span>')
                .replace(/\b(AND|OR|NOT)\b/gi, 
                    '<span class="sql-operator">$1</span>')
                .replace(/('[^']*')/g, '<span class="sql-string">$1</span>')
                .replace(/\b(\d+)\b/g, '<span class="sql-number">$1</span>');
            
            return `<pre class="sql-code">${formattedSql}</pre>`;
        },

        /**
         * Summary 포맷팅
         * @param {string} summary - 원본 Summary
         * @returns {string} 포맷된 HTML
         * @private
         */
        _formatSummary: function(summary) {
            if (!summary) return "";
            
            // 줄바꿈을 <br>로 변환하고 기본 HTML 포맷팅
            let formattedSummary = summary
                .replace(/\n/g, '<br>')
                .replace(/(\d+\.\s)/g, '<strong>$1</strong>'); // 숫자 목록을 굵게
            
            return `<div class="summary-content">${formattedSummary}</div>`;
        },

        /**
         * 시간 포맷팅 (ms -> 분:초 형식)
         * @param {number} milliseconds - 밀리초
         * @returns {string} 포맷된 시간 문자열
         * @private
         */
        _formatProcessingTime: function(milliseconds) {
            if (milliseconds < 1000) {
                return milliseconds + "ms";
            }
            
            const seconds = Math.floor(milliseconds / 1000);
            const remainingMs = milliseconds % 1000;
            
            if (seconds < 60) {
                return seconds + "." + Math.floor(remainingMs / 100) + "초";
            }
            
            const minutes = Math.floor(seconds / 60);
            const remainingSeconds = seconds % 60;
            
            return minutes + "분 " + remainingSeconds + "초";
        },

        /**
         * 모든 요청 취소
         * @private
         */
        _cancelAllRequests: function() {
            if (this._abortControllerA) {
                this._abortControllerA.abort();
                console.log("에이전트 A 요청을 취소했습니다.");
            }
            if (this._abortControllerB) {
                this._abortControllerB.abort();
                console.log("에이전트 B 요청을 취소했습니다.");
            }
            
            // 새로운 요청 ID로 갱신 (이전 요청 결과 무시용)
            this._currentRequestIdA = this._generateRequestId();
            this._currentRequestIdB = this._generateRequestId();
        },

        /**
         * 요청 ID 생성
         * @returns {string} 고유한 요청 ID
         * @private
         */
        _generateRequestId: function() {
            return "req_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
        }
    });
});