sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/format/NumberFormat",
    "bix/common/library/control/Modules"
], function (BaseController, EventBus, JSONModel, NumberFormat, Module) {
    "use strict";
    return BaseController.extend("bix.card.report.completedContractBau.card", {
        _oEventBus: EventBus.getInstance(),

        onInit: function () {
            this._oEventBus.subscribe("aiReport", "completed-contract-bau", this._onComponentDataReceived, this);
            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });
        },

        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            if (oEventData && oEventData.data) {
                this._processComponentData(oEventData.data);
                Module.displayStatusForEmpty(this.getOwnerComponent().oCard, oEventData.data, this.byId("cardContent"));
            }
            this.dataLoad();
        },

        _processComponentData: function(aResult) {
            if (!Array.isArray(aResult) || aResult.length === 0) {
                this._setEmptyData();
                return;
            }

            Module.displayStatusForEmpty(this.getOwnerComponent().oCard, aResult, this.byId("cardContent"));
            this._modelSetting(aResult);
        },

        _setEmptyData: function() {
            const oEmptyModel = {
                iCount: 0,
                iAmount: 0,
                first: null,
                second: null,
                third: null,
                forth: null
            };

            this._oEventBus.publish("aiReport", "comBauData", oEmptyModel);
            this.getOwnerComponent().setModel(new JSONModel(oEmptyModel), "Model");
            
            if (this.getOwnerComponent().oCard.getAggregation("_header")) {
                this.getOwnerComponent().oCard.getAggregation("_header").setProperty("subtitle", "(총 0억원 / 0건)");
            }
        },

        _modelSetting: function (aResult) {
            // 총 건수
            let iCount = 0;
            aResult.forEach((oResult) => iCount += oResult.RECORD_COUNT);

            // 총 금액
            let iAmount = 0;
            aResult.forEach((oResult) => iAmount += Number(oResult.TOTAL_TARGET_AMT) / 100000000);

            // 수주금액순 정렬
            aResult.sort((a, b) => b.TOTAL_TARGET_AMT - a.TOTAL_TARGET_AMT);
            
            // 억 정리
            aResult.forEach((oResult) => oResult.TOTAL_TARGET_AMT = (oResult.TOTAL_TARGET_AMT / 100000000).toFixed(1));

            // 기타를 최하단으로 정렬
            aResult.sort((a, b) => {
                if (a.BIZ_OPP_NM === '기타' && b.BIZ_OPP_NM !== '기타') return 1;
                if (a.BIZ_OPP_NM !== '기타' && b.BIZ_OPP_NM === '기타') return -1;
                return 0;
            });

            // Account 코드 삭제
            aResult.forEach(a => {
                if (a.BIZ_TP_ACCOUNT_NM) {
                    a.BIZ_TP_ACCOUNT_NM = a.BIZ_TP_ACCOUNT_NM.slice(4);
                }
                else {
                    a.BIZ_TP_ACCOUNT_NM = '';
                }
            });

            // 모델용 객체 생성
            let oModel = {
                iCount: iCount || 0,
                iAmount: this._formatTotal(iAmount.toFixed()) || 0,
                first: aResult[0] || null,
                second: aResult[1] || null,
                third: aResult[2] || null,
                forth: aResult[3] || null
            };

            if (aResult[4]) {
                oModel["etcName"] = aResult[4].BIZ_TP_ACCOUNT_NM;
                oModel["etcCount"] = aResult[4].RECORD_COUNT;
                oModel["etcAmount"] = aResult[4].TOTAL_TARGET_AMT;
            }

            // 헤더 모델에 데이터 전송
            this._oEventBus.publish("aiReport", "comBauData", oModel);
            this.getOwnerComponent().setModel(new JSONModel(oModel), "Model");

            let subTitle = `(총 ${iAmount.toFixed(2)}억원 / ${iCount}건)`;
            if (this.getOwnerComponent().oCard.getAggregation("_header")) {
                this.getOwnerComponent().oCard.getAggregation("_header").setProperty("subtitle", subTitle);
            }
        },

        _formatTotal: function (sValue) {
            if (!sValue) return;

            let fNumber = parseFloat(sValue);
            if (Number.isInteger(fNumber)) {
                let oFormatter = NumberFormat.getFloatInstance({
                    groupingEnabled: true
                });
                return oFormatter.format(fNumber);
            }
            else {
                let fTruncated = Math.floor(sValue * 10) / 10;
                let oFormatter = NumberFormat.getFloatInstance({
                    minFractionDigits: 0,
                    maxFractionDigits: 1,
                    groupingEnabled: true
                });
                return oFormatter.format(fTruncated);
            }
        },

        dataLoad: function () {
            this._oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getViewName()
            });
        }
    });
});