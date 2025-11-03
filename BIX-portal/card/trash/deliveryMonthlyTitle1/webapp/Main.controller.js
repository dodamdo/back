sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/EventBus"
], function (Controller, JSONModel, EventBus) {
	"use strict";

	return Controller.extend("bix.card.deliverymonthlytitle1.Main", {
		_oEventBus: EventBus.getInstance(),
		_bFlag: true,
		_sOrgTp: undefined,
		onInit: function () {
			this._dataSetting();
			this._oEventBus.publish("aireport", "isCardSubscribed", {
				cardId: this.getView().getViewName()
			});
			this._oEventBus.subscribe("aireport", "infoSet", this._dataSetting, this);
		},
		_dataSetting: function () {
			let oDateInfo = JSON.parse(sessionStorage.getItem("aiReport"));
			if (!this.getView()._sOrgTp) {
				this.getView()._sOrgTp = oDateInfo.type
			}
			if (this.getView()._sOrgTp !== oDateInfo.type) return;

			this.byId("cardContent").setBusy(true);

			let oInfoData = {
				date: String(oDateInfo.year) + "." + String(Number(oDateInfo.month) + 1).padStart(2, "0") + "." + "01"
			}

			this.getView().setModel(new JSONModel({ date: oInfoData.date }), "ui");

			this.byId("cardContent").setBusy(false);
			this.dataLoad();
		},

		dataLoad: function () {
			this._oEventBus.publish("CardChannel", "CardFullLoad", {
				cardId: this.getView().getViewName()
			})
			this._bFlag = false;
		},

		onPressLink: function () {
			const sHash = window.location.origin;

			window.open(sHash + "/main/index.html#", "_blank");

		}
	});
});