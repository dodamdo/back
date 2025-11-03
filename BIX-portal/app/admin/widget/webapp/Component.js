sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/Device",
    "bix/admin/widget/model/models",
    'sap/ui/model/json/JSONModel',
    "bix/common/library/control/Modules",
],
    function (UIComponent, Device, models, JSONModel, Modules) {
        "use strict";

        return UIComponent.extend("bix.admin.widget.Component", {
            metadata: {
                manifest: "json"
            },
            init: function () {
                UIComponent.prototype.init.apply(this, arguments);

                // enable routing
                this.getRouter().initialize();

                this.getRouter().attachBypassed(() => {
                    Modules.preventPage();
                });

                this.setModel(models.createDeviceModel(), "device");
            }
        });
    }
);