sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/Fragment",
    "sap/ui/core/format/NumberFormat",
    "sap/m/MessageToast",
    "sap/ui/core/library",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageBox",
    "sap/ui/core/EventBus",
    "sap/m/Input",
    "sap/m/Label",
    "sap/m/HBox",
    "sap/m/VBox",
    "sap/m/CheckBox",
    "sap/m/Text",
    "sap/ui/table/Column",
], (Controller, JSONModel, Fragment, NumberFormat, MessageToast, coreLib, Filter, FilterOperator, MessageBox, EventBus, Input, Label, HBox, VBox, CheckBox, Text, Column) => {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.Input} Input
     * @typedef {sap.ui.model.json.JSONModel} JSONModel
     */
    return Controller.extend("bix.master.subsidiary.controller.Expense", {
        /**
         * @type {Array} 
         */
        _aAddTargetData: [],
        _aPropertyList: [],
        _oEventBus: EventBus.getInstance(),
        /**
         * 초기 실행 메소드
         */
        onInit: function () {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteTarget");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },
        /**
         * 프로젝트 목록 페이지 라우팅 시 실행 코드
         */
        onMyRoutePatternMatched: function () {
            this._setTable();
        },

        onAfterRendering: function () {
        },

        _setTable: function () {
            const oTable = this.byId("expenseTable")
            oTable.bindRows({
                path: "/if_expense",
                parameters: {
                    $count: true,
                },
                events: {
                    dataRequested: function () {
                        oTable.setBusy(true);
                    }.bind(this),
                    dataReceived: function (oEvent) {
                        let oBinding = oEvent.getSource();
                        let oHeaderContext = oBinding.getHeaderContext();

                        let oTitle = this.byId("expenseTitle")
                        oTitle.setBindingContext(oHeaderContext)
                        oTable.setBusy(false);
                    }.bind(this),
                },
            })
        },

    });
});