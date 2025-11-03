sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, EventBus) {
    "use strict";

    return Controller.extend("bix.card.report.deliveryMonthlyContent1_1.Main", {
        _oEventBus: EventBus.getInstance(),
        _sOrgTp: undefined,

        onInit: function () {
            // 초기 모델 설정
            this.getView().setModel(new JSONModel({
                "title": "",
                "full": ""
            }), "LLMModel");

            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });
            
            this._oEventBus.subscribe("aireport", "infoSet", this._dataSetting, this);
        },

        /**
         * 조직 타입별 컴포넌트 ID 결정
         */
        _getComponentId: function(orgTp) {
            const baseId = "delivery-monthly-content1-1";
            
            // delivery와 account 타입일 때만 suffix 추가
            if (orgTp === "delivery" || orgTp === "account") {
                return baseId + "_" + orgTp;
            }
            
            // all 타입이거나 기타의 경우 기본 ID 사용
            return baseId;
        },

        /**
         * DB에서 컴포넌트 데이터 수신 처리
         */
        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            console.log("컴포넌트 데이터 수신:", sEventId, oEventData);
            
            if (oEventData && oEventData.data) {
                this._processComponentData(oEventData.data);
            }
        },

        /**
         * 컴포넌트 데이터 처리
         */
        _processComponentData: function(oData) {
            console.log("AI 인사이트 데이터:", oData);
            
            var oModel = this.getView().getModel("LLMModel");
            
            // 데이터 구조에 따른 처리
            let title = "";
            let full = "";
            
            if (oData.ai_content) {
                // ai_content 안에 데이터가 있는 경우
                title = oData.ai_content.title || "";
                full = oData.ai_content.full || "";
            }
            else if (oData.title && oData.full) {
                // 직접 title, full이 있는 경우
                title = oData.title;
                full = oData.full;
            }
            else if (typeof oData === 'string') {
                // 문자열인 경우 파싱
                var oReportData = this._parseReportContent(oData);
                title = oReportData.title;
                full = oReportData.full;
            }
            
            oModel.setProperty("/title", title);
            oModel.setProperty("/full", full);
            
            console.log("설정된 데이터:", { title, full });
        },
		
        /**
         * 세션 기반 데이터 설정
         */
        _dataSetting: function () {
            let oData = JSON.parse(sessionStorage.getItem("aiReport"));
            if (!oData) return;

            // 조직 타입별 동적 이벤트 구독
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
                
                // 조직 타입에 따른 컴포넌트 ID 결정
                const sComponentId = this._getComponentId(oData.org_tp);
                console.log("구독할 컴포넌트 ID:", sComponentId);
                
                // 동적으로 이벤트 구독
                this._oEventBus.subscribe("aiReport", sComponentId, this._onComponentDataReceived, this);
            }
            
            if (this.getView()._sOrgTp !== oData.org_tp) return;

            // 세션에서 컴포넌트 데이터 확인
            const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
            const sComponentId = this._getComponentId(oData.org_tp);
            
            if (oComponentData[sComponentId]) {
                console.log("세션에서 컴포넌트 데이터 로드:", sComponentId);
                this._processComponentData(oComponentData[sComponentId].result_data);
            }
            else {
                console.warn("세션에 해당 컴포넌트 데이터가 없습니다:", sComponentId);
                console.log("사용 가능한 컴포넌트들:", Object.keys(oComponentData));
            }
        },

        /**
         * 보고서 컨텐츠 내용 파싱
         */
        _parseReportContent: function (content) {
            try {
                if (typeof content === 'object') {
                    return {
                        title: content.title || content.제목 || "",
                        full: content.full || content.줄글 || ""
                    };
                }

                if (typeof content === 'string') {
                    // JavaScript 문자열 연결 형태 처리
                    if (content.includes("'\\n' +")) {
                        
                        // 문자열 연결 부분 제거 및 정리
                        let cleanedContent = content
                            .replace(/'\s*\\n'\s*\+/g, '')  
                            .replace(/^\s*'/, '')           
                            .replace(/'\s*$/, '')           
                            .replace(/\\n/g, '\n')          
                            .trim();
                        
                        content = cleanedContent;
                    }

                    if (content.trim().startsWith('{')) {
                        let fixed = content.replace(/\n/g, "");
                        var jsonData = JSON.parse(fixed);
                        return {
                            title: jsonData.title || jsonData.제목 || "",
                            full: jsonData.full || jsonData.줄글 || ""
                        };
                    }
                }
                return this._parseTextToStructure(content);
            } catch (error) {
                console.error("보고서 컨텐츠 내용 파싱 오류:", error);
                return {
                    title: "",
                    full: ""
                };
            }
        },

        /**
         * 텍스트를 구조화된 데이터로 변환
         */
        _parseTextToStructure: function (content) {
            var reportData = {
                title: "",
                full: ""
            };

            var lines = content.split('\n');
            var currentSection = "";

            for (var i = 0; i < lines.length; i++) {
                var line = lines[i].trim();
                if (!line) continue;

                if (line.toLowerCase().includes("title") || line.includes("제목")) {
                    currentSection = "title";
                    var titleMatch = line.match(/(?:title|제목)\s*:\s*(.+)/i);
                    if (titleMatch) {
                        reportData.title = titleMatch[1];
                    }
                    continue;
                }

                if (line.toLowerCase().includes("full") || line.includes("줄글") || line.includes("인사이트")) {
                    currentSection = "full";
                    var fullMatch = line.match(/(?:full|인사이트|줄글)\s*:\s*(.+)/i);
                    if (fullMatch) {
                        reportData.full = fullMatch[1];
                    }
                    continue;
                }

                if (currentSection === "title" && !reportData.title) {
                    reportData.title = line;
                }
                else if (currentSection === "full") {
                    reportData.full += (reportData.full ? "\n" : "") + line;
                }
            }

            return reportData;
        }
    });
});