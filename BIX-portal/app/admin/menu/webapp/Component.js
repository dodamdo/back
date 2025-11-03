sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
], (UIComponent, JSONModel, Modules) => {
    "use strict";

    return UIComponent.extend("bix.admin.menu.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init: function () {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // this._requestMetadata();

            // enable routing
            this.getRouter().initialize();

            this.getRouter().attachBypassed(()=>{
                Modules.preventPage();
            });
        },

        // _requestMetadata: async function () {
        //     let oModel = this.getModel();
        //     let oMetaModel = oModel.getMetaModel();
        //     await oMetaModel.requestObject("/Menus");
        // },

    });
});