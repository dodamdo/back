sap.ui.define([
    "sap/ui/core/UIComponent",
    "bix/master/orgmap/model/models",
    "bix/common/library/control/Modules",
    "sap/ui/core/Component",
], (UIComponent, models,Modules, Component) => {
    "use strict";

    return UIComponent.extend("bix.master.orgmap.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init: async function () {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            this.setModel(Component.getOwnerComponentFor(this)?.getModel("cm"), "cm")
            this.setModel(Component.getOwnerComponentFor(this)?.getModel("v2Cm"), "v2")

            await this._requestMetadata();
            // enable routing
            this.getRouter().initialize();

            this.getRouter().attachBypassed(()=>{
                Modules.preventPage();
            });
        },

        _requestMetadata: async function () {
            let oModel = this.getModel("cm");
            let oMetaModel = oModel.getMetaModel();
            await Promise.all([
                oMetaModel.requestObject("/customer"),
            ])
        },
    });
});