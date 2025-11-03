sap.ui.define([
    "sap/ui/core/UIComponent",
    "bix/master/delexpense/model/models",
    "bix/common/library/control/Modules",
], (UIComponent, models,Modules) => {
    "use strict";

    return UIComponent.extend("bix.master.delexpense.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            // enable routing
            this.getRouter().initialize();

            this.getRouter().attachBypassed(()=>{
                Modules.preventPage();
            });

            
        }
    });
});