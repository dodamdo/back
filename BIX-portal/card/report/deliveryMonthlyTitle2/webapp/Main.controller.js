sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/EventBus"
], function (Controller, JSONModel, EventBus) {
	"use strict";

	return Controller.extend("bix.card.report.deliveryMonthlyTitle2.Main", {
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

		_getToday: function () {
			let today = new Date();

			return {
				year: today.getFullYear(),
				month: String(today.getMonth() + 1).padStart(2, "0")
			}
		},

		_dataSetting: function (sChannelId, sEventId, oData) {
			try {
				let oSessionData = JSON.parse(sessionStorage.getItem("aiReport"));
				
				if (!oSessionData) {
					return;
				}

				if (!this.getView()._sOrgTp) {
					this.getView()._sOrgTp = oSessionData.type;
				}
				
				if (this.getView()._sOrgTp !== oSessionData.type) return;

				this.getView().setModel(new JSONModel({ 
					month: String(Number(oSessionData.month)), 
					title: oSessionData.title 
				}), "ui");
				
			} catch (error) {
				// 에러 발생시에도 조용히 처리
			}
		}
	});
});