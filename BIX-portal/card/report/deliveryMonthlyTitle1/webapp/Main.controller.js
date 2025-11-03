sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/EventBus"
], function (Controller, JSONModel, EventBus) {
	"use strict";

	return Controller.extend("bix.card.report.deliverymonthlytitle1.Main", {
		_oEventBus: EventBus.getInstance(),
		_bFlag: true,
		_sOrgTp: undefined,
		
		onInit: function () {
			this._dataSetting();
			this._oEventBus.publish("aireport", "isCardSubscribed", {
				cardId: this.getView().getViewName()
			});
			
			var that = this;
			this._oEventBus.subscribe("aireport", "infoSet", function(sChannelId, sEventId, oData) {
				that._dataSetting(sChannelId, sEventId, oData);
			});
		},

		_dataSetting: function (sChannelId, sEventId, oData) {
			try {
				let oDateInfo = JSON.parse(sessionStorage.getItem("aiReport"));
				
				if (!oDateInfo) {
					return;
				}

				if (!this.getView()._sOrgTp) {
					this.getView()._sOrgTp = oDateInfo.type;
				}
				
				if (this.getView()._sOrgTp !== oDateInfo.type) return;

				let oInfoData = {
					date: String(oDateInfo.year) + "." + String(Number(oDateInfo.month) + 1).padStart(2, "0") + "." + "01"
				};
				
				this.getView().setModel(new JSONModel({ date: oInfoData.date }), "ui");
				
			} catch (error) {
				// 에러 발생시에도 조용히 처리
			}
		},

		onPressLink: function () {
			const sHash = window.location.origin;
			window.open(sHash + "/main/index.html#", "_blank");
		}
	});
});