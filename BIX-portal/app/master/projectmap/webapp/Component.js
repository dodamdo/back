sap.ui.define([
    "sap/ui/core/UIComponent",
    "bix/master/projectmap/model/models",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
], (UIComponent, models, JSONModel,Modules) => {
    "use strict";

    return UIComponent.extend("bix.master.projectmap.Component", {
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

            // enable routing
            this.getRouter().initialize();

            this.getRouter().attachBypassed(()=>{
                Modules.preventPage();
            });
        },

      
    });
});