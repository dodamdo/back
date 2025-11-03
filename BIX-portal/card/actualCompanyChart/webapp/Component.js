sap.ui.define([
	"sap/ui/core/UIComponent"
], function (UIComponent) {
	"use strict";

	return UIComponent.extend("bix.card.actualCompanyChart.Component", {
		metadata: {
			manifest: "json"
		},

        onCardReady: function(oCard) {
            this.oCard = oCard;

			// 메인앱의 oData 모델 등록
			this.setModel(oCard.getModel("cm"), "cm");
			this.setModel(oCard.getModel("pl"), "pl");
        }
	});
});
