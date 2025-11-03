sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel"
], (Controller,JSONModel) => {
    "use strict";

    return Controller.extend("bix.test.tabletest.controller.Table", {
        onInit() {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteTable");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },
        onMyRoutePatternMatched: async function () {
            let oModel = this.getOwnerComponent().getModel("pl");
            let oBinding = await oModel.bindContext("/get_chart_detail(year='2025',month='07',org_id='5',deal_stage_cd='Contracted')");
            let oData = await oBinding.requestObject();
            this.getView().setModel(new JSONModel(oData.value[0]["table"]),"mTableModel")
        },

        onRowShiftAction: function (oEvent) {
            let oSource = oEvent.getSource();
            let oRow = oSource.getParent();
            if (oSource.getSrc() === "sap-icon://navigation-down-arrow") {
                oSource.setSrc("sap-icon://navigation-up-arrow");
                oSource.addStyleClass("custom-expand");
                oSource.removeStyleClass("custom-collapse");
                oRow.getCells()[oRow.getCells().length-1].setVisible(true);
            } else {
                oSource.setSrc("sap-icon://navigation-down-arrow");
                oSource.addStyleClass("custom-collapse");
                oSource.removeStyleClass("custom-expand");
                oRow.getCells()[oRow.getCells().length-1].setVisible(false);
            }
        },
        onFormatDetailAmt: function (iAmt) {
            let iFormatAmt = iAmt;
            return `<span>${iFormatAmt}<span class="currency-text">억원<span><span>`
        },
        onFormatDetailAmtTooltip: function (iAmt) {
            let iFormatAmt = iAmt;
            return `${iFormatAmt}억원`
        },
    });
});