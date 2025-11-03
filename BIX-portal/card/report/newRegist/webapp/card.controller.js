sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/format/NumberFormat",
    "bix/common/library/control/Modules"
], function (BaseController, EventBus, JSONModel, NumberFormat, Module) {
    "use strict";
    return BaseController.extend("bix.card.report.newRegist.card", {
        _oEventBus: EventBus.getInstance(),

        onInit: function () {
            this._oEventBus.subscribe("aiReport", "new-regist-dt", this._onComponentDataReceived, this);
            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });
        },

        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            if (oEventData && oEventData.data && Array.isArray(oEventData.data) && oEventData.data.length > 0) {
                this._modelSetting(oEventData.data);
                Module.displayStatusForEmpty(this.getOwnerComponent().oCard, oEventData.data, this.byId("cardContent"));
            } else {
                this._setEmptyData();
            }
            this.dataLoad();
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

            this._oEventBus.publish("aiReport", "newData", oEmptyModel);
            this.getOwnerComponent().setModel(new JSONModel(oEmptyModel), "Model");
            this._updateSubtitle(0, 0);
            this._setUIModel("(총 0억원 / 0건)");
            Module.displayStatusForEmpty(this.getOwnerComponent().oCard, [], this.byId("cardContent"));
        },

        _modelSetting: function (aResult) {
            // 총 건수/금액 계산
            let iCount = aResult.length;
            let iAmount = aResult.reduce((sum, item) => sum + Number(item.TOTAL_TARGET_AMT), 0);

            // 억원 변환 및 수주금액순 정렬
            aResult.sort((a, b) => parseFloat(b.TOTAL_TARGET_AMT) - parseFloat(a.TOTAL_TARGET_AMT));

            // 기타를 최하단으로 정렬
            aResult.sort((a, b) => {
                if (a.BIZ_OPP_NM === '기타' && b.BIZ_OPP_NM !== '기타') return 1;
                if (a.BIZ_OPP_NM !== '기타' && b.BIZ_OPP_NM === '기타') return -1;
                return 0;
            });

            // Account 코드 정리
            aResult.forEach(item => {
                item.BIZ_TP_ACCOUNT_NM = item.BIZ_TP_ACCOUNT_NM ? item.BIZ_TP_ACCOUNT_NM.slice(4) : '';
            });

            // 모델 생성
            let oModel = {
                iCount: iCount || 0,
                iAmount: this._formatTotal(iAmount.toFixed()) || 0,
                first: aResult[0] || null,
                second: aResult[1] || null,
                third: aResult[2] || null,
                forth: aResult[3] || null
            };

            if (aResult[4]) {
                oModel.etcName = aResult[4].BIZ_TP_ACCOUNT_NM;
                oModel.etcCount = iCount - 4;
                oModel.etcAmount = aResult[4].TOTAL_TARGET_AMT;
            }

            this._oEventBus.publish("aiReport", "newData", oModel);
            this.getOwnerComponent().setModel(new JSONModel(oModel), "Model");
            
            const subTitle = `(총 ${iAmount.toFixed(2)}억원 / ${iCount}건)`;
            this._updateSubtitle(iAmount, iCount);
            this._setUIModel(subTitle);
        },

        _formatTotal: function (sValue) {
            if (!sValue) return;
            
            let fNumber = parseFloat(sValue);
            let oFormatter = NumberFormat.getFloatInstance({
                minFractionDigits: 0,
                maxFractionDigits: Number.isInteger(fNumber) ? 0 : 1,
                groupingEnabled: true
            });
            return oFormatter.format(Number.isInteger(fNumber) ? fNumber : Math.floor(sValue * 10) / 10);
        },

        _updateSubtitle: function(amount, count) {
            const subTitle = `(총 ${amount.toFixed(2)}억원 / ${count}건)`;
            const header = this.getOwnerComponent().oCard.getAggregation("_header");
            if (header) {
                header.setProperty("subtitle", subTitle);
            }
        },

        _setUIModel: function(headerText) {
            this.getView().setModel(new JSONModel({ header: headerText }), "uiModel");
        },

        dataLoad: function () {
            this._oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getViewName()
            });
        }
    });
});