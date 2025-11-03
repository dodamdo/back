sap.ui.define([
	"sap/ui/core/UIComponent"
], function (UIComponent) {
	"use strict";

	return UIComponent.extend("bix.card.planPipelineDetailChart.Component", {
		
		metadata: {
			manifest: "json"
		},

        onCardReady: function(oCard) {
            this.oCard = oCard;
			oCard.addStyleClass("custom-dashboard-card-header")				

			// 메인앱의 oData 모델 등록
			this.setModel(oCard.getModel("pl"), "pl");
			this.setModel(oCard.getModel("cm"), "cm");
        },

		

		
	});
});
