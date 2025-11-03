sap.ui.define([
	"sap/ui/core/UIComponent",
	"sap/ui/model/json/JSONModel",
], function (UIComponent, JSONModel) {
	"use strict";

	return UIComponent.extend("bix.card.sgaDetailTableAiReport.Component", {
		metadata: {
			manifest: "json"
		},

        onCardReady: function(oCard) {
            this.oCard = oCard;

			// Component 레벨 모델 선언
			const sComponentName = this.getMetadata().getComponentName();
			const sCardName = sComponentName.split(".").pop();
			this.setModel(new JSONModel({ cardName: sCardName }), "uiModel");
			this.setModel(new JSONModel([]), "selectModel");
			this.setModel(oCard.getModel("sga"), "sga");
        }
	});
});
