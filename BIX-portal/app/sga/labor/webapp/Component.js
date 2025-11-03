sap.ui.define([
    "sap/ui/core/UIComponent",
    "bix/sga/labor/model/models",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/Component"
], (UIComponent, models, JSONModel, Modules, Component) => {
    "use strict";

    return UIComponent.extend("bix.sga.labor.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init: function () {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            this.setModel(Component.getOwnerComponentFor(this)?.getModel("cm"), "cm")
            this.setModel(Component.getOwnerComponentFor(this)?.getModel("pl"), "pl")

            //version 에서 tag가 C 를 가져와서 year month  가져오기
            const oContext = this.getModel("cm").bindContext("/Version", null, {
                $filter: "tag eq 'C'"
            });
            let a = "dbd";
            // 사용자가 접근 가능한 조직 목록 반환
            const oModel = this.getModel("cm");
            const oBatchContext = oModel.bindContext(`/get_available_org_list(...)`);
            oBatchContext.setParameter("minLevel", "hdqt");
            Promise.all([
                oContext.requestObject(),
                oBatchContext.invoke()
            ]).then((aResult) => {
                let oData = aResult[0];
                //Date형식으로 전환
                const dDate = new Date(oData.value[0].year, oData.value[0].month - 1)

                // dDate설정
                this.setModel(new JSONModel({yearMonth: dDate}), "initYearMonth");

                // 조직 목록을 JSONModel로 설정
                const aOrgData = oBatchContext.getBoundContext().getObject()["value"];
                this.setModel(new JSONModel(aOrgData), "orgModel");

                // enable routing
                this.getRouter().initialize();

                this.getRouter().attachBypassed(() => {
                    Modules.preventPage();
                });
            })
        }
    });
});