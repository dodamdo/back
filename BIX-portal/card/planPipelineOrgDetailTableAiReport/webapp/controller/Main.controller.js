sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
], function (Controller, EventBus) {
    "use strict";

    return Controller.extend("bix.card.planPipelineOrgDetailTableAiReport.controller.Main", {
        /**
         * @type {sap.ui.core.EventBus} 글로벌 이벤트버스
         */
        _oEventBus: EventBus.getInstance(),

        onInit: function () {
            // 선택한 sub_key에 따른 view 선택
            this._setTableView();
        },

        /**
         * view 및 controller에 테이블 바인딩 EventBus 송신
         */
        _setTableView: async function () {
            // aiModel 데이터
            let oAiData = JSON.parse(sessionStorage.getItem("aiModel"));
            let sKey = oAiData.subKey;

            // uiModel에 선택한 sub_key 설정
            this.getOwnerComponent().getModel("uiModel").setProperty("/sub_key", sKey);
            
            // 카드 이름
            let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
            let sCardName = sComponentName.split(".").pop();

            // 선택한 sub_key에 해당하는 테이블에만 EventBus 발송
            this._oEventBus.publish("pl", `${sCardName}_${sKey}`);
        },
    });
});