sap.ui.define([
    "sap/ui/core/UIComponent",
    "bix/master/project/model/models",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/Component",
], (UIComponent, models, JSONModel, Modules, Component) => {
    "use strict";

    return UIComponent.extend("bix.master.project.Component", {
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
            // 초기 메뉴 선택 모델 설정
            this.setModel(new JSONModel({
                table: "Project",
                labels: {
                    label1: '프로젝트번호',
                    label2: '',
                    label3: '',
                    label4: '',
                },
                grid: {
                    label1: 'XL6 L3 M3 S12',
                    label2: '',
                    label3: '',
                    label4: '',
                    search: 'XL6 L3 M3 S12'
                }
            }), "visibleModel");

            this.setModel(new JSONModel(), 'searchModel')

            // enable routing
            this.getRouter().initialize();

            this.getRouter().attachBypassed(() => {
                Modules.preventPage();
            });

            this.setModel(Component.getOwnerComponentFor(this)?.getModel("cm"), "cm")
            this.setModel(Component.getOwnerComponentFor(this)?.getModel("pl"), "pl")

            const oCmModel = this.getModel("cm");
            // 사용자가 접근 가능한 조직 데이터 호출
            const aOrgValue = await Modules.getBindListData(oCmModel, `/get_available_org_list()`);
            this.setModel(new JSONModel(aOrgValue), "orgModel");

        },

    });
});