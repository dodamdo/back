sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules"
], function (BaseController, EventBus, JSONModel, Module) {
    "use strict";
    return BaseController.extend("bix.card.report.aiReport.card", {
        _oEventBus: EventBus.getInstance(),

        onInit: function () {
            this._oEventBus.subscribe("aiReport", "ai-report", this._onComponentDataReceived, this);
            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });
        },

        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            if (oEventData && oEventData.data) {
                this.getView().setModel(new JSONModel(oEventData.data), "LLMModel");
                Module.displayStatusForEmpty(this.getOwnerComponent().oCard, [oEventData.data], this.byId("cardContent"));
            }
            
            this.dataLoad();
        },

        dataLoad: function () {
            this._oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getViewName()
            });
        }
    });
});