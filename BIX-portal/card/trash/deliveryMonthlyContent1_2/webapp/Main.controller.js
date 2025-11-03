sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/odata/v4/ODataModel",
	"sap/ui/core/format/NumberFormat",
	"sap/ui/core/EventBus",
	"bix/common/library/control/Modules"
], function (Controller, JSONModel, ODataModel, NumberFormat, EventBus, Module) {
	"use strict";

	return Controller.extend("bix.card.deliveryMonthlyContent1_2.Main", {
		_oEventBus: EventBus.getInstance(),
		_sOrgTp: undefined,


		onInit: function () {
			this._oEventBus.publish("aireport", "isCardSubscribed", {
				cardId: this.getView().getViewName()
			});
			this._oEventBus.subscribe("aireport", "deliContent1_2", this._modelSetting, this);
			this._oEventBus.subscribe("aireport", "setBusy", this._setBusy, this);
			this._setModel();
		},

		_dataSetting: async function () {
			let oData = JSON.parse(sessionStorage.getItem("aiReport"));
			let iYear = oData.year;
			let sMonth = oData.month
			let sOrgId = oData.orgId;
			let sOrgType = oData.type;
			this.getView().setModel(new JSONModel({
				profitVisible: false
			}), "viewModel")
			if (sOrgId === "5" && sOrgType === "delivery") {
				this.getView().getModel("viewModel").setProperty("/profitVisible", true)
			}

			const oModel = new ODataModel({
				serviceUrl: "../odata/v4/pl_api/",
				synchronizationMode: "None",
				operationMode: "Server"
			});

			let sPath = `/get_actual_m_pl_oi(year='${iYear}',month='${sMonth}',org_id='${sOrgId}',org_tp='${sOrgType}')`

			await oModel.bindContext(sPath).requestObject().then(
				function (aResult) {
					Module.displayStatusForEmpty(this.getOwnerComponent().oCard, aResult.value, this.byId("cardContent"));

					this._modelSetting(aResult.value);
				}.bind(this)
			).catch((oErr) => {
				Module.displayStatusForError(this.getOwnerComponent().oCard, oErr, this.byId("cardContent"));
			})
		},

		_modelSetting: function (sChannel, sEventId, oData) {
			if (!this.getView()._sOrgTp) {
				this.getView()._sOrgTp = oData.org_tp
			}
			if (this.getView()._sOrgTp !== oData.org_tp) return;

			console.log("ㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡ 1-2 실행 ㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡㅡ");

			this.byId("cardContent").setBusy(true)
			let oSessionData = JSON.parse(sessionStorage.getItem("aiReport"));

			const oResult = oData.data
			if (oSessionData.org_id === "5" && oSessionData.org_tp === "delivery") {
				this.getView().getModel("viewModel").setProperty("/profitVisible", true)
			}
			let oModelData = oResult.length > 0 ? oResult[0] : {};
			this.getView().setModel(new JSONModel(oModelData), "Model");
			this.dataLoad();

			this.getView().getModel("ui").setProperty("/bBusyFlag", false);
			this.byId("cardContent").setBusy(false)
		},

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
		 * @param {*} oRaw 
		 * @returns 
		 */
		_convertData: function (oRaw) {
			let oSessionData = JSON.parse(sessionStorage.getItem("aiReport"));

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
				{ type: "Nom-MM", key: "nonMM" },
			]

			let mappingFiltered = mapping;
			if (oSessionData.org_tp !== 'all') {
				mappingFiltered = mapping.filter(item => item.key !== "profit" && item.key !== "profit_rate")
			}

			return mappingFiltered.map(item => ({
				type: item.type,
				amount: oRaw[item.key] !== undefined && oRaw[item.key] !== null || oRaw[item.key] === 0 ? oRaw[item.key] : "-",
				yoy: oRaw[item.key + "_yoy"] !== undefined && oRaw[item.key + "_yoy"] !== null || oRaw[item.key + "_yoy"] === 0 ? oRaw[item.key + "_yoy"] : "-"
			}))
		},
		_setModel: async function () {
			this.getView().setModel(new JSONModel({ bBusyFlag: true }), "ui")
		},
		_setBusy: function () {
			this.getView().setModel(new JSONModel({ bBusyFlag: true }), "ui")
		},
		dataLoad: function () {
			const oEventBus = sap.ui.getCore().getEventBus();
			oEventBus.publish("CardChannel", "CardFullLoad", {
				cardId: this.getView().getViewName()
			})
		},

	});
});