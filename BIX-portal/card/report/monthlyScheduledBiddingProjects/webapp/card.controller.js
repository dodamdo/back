sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
    "bix/common/library/control/Modules",
    "sap/ui/model/json/JSONModel"
], function (BaseController, EventBus, Module, JSONModel) {
    "use strict";
    
    return BaseController.extend("bix.card.report.monthlyScheduledBiddingProjects.card", {
        _oEventBus: EventBus.getInstance(),

        onInit: function () {
            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });

            this._oEventBus.subscribe("aiReport", "monthly-scheduled-bidding", this._onComponentDataReceived, this);
            this._oEventBus.subscribe("aireport", "infoSet", this._dataSetting, this);
        },

        /**
         * DB에서 컴포넌트 데이터 수신 처리
         */
        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            console.log("컴포넌트 데이터 수신:", sEventId, oEventData);
            
            if (oEventData && oEventData.data) {
                this._processComponentData(oEventData.data);
            } else {
                this._setEmptyModel();
            }
        },

        /**
         * 컴포넌트 데이터 처리
         */
        _processComponentData: function(oData) {
            console.log("월별 스케줄된 입찰 프로젝트 데이터:", oData);

            Module.displayStatusForEmpty(this.byId("table"), oData, this.byId("cardContent"));

            if (!oData || oData.length === 0) {
                this._setEmptyModel();
                return;
            }

            this._modelSetting(oData);
        },

        /**
         * 세션 기반 데이터 설정
         */
        _dataSetting: function () {
            const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
            const sComponentId = "monthly-scheduled-bidding";
            
            if (oComponentData[sComponentId]) {
                console.log("세션에서 컴포넌트 데이터 로드:", sComponentId);
                this._processComponentData(oComponentData[sComponentId].result_data);
            }
        },

        /**
         * 모델 설정
         */
        _modelSetting: function (oData) {
            let aResult = [...oData]; // 원본 데이터 복사

            // Account 코드 삭제
            aResult.forEach(a => {
                if (a.biz_tp_account_nm && a.biz_tp_account_nm.length > 4) {
                    a.biz_tp_account_nm = a.biz_tp_account_nm.slice(4);
                }
            });

            let topPart, etcPart;
            if (aResult.length > 4) {
                topPart = aResult.slice(0, 4);
                etcPart = aResult.slice(4);
            } else {
                topPart = aResult;
            }

            if (etcPart && etcPart.length > 0) {
                // 기타 총 금액 합산
                let ietcAmount = 0;
                etcPart.forEach((oResult) => ietcAmount += Number(oResult.rodr_amt));
                topPart['majorAccount'] = etcPart[0].biz_tp_account_nm;
                topPart['count'] = etcPart.length;
                topPart['total'] = ietcAmount.toFixed(0);
            }

            let oTable = this.byId("table");
            if (oTable) {
                oTable.setVisibleRowCountMode("Fixed");
                oTable.setVisibleRowCount(topPart.length);
                this.getView().setModel(new JSONModel(topPart), "model");
                Module.setTableMergeWithAltColor(oTable, "model");
            }

            console.log("테이블 모델 설정 완료:", topPart);
        },

        /**
         * 빈 모델 설정
         */
        _setEmptyModel: function() {
            let oTable = this.byId("table");
            if (oTable) {
                oTable.setVisibleRowCountMode("Fixed");
                oTable.setVisibleRowCount(0);
                this.getView().setModel(new JSONModel([]), "model");
            }
        },

        /**
         * 테이블 행 업데이트 처리
         */
        onRowsUpdated: function (oEvent) {
            let oTable = this.byId("table");
            Module.setTableMergeWithAltColor(oTable);
        }
    });
});