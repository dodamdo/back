sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/Device",
    "bix/ai/report/model/models",
    'sap/ui/model/json/JSONModel',
    "bix/common/library/control/Modules",
    "sap/base/util/ObjectPath",
    "sap/base/Log",
],
    function (UIComponent, Device, models, JSONModel, Modules, ObjectPath, Log) {
        "use strict";

        return UIComponent.extend("bix.ai.report.Component", {
            // metadata: {
            //     manifest: "json",
            //     events: {
            //         workPageEdited: {},
            //         visualizationFilterApplied: {
            //             parameters: {
            //                 /**
            //                  * An array with objects containing {filterKey: "<key>", filterValue: "<value>"}
            //                  */
            //                 filters: { type: "array" }
            //             }
            //         },
            //         closeEditMode: {
            //             parameters: {
            //                 /**
            //                  * Indicates if the changes have to be saved
            //                  */
            //                 saveChanges: { type: "boolean" }
            //             }
            //         }
            //     }
            // },

            /**
             * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
             * @public
             * @override
             */
            init: async function () {
                // call the base component's init function
                UIComponent.prototype.init.apply(this, arguments);

                // enable routing
                this.getRouter().initialize();

                // set the device model

                this.setModel(models.createDeviceModel(), "device");
                let oDateModel = this.getModel("cm");


                let aData = await oDateModel.bindContext('/Version').requestObject();
                let oData = aData.value.find((data) => data.tag === 'C')
                let sTodayYear = oData.year
                let sTodayMonth = oData.month
                sessionStorage.setItem("initSearchModel",
                    JSON.stringify({
                        yearMonth: new Date(sTodayYear + "-" + sTodayMonth),
                        orgId: "5"
                    })
                )
            },


        });
    }
);