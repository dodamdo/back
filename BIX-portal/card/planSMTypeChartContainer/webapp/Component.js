sap.ui.define([
	"sap/ui/core/UIComponent",
	"sap/ui/model/json/JSONModel",
], function (UIComponent, JSONModel) {
	"use strict";


	return UIComponent.extend("bix.card.planSMTypeChartContainer.Component", {
		metadata: {
			manifest: "json"
		},

        onCardReady: function(oCard) {
            this.oCard = oCard;
			// oCard.addStyleClass("custom-manifest-card chart-select")
			// oCard.getAggregation("_header").setProperty("subtitle","매출/마진: 억원, 마진율: %")						
			// Component 레벨 모델 선언
			const sComponentName = this.getMetadata().getComponentName();
			const sCardName = sComponentName.split(".").pop();
			this.setModel(new JSONModel({ cardName: sCardName }), "uiModel");
			this.setModel(new JSONModel([]), "selectModel");

			// 메인앱의 oData 모델 등록
			this.setModel(oCard.getModel("pl"), "pl");
			this.setModel(oCard.getModel("cm"), "cm");
        }
	});
});
