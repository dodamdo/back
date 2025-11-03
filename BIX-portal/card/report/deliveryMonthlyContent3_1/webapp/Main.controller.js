sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/format/NumberFormat",
	"sap/ui/core/EventBus",
	"bix/common/library/control/Modules"
], function (Controller, JSONModel, NumberFormat, EventBus, Module) {
	"use strict";

	return Controller.extend("bix.card.report.deliveryMonthlyContent3_1.Main", {
		_oEventBus: EventBus.getInstance(),
		_sOrgTp: undefined,

		onInit: function () {
			this._oEventBus.publish("aireport", "isCardSubscribed", {
				cardId: this.getView().getViewName()
			});
			
			this._oEventBus.subscribe("aiReport", "delivery-monthly-content3-1", this._onComponentDataReceived, this);
			this._oEventBus.subscribe("aireport", "infoSet", this._dataSetting, this);
		},

		/**
		 * 컴포넌트 데이터 수신 처리
		 * @param {string} sChannelId - 채널 ID
		 * @param {string} sEventId - 이벤트 ID (컴포넌트 ID)
		 * @param {Object} oEventData - 이벤트 데이터
		 */
		_onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
			console.log("컴포넌트 데이터 수신:", sEventId, oEventData);
			
			// 받은 데이터를 현재 카드에 적용
			this._processComponentData(oEventData.data);
		},

		/**
		 * 컴포넌트 데이터 처리
		 * @param {Object|Array} oData - 컴포넌트 데이터
		 */
		_processComponentData: function(oData) {
			try {
				// 모듈을 이용한 빈 데이터 처리
				Module.displayStatusForEmpty(this.getOwnerComponent(), oData, this.byId("cardContent"));
				
				// 모델 설정
				this.getView().setModel(new JSONModel(oData), "Model");
				console.log("컴포넌트 데이터 처리 완료");
			} catch (error) {
				console.error("컴포넌트 데이터 처리 오류:", error);
			}
		},

		_dataSetting: function () {
			let oData = JSON.parse(sessionStorage.getItem("aiReport"));
			if (!this.getView()._sOrgTp) {
				this.getView()._sOrgTp = oData.org_tp;
			}
			if (this.getView()._sOrgTp !== oData.org_tp) return;

			// 세션에서 컴포넌트 데이터 확인
			const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
			const sComponentId = "delivery-monthly-content3-1";
			
			if (oComponentData[sComponentId]) {
				console.log("세션에서 컴포넌트 데이터 로드:", sComponentId);
				this._processComponentData(oComponentData[sComponentId].result_data);
			}
		},
		
		onFormatPerformance: function (iValue, sType) {
			if (sType === "percent") { 
				var oNumberFormat = NumberFormat.getFloatInstance({ // 이미 백분율로 들어오고 있으므로, Percent 포맷팅 불필요
					groupingSeparator: ',',
					decimals: 2
				});
				return oNumberFormat.format(iValue) + "%";
			}
			else if (sType === "number") {
				var oNumberFormat = NumberFormat.getFloatInstance({
					groupingSeparator: ',',
					decimals: 0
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