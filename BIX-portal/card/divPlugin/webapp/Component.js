sap.ui.define([
	"sap/ui/core/UIComponent",
	"sap/ui/core/EventBus"
], function (UIComponent, EventBus) {
	"use strict";

	return UIComponent.extend("bix.card.divPlugin.Component", {
		_oEventBus: EventBus.getInstance(),
		metadata: {
			manifest: "json"
		},

		onCardReady: function (oCard) {
			this.oCard = oCard;
			this._oEventBus.subscribe("create", "refresh", this._refresh, this);

			// 메인앱의 oData 모델 등록
			// this.setModel(oCard.getModel("pl"), "pl");

		},

		_refresh: function () {
			this.oCard.refresh();

		}
	});
});
