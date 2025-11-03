sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/format/NumberFormat",
	"sap/ui/core/EventBus",
	"bix/common/library/control/Modules"
], function (Controller, JSONModel, NumberFormat, EventBus, Module) {
	"use strict";

	return Controller.extend("bix.card.report.deliveryMonthlyContent1_2.Main", {
		_oEventBus: EventBus.getInstance(),
		_sOrgTp: undefined,

		onInit: function () {
			this._oEventBus.publish("aireport", "isCardSubscribed", {
				cardId: this.getView().getViewName()
			});
			
			this._oEventBus.subscribe("aiReport", "delivery-monthly-content1-2", this._onComponentDataReceived, this);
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
		 * @param {Array} aData - 컴포넌트 데이터 배열
		 */
		_processComponentData: function(aData) {
			if (!Array.isArray(aData) || aData.length === 0) {
				console.warn("데이터가 없습니다:", aData);
				return;
			}
			
			// 첫 번째 데이터 사용
			const oModelData = aData[0];
			
			// 조직별 visibility 설정
			this._setVisibility();
			
			// 모델에 데이터 설정
			this.getView().setModel(new JSONModel(oModelData), "Model");
		},

		/**
		 * 세션 데이터 기반 설정
		 */
		_dataSetting: function () {
			const oData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");
			
			if (!this.getView()._sOrgTp) {
				this.getView()._sOrgTp = oData.org_tp;
			}
			if (this.getView()._sOrgTp !== oData.org_tp) return;

			// visibility 설정
			this._setVisibility();

			// 세션에서 컴포넌트 데이터 확인
			const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
			const sComponentId = "delivery-monthly-content1-2";
			
			if (oComponentData[sComponentId]) {
				console.log("세션에서 컴포넌트 데이터 로드:", sComponentId);
				this._processComponentData(oComponentData[sComponentId].result_data);
			}
		},

		/**
		 * 조직별 가시성 설정
		 */
		_setVisibility: function() {
			const oData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");
			
			this.getView().setModel(new JSONModel({
				profitVisible: false
			}), "viewModel");

			// 전사 조직(org_id=5)이고 type이 all인 경우에만 profit 표시
			if (oData.orgId === "5" && oData.org_tp === "all") {
				this.getView().getModel("viewModel").setProperty("/profitVisible", true);
			}
		},

		/**
		 * 숫자 포맷팅
		 */
		onFormatPerformance: function (iValue) {
			if (iValue === 0) {
				return "-";
			}
			var oNumberFormat = NumberFormat.getFloatInstance({
				groupingEnabled: true,
				groupingSeparator: ',',
				groupingSize: 3,
			});
			return oNumberFormat.format(iValue);
		},

		/**
		 * 백엔드에서 가져온 데이터 테이블에 바인딩 할 수 있게 배열형태로 parsing
		 * @param {Object} oRaw 
		 * @returns {Array}
		 */
		_convertData: function (oRaw) {
			const oSessionData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");

			const mapping = [
				{ type: "매출", key: "sale" },
				{ type: "마진", key: "margin" },
				{ type: "마진율", key: "margin_rate" },
				{ type: "SG&A", key: "sga" },
				{ type: "공헌이익", key: "contribytion" },
				{ type: "영업이익", key: "profit" },
				{ type: "영업이익률", key: "profit_rate" },
				{ type: "BR", key: "br" },
				{ type: "RoHC", key: "rohc" },
				{ type: "DT매출", key: "dt" },
				{ type: "Offshoring", key: "offshoring" },
				{ type: "Non-MM", key: "nonMM" },
			];

			let mappingFiltered = mapping;
			if (oSessionData.org_tp !== 'all') {
				mappingFiltered = mapping.filter(item => item.key !== "profit" && item.key !== "profit_rate");
			}

			return mappingFiltered.map(item => ({
				type: item.type,
				amount: oRaw[item.key] !== undefined && oRaw[item.key] !== null || oRaw[item.key] === 0 ? oRaw[item.key] : "-",
				yoy: oRaw[item.key + "_yoy"] !== undefined && oRaw[item.key + "_yoy"] !== null || oRaw[item.key + "_yoy"] === 0 ? oRaw[item.key + "_yoy"] : "-"
			}));
		}
	});
});