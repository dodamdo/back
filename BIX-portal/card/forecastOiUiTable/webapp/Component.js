sap.ui.define([
	"sap/ui/core/UIComponent"
], function (UIComponent) {
	"use strict";

	return UIComponent.extend("bix.card.forecastOiUiTable.Component", {
		metadata: {
			manifest: "json"
		},

        onCardReady(oCard) {
            this.oCard = oCard;
			// 메인앱의 oData 모델 등록
			this.setModel(oCard.getModel("pl"), "pl");

        }
	});
});
