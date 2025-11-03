sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.report.deliveryMonthlyContent2_3.card", {
        _oEventBus: EventBus.getInstance(),
        _sOrgTp: undefined,

        onInit: function () {
            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });

            this._oEventBus.subscribe("aiReport", "delivery-monthly-content2-3", this._onComponentDataReceived, this);
            this._oEventBus.subscribe("aireport", "infoSet", this._dataSetting, this);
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
            try {
                Module.displayStatusForEmpty(this.byId("table"), oData, this.byId("cardContent"));

                this.getView().setModel(new JSONModel(oData), "Model");
                this.byId("table").setVisibleRowCountMode("Fixed");
                this.byId("table").setVisibleRowCount(oData.length);
            } catch (error) {
                console.error("컴포넌트 데이터 처리 오류:", error);
                Module.displayStatusForError(this.byId("table"), "ERROR", this.byId("cardContent"));
            }
        },

        /**
         * 기존 방식 처리
         */
        _dataSetting: function () {
            let oData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");
            
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
            }
            if (this.getView()._sOrgTp !== oData.org_tp) return;

            // 세션에서 컴포넌트 데이터 확인
            const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
            const sComponentId = "delivery-monthly-content2-3";
            
            if (oComponentData[sComponentId]) {
                console.log("세션에서 컴포넌트 데이터 로드:", sComponentId);
                this._processComponentData(oComponentData[sComponentId].result_data);
                return;
            }
        },
        
        onFormatPerformance: function (iValue, sType) {
            if (sType === "percent") {
                // 단위 조정(% 사용 소숫점 2번째까지 사용)

                var oNumberFormat = NumberFormat.getPercentInstance({
                    groupingSeparator: ',',
                    decimals: 1
                });
                return oNumberFormat.format(iValue);
            }
            else if (sType === "figure") {
                var oNumberFormat = NumberFormat.getFloatInstance({
                    groupingSeparator: ',',
                    decimals: 2
                });
                return oNumberFormat.format(iValue);
            }
            else {
                var oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                    decimals: 2
                });
                return oNumberFormat.format(iValue);
            }
        }
    });
});