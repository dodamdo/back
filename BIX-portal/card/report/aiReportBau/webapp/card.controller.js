sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules"
], function (BaseController, EventBus, JSONModel, Module) {
    "use strict";
    return BaseController.extend("bix.card.report.aiReportBau.card", {
        _oEventBus: EventBus.getInstance(),

        onInit: function () {
            this._oEventBus.subscribe("aiReport", "ai-report-bau", this._onComponentDataReceived, this);
            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });
        },

        /**
         * 컴포넌트 데이터 수신 처리
         */
        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            if (oEventData && oEventData.data) {
                this.getView().setModel(new JSONModel(oEventData.data), "LLMModel");
                Module.displayStatusForEmpty(this.getOwnerComponent().oCard, [oEventData.data], this.byId("cardContent"));
            }

            this.dataLoad();
        },

        /**
         * 카드 로딩 완료 알림
         */
        dataLoad: function () {
            this._oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getViewName()
            });
        }
    });
});