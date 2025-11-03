sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
    "sap/ui/model/json/JSONModel"
], function (BaseController, EventBus, JSONModel) {
    "use strict";
    return BaseController.extend("bix.card.report.aiInsightBau.card", {
        _oEventBus: EventBus.getInstance(),

        onInit: function () {
            // 데이터 수집 객체 초기화
            this.collectData = {};
            this._eventArrived = { aiBauInsight: false, aiDTInsight: false };
            
            // 컴포넌트 데이터 이벤트 구독
            this._oEventBus.subscribe("aiReport", "ai-report", this._onDtInsightReceived, this);
            this._oEventBus.subscribe("aiReport", "ai-report-bau", this._onBauInsightReceived, this);
            // 카드 구독 완료 알림
            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });
        },

        _onBauInsightReceived: function(sChannelId, sEventId, oEventData) {
            if (oEventData && oEventData.data) {
                this._processBauInsight(oEventData.data);
            }
        },

        _onDtInsightReceived: function(sChannelId, sEventId, oEventData) {
            if (oEventData && oEventData.data) {
                this._processDtInsight(oEventData.data);
            }
        },

        _processBauInsight: function(oData) {
            const insight = (oData.ai_content && oData.ai_content.insight) || oData.insight;
            
            this.collectData.aiBauInsight = insight || null;
            this._eventArrived.aiBauInsight = true;
            this._updateModel();
        },

        _processDtInsight: function(oData) {
            const insight = (oData.ai_content && oData.ai_content.insight) || oData.insight;
            
            this.collectData.aiDTInsight = insight || null;
            this._eventArrived.aiDTInsight = true;
            this._updateModel();
        },

        _updateModel: function() {
            this.getView().setModel(new JSONModel(this.collectData), "LLMModel");
            
            // 두 인사이트 모두 도착했는지 확인
            if (this._eventArrived.aiBauInsight && this._eventArrived.aiDTInsight) {
                this.dataLoad();
                this._eventArrived = { aiBauInsight: false, aiDTInsight: false };
            }
        },

        dataLoad: function () {
            this._oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getViewName()
            });
        }
    });
});