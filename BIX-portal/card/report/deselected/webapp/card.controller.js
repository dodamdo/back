sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/format/NumberFormat",
    "bix/common/library/control/Modules"
], function (BaseController, EventBus, JSONModel, NumberFormat, Module) {
    "use strict";
    return BaseController.extend("bix.card.report.deselected.card", {
        _oEventBus: EventBus.getInstance(),

        onInit: function () {
            this._oEventBus.subscribe("aiReport", "deselected-dt", this._onComponentDataReceived, this);
            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });
        },

        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            if (oEventData && oEventData.data && Array.isArray(oEventData.data) && oEventData.data.length > 0) {
                this._modelSetting(oEventData.data);
                Module.displayStatusForEmpty(this.getOwnerComponent().oCard, oEventData.data, this.byId("cardContent"));
            }
            else {
                this._setEmptyData();
            }
            this.dataLoad();
        },

        _setEmptyData: function() {
            const oEmptyModel = {
                iCount: 0,
                iAmount: 0,
                iTotalAmount: 0,
                first: null,
                second: null,
                third: null,
                forth: null
            };

            this._oEventBus.publish("aiReport", "deselData", oEmptyModel);
            this.getOwnerComponent().setModel(new JSONModel(oEmptyModel), "Model");
            this._updateSubtitle(0, 0);
            Module.displayStatusForEmpty(this.getOwnerComponent().oCard, [], this.byId("cardContent"));
        },

        _modelSetting: function (aResult) {
            // 총 건수/금액 계산
            let iCount = aResult.reduce((sum, item) => sum + item.RECORD_COUNT, 0);
            let iAmount = aResult.reduce((sum, item) => sum + Number(item.TOTAL_TARGET_AMT) / 100000000, 0);

            // 실주 사유 빈값 처리
            aResult.forEach(item => {
                if (!item.DESELECTED_REASON) item.DESELECTED_REASON = "없음";
            });

            // 수주금액순 정렬 및 억원 변환 (기타 항목 고려)
            aResult.sort((a, b) => {
                // '기타' 항목은 무조건 맨 아래
                const aIsEtc = (a.biz_opp_nm === '기타' || a.BIZ_OPP_NM === '기타');
                const bIsEtc = (b.biz_opp_nm === '기타' || b.BIZ_OPP_NM === '기타');
                
                if (aIsEtc && !bIsEtc) return 1;  // a가 기타면 뒤로
                if (!aIsEtc && bIsEtc) return -1; // b가 기타면 뒤로
                
                // 둘 다 '기타'가 아니거나 둘 다 '기타'인 경우 금액순 정렬
                return b.TOTAL_TARGET_AMT - a.TOTAL_TARGET_AMT;
            })
            .forEach(item => item.TOTAL_TARGET_AMT = (item.TOTAL_TARGET_AMT / 100000000).toFixed(1));

            // Account 코드 정리
            aResult.forEach(item => {
                item.BIZ_TP_ACCOUNT_NM = item.BIZ_TP_ACCOUNT_NM ? item.BIZ_TP_ACCOUNT_NM.slice(4) : '';
            });

            // Deal Stage 별 라벨 및 텍스트 설정
            aResult.forEach(item => {
                item.REASON_LABEL = item.DEAL_STAGE_CD === "Deselected" ? "포기 사유" : "실주 사유";
                item.TOTAL_TEXT = this._formatTotal(item.TOTAL_TARGET_AMT, item.DESELECTED_REASON, item.DEAL_STAGE_CD);
            });

            // 모델 생성
            let oModel = {
                iCount: iCount || 0,
                iAmount: this._formatAmountTotal(iAmount.toFixed()) || 0,
                first: aResult[0] || null,
                second: aResult[1] || null,
                third: aResult[2] || null,
                forth: aResult[3] || null,
                iTotalAmount: this._formatAmountTotal(iAmount.toFixed()) || 0
            };

            if (aResult[4]) {
                oModel.etcName = aResult[4].BIZ_TP_ACCOUNT_NM;
                oModel.etcCount = aResult[4].RECORD_COUNT;
                oModel.etcAmount = aResult[4].TOTAL_TARGET_AMT;
                oModel.etcReason = aResult[4].DESELECTED_REASON || "없음";
            }

            this._oEventBus.publish("aiReport", "deselData", oModel);
            this.getOwnerComponent().setModel(new JSONModel(oModel), "Model");
            this._updateSubtitle(iAmount, iCount);
        },

        _formatTotal: function (sValue, sReasonLabel, sReason) {
            if (!sValue) return;
            
            let fNumber = parseFloat(sValue);
            let oFormatter = NumberFormat.getFloatInstance({
                minFractionDigits: 0,
                maxFractionDigits: Number.isInteger(fNumber) ? 0 : 1,
                groupingEnabled: true
            });
            
            let formattedValue = oFormatter.format(Number.isInteger(fNumber) ? fNumber : Math.floor(sValue * 10) / 10);
            return `(${formattedValue}억, ${sReasonLabel} (${sReason || ""}))`;
        },

        _formatAmountTotal: function (sValue) {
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

        dataLoad: function () {
            this._oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getViewName()
            });
        }
    });
});