sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/format/NumberFormat",
    "bix/common/library/control/Modules"
], function (BaseController, EventBus, JSONModel, NumberFormat, Module) {
    "use strict";
    return BaseController.extend("bix.card.report.scheduledBiddingProjects.card", {
        _oEventBus: EventBus.getInstance(),

        onInit: function () {
            this._oEventBus.subscribe("aiReport", "scheduled-bidding-dt", this._onComponentDataReceived, this);
            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });
        },

        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            if (oEventData && oEventData.data && Array.isArray(oEventData.data) && oEventData.data.length > 0) {
                this._modelSetting(oEventData.data);
                Module.displayStatusForEmpty(this.byId("table"), oEventData.data, this.byId("cardContent"));
            } else {
                this._setEmptyData();
            }
            this.dataLoad();
        },

        _setEmptyData: function() {
            this.getView().setModel(new JSONModel([]), "model");
            this._setTableVisibleRows(1);
            this._updateSubtitle(0, 0);
            Module.displayStatusForEmpty(this.byId("table"), [], this.byId("cardContent"));
        },

        _modelSetting: function (aResult) {
            // 총 건수/금액 계산
            let iCount = aResult.reduce((sum, item) => sum + (item.record_count || 0), 0);
            let iAmount = aResult.reduce((sum, item) => sum + (Number(item.TOTAL_TARGET_AMT) / 100000000 || 0), 0);

            // 데이터 복사 및 정렬
            let oModel = [...aResult];
            
            // 기타를 최하단으로 정렬
            oModel.sort((a, b) => {
                if (a.BIZ_OPP_NM === '기타' && b.BIZ_OPP_NM !== '기타') return 1;
                if (a.BIZ_OPP_NM !== '기타' && b.BIZ_OPP_NM === '기타') return -1;
                return 0;
            });

            // Account 코드 정리
            oModel.forEach(item => {
                item.BIZ_TP_ACCOUNT_NM = item.BIZ_TP_ACCOUNT_NM ? item.BIZ_TP_ACCOUNT_NM.slice(4) : '';
            });

            // 5번째 이후 데이터 처리
            if (oModel[4]) {
                oModel.etcName = oModel[4].BIZ_TP_ACCOUNT_NM;
                oModel.etcCount = parseInt(oModel[4].RECORD_COUNT) || 1;
                oModel.etcAmount = oModel[4].TOTAL_TARGET_AMT;
                oModel.splice(4, 1);
            }

            this.getView().setModel(new JSONModel(oModel), "model");
            this._setTableVisibleRows(oModel.length || 1);
            this._setTableMergeColor();
            this._updateSubtitle(iAmount, iCount);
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

        _setTableVisibleRows: function(rowCount) {
            const oTable = this.byId("table");
            oTable.setVisibleRowCountMode("Fixed");
            oTable.setVisibleRowCount(rowCount);
        },

        _setTableMergeColor: function() {
            const oTable = this.byId("table");
            Module.setTableMergeWithAltColor(oTable, "model");
        },

        _updateSubtitle: function(amount, count) {
            const subTitle = `(총 ${amount.toFixed(2)}억원 / ${count}건)`;
            const header = this.getOwnerComponent().oCard.getAggregation("_header");
            if (header) {
                header.setProperty("subtitle", subTitle);
            }
        },

        onRowsUpdated: function (oEvent) {
            this._setTableMergeColor();
        },

        dataLoad: function () {
            this._oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getViewName()
            });
        }
    });
});