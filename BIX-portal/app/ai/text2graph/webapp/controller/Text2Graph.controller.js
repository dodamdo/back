sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/EventBus",
    "bix/common/ai/service/AgentService"
], (Controller, MessageToast, JSONModel, EventBus, AgentService) => {
    "use strict";

    return Controller.extend("bix.ai.text2graph.controller.Text2Graph", {
        _oEventBus: EventBus.getInstance(),
        _oLoadedCard: null,

        onInit() {
            this._initModel();
        },

        onBeforeShow() {
            this._clearCard();
            this._initModel();
        },

        onGenerateChart() {
            const sQuestion = this._getModel().getProperty("/question");
            if (!sQuestion.trim()) {
                MessageToast.show("질문을 입력해주세요.");
                return;
            }
            this._generate(sQuestion);
        },

        onClearResult() {
            this._cancel();
            this._clearCard();
            this._initModel();
            MessageToast.show("초기화되었습니다.");
        },

        onExampleClick(oEvent) {
            const sQuestion = oEvent.getSource().getBindingContext("text2graph").getProperty("question");
            this._getModel().setProperty("/question", sQuestion);
            this._generate(sQuestion);
        },

        onSuggestionClick(oEvent) {
            const sSuggestion = oEvent.getSource().getTitle();
            this._getModel().setProperty("/question", sSuggestion);
            this._generate(sSuggestion);
        },

        formatTableHTML: function(data) {
            if (!data || data.length === 0) return "";
            
            let html = "<table style='width:100%; border-collapse:collapse; font-size:0.875rem;'>";
            html += "<thead><tr style='background:#f5f5f5;'>";
            Object.keys(data[0]).forEach(k => {
                html += `<th style='border:1px solid #ddd; padding:8px;'>${k}</th>`;
            });
            html += "</tr></thead><tbody>";
            data.forEach(row => {
                html += "<tr>";
                Object.values(row).forEach(v => {
                    const formatted = (v == null) ? "-" : 
                                    (typeof v === 'number') ? v.toLocaleString() : v.toString();
                    html += `<td style='border:1px solid #ddd; padding:8px;'>${formatted}</td>`;
                });
                html += "</tr>";
            });
            html += "</tbody></table>";
            return html;
        },

        _initModel() {
            this.getView().setModel(new JSONModel({
                question: "",
                loading: false,
                result: null,
                processingTime: 0,
                formattedTime: "",
                progressMessage: "",
                exampleQuestions: [
                    { question: "조직별 BR 추이 그래프", description: "조직별 BR(MM) 추세 분석" },
                    { question: "조직별 인건비, 투자비, 경비 그래프", description: "조직별 비용 구성 비교" }
                ]
            }), "text2graph");
        },

        _getModel() {
            return this.getView().getModel("text2graph");
        },

        _generate(sPrompt) {
            const oModel = this._getModel();
            const sRequestId = "req_" + Date.now();
            this._currentRequestId = sRequestId;
            
            oModel.setProperty("/loading", true);
            oModel.setProperty("/result", null);
            oModel.setProperty("/progressMessage", "질문을 분석하고 있습니다.");
            
            this._clearCard();
            this._abortController = new AbortController();
            
            const startTime = Date.now();
            
            AgentService.processInteraction({
                interaction: { type: "text2graph", timestamp: new Date().toISOString() },
                context: { userInput: sPrompt }
            }, {
                showBusyDialog: false,
                signal: this._abortController.signal,
                pollOptions: { pollInterval: 2000, maxTries: 60, initialDelay: 1000 }
            })
            .then(result => {
                if (sRequestId !== this._currentRequestId || this._abortController?.signal.aborted) return;
                
                const parsed = typeof result === 'string' ? JSON.parse(result) : result;
                this._process(parsed, Date.now() - startTime);
            })
            .catch(error => {
                if (sRequestId !== this._currentRequestId || error.name === 'AbortError') return;
                
                console.error("Text2Graph 오류:", error);
                this._process({
                    type: "error",
                    agent_result: { error: error.message || "차트 생성 중 오류가 발생했습니다." }
                }, Date.now() - startTime);
                MessageToast.show("오류가 발생했습니다.");
            })
            .finally(() => {
                if (sRequestId === this._currentRequestId) {
                    oModel.setProperty("/loading", false);
                    this._abortController = null;
                }
            });
        },

        _process(result, time) {
            const oModel = this._getModel();
            
            oModel.setProperty("/processingTime", time);
            oModel.setProperty("/formattedTime", this._formatTime(time));

            if (result.type === "error" || result.agent_result?.error) {
                oModel.setProperty("/result", {
                    hasError: true,
                    errorMessage: result.agent_result?.error || "알 수 없는 오류",
                    suggestions: ["데이터 범위를 명확히 지정해보세요", "더 간단한 질문으로 시도해보세요"]
                });

                return;
            }

            const agentResult = result.agent_result;
            
            // 데이터 파싱
            let chartData = [];
            try {
                chartData = typeof agentResult.executive_summary === 'string' 
                    ? JSON.parse(agentResult.executive_summary) 
                    : agentResult.executive_summary;
            } catch (e) {
                console.error("데이터 파싱 오류:", e);
            }

            const cardName = agentResult.card_name;
            
            if (!cardName || typeof cardName !== 'string') {
                oModel.setProperty("/result", {
                    hasError: true,
                    errorMessage: "카드 경로 정보가 없습니다.",
                    suggestions: ["다시 시도해주세요"]
                });
                return;
            }

            oModel.setProperty("/result", {
                hasError: false,
                chartTitle: "생성된 차트",  // 간단하게
                tableData: chartData
            });

            this._loadCard(cardName, chartData);
        },

        _loadCard(cardName, chartData) {
            const oContainer = this.byId("cardContainer");
            if (!oContainer) return;

            this._clearCard();

            sap.ui.require(["sap/ui/integration/widgets/Card"], (Card) => {
                const oCard = new Card({
                    manifest: `../bix/card/report/${cardName}/manifest.json`,
                    dataMode: "Active",
                    width: "100%"
                });

                this._oLoadedCard = oCard;
                oContainer.addItem(oCard);

                const componentId = this._extractComponentId(cardName);

                oCard.attachEvent("stateChanged", () => {
                    setTimeout(() => {
                        console.log("데이터 전달:", componentId);
                        
                        this._oEventBus.publish("aiReport", componentId, {
                            data: chartData,
                            org_tp: "delivery"
                        });
                        
                        console.log("EventBus 발행 완료");
                    }, 800);
                });
            });
        },

        _extractComponentId(cardPath) {
            const parts = cardPath.split("/");
            const lastPart = parts[parts.length - 1];
            return lastPart.replace(/([A-Z])/g, "-$1").toLowerCase().replace(/^-/, "").replace(/_/g, "-");
        },

        _clearCard() {
            const oContainer = this.byId("cardContainer");
            if (oContainer) oContainer.removeAllItems();

            if (this._oLoadedCard) {
                this._oLoadedCard.destroy();
                this._oLoadedCard = null;
            }
        },

        _cancel() {
            if (this._abortController) this._abortController.abort();
            this._currentRequestId = "cancelled_" + Date.now();
        },

        _formatTime(ms) {
            if (ms < 1000) return ms + "ms";
            const sec = Math.floor(ms / 1000);
            
            return sec < 60 ? sec + "." + Math.floor((ms % 1000) / 100) + "초" : Math.floor(sec / 60) + "분 " + (sec % 60) + "초";
        }
    });
});