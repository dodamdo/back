sap.ui.define([
    "sap/ui/core/UIComponent",
    "bix/admin/publish/model/models",
    "bix/common/library/control/Modules",
    "sap/ui/model/json/JSONModel"
],
    function (UIComponent, models, Modules, JSONModel) {
        "use strict";

        return UIComponent.extend("bix.admin.publish.Component", {

            /**
             * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
             * @public
             * @override
             */
            init: function () {
                // call the base component's init function
                UIComponent.prototype.init.apply(this, arguments);

                // enable routing
                this.getRouter().initialize();

                this.getRouter().attachBypassed(() => {
                    Modules.preventPage();
                });

                // set the device model
                this.setModel(models.createDeviceModel(), "device");
                // 수정 시 전 데이터와 비교를 위한 임시 저장 모델
                this.setModel(new JSONModel(), 'workPageModel');

            },

        });
    }
);