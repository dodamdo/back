sap.ui.define([
    "sap/ui/core/UIComponent",
    "bix/master/nonmm/model/models",
    "bix/common/library/control/Modules",
    "sap/ui/core/Component"
], (UIComponent, models, Modules, Component) => {
    "use strict";

    return UIComponent.extend("bix.master.nonmm.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init: function() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            this.setModel(Component.getOwnerComponentFor(this)?.getModel("cm"), "cm")
            this.setModel(Component.getOwnerComponentFor(this)?.getModel("pl"), "pl")

            // enable routing
            this.getRouter().initialize();

            this.getRouter().attachBypassed(()=>{
                Modules.preventPage();
            });
        },
    });
});