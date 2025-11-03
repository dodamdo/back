sap.ui.define([
    "sap/ui/core/UIComponent",
    "bix/master/orgtarget/model/models",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/Component",
], (UIComponent, models, JSONModel, Modules, Component) => {
    "use strict";

    return UIComponent.extend("bix.master.orgtarget.Component", {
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

            this._requestMetadata().then(() => {

                // enable routing
                this.getRouter().initialize();

                this.getRouter().attachBypassed(() => {
                    Modules.preventPage();
                });
            });
        },

        _requestMetadata: async function () {
            let oModel = this.getModel("cm");
            let oMetaModel = oModel.getMetaModel();
            await Promise.all([
                oMetaModel.requestObject("/mis_year_amount"),
            ])

            const iYear = new Date().getFullYear();
            this.setModel(new JSONModel({ year: iYear, refresh: false, edit: false, table: '조직별' }), "uiModel");

            let sOrgCodeUrl = "/GetCodeItemView(category='target_code')/Set";
            let sAccountListUrl = "/account_view";
            let sDtTaskListUrl = "/dt_task_view";
            let sYearUrl = "/get_type_target(type='year')";

            const oOrgCodeBinding = oModel.bindContext(sOrgCodeUrl);
            const oAccountListBinding = oModel.bindContext(sAccountListUrl);
            const oDtTaskListBinding = oModel.bindContext(sDtTaskListUrl);
            const oYearBinding = oModel.bindContext(sYearUrl);

            const [oOrgCodeRequest, oAccountListRequest, oDtTaskListRequest, oYearRequest] = await Promise.all([
                oOrgCodeBinding.requestObject(),
                oAccountListBinding.requestObject(),
                oDtTaskListBinding.requestObject(),
                oYearBinding.requestObject(),
            ])
            let aAccount = oAccountListRequest.value.filter(account => account.tag === 'C')
            let aDtTask = oDtTaskListRequest.value.filter(dt => dt.tag === 'C')
            oYearRequest.value.push({ YEAR: iYear.toString() }, { YEAR: (iYear + 1).toString() })
            oYearRequest.value.sort((a, b) => a.YEAR - b.YEAR)
            aAccount.sort((a, b) => a.sort_order - b.sort_order)
            aDtTask.sort((a, b) => a.sort_order - b.sort_order)

            let aYearData = [...new Set(oYearRequest.value.map(data => data.YEAR))]
            let aYear = []

            aYearData.forEach(y => {
                let oTemp = { key: y, text: y }
                aYear.push(oTemp)
            })

            // let oOrgCodeRequest= await oOrgCodeBinding.requestObject();
            this.setModel(new JSONModel(oOrgCodeRequest.value), "propertyModel");
            this.setModel(new JSONModel(aAccount), "accountModel");
            this.setModel(new JSONModel(aDtTask), "dtTaskModel");
            this.setModel(new JSONModel(aYear), "yearModel");
        },
    });
});