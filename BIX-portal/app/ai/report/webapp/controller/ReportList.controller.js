sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "bix/common/library/util/Formatter",
    "sap/m/MessageToast",
    "sap/ui/core/EventBus",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",

],
    /**
     * @param {typeof sap.ui.core.mvc.Controller} Controller
     */
    function (
        Controller,
        JSONModel,
        Modules,
        formatter,
        MessageToast,
        EventBus,
        Filter,
        FilterOperator
    ) {
        "use strict";



        return Controller.extend("bix.ai.report.controller.ReportList", {
            formatter: formatter,
            _oEventBus: EventBus.getInstance(),

            onInit: function () {
                const myRoute = this.getOwnerComponent().getRouter().getRoute("ReportList");
                myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
                // const myRoute2 = this.getOwnerComponent().getRouter().getRoute("ReportListTarget");
                // myRoute2.attachPatternMatched(this.onMyRoutePatternMatched, this);
            },

            onMyRoutePatternMatched: async function (oEvent) {
                this.getView().setModel(new JSONModel({ deleteEnabled: false }), "ui");

                this._bindTable();

                this.getView().getModel("publish").refresh();

                this.byId("DashBoardTable").clearSelection();
            },

            _bindTable: function () {
                const oTable = this.byId("DashBoardTable")
                const aFilters = [
                    new Filter({
                        path: 'delete_yn',
                        operator: FilterOperator.NE,
                        value1: "true"
                    })
                ]
                oTable.bindRows({
                    path: 'ai>/report_dashboard',
                    parameters: {
                        $count: true,
                        $orderby: 'delete_yn desc',
                    },
                    filters: aFilters,
                    events: {
                        dataRequested: function () {
                            oTable.setBusy(true);
                        }.bind(this),
                        dataReceived: function (oEvent) {
                            oTable.setBusy(false);
                        }.bind(this),
                    },
                })
            },

            onCreate: function () {
                this.getOwnerComponent().getRouter().navTo('RouteReportCreate');
            },
            onNavDetail: function (oEvent) {
                const oCellControl = oEvent.getParameter("cellControl");
                if (oCellControl instanceof sap.m.Switch) { return; }

                const sPath = oEvent.getParameters().rowBindingContext?.getPath()
                if (!sPath) return;
                const sId = sPath.slice(sPath.indexOf("(") + 1, sPath.lastIndexOf(")"));
                this.getOwnerComponent().getRouter().navTo('ReportDetail', { seq: sId });
            },

            onDelete: async function () {
                let oModel = this.getView().getModel("ai");
                let oTable = this.byId('DashBoardTable')
                let aIndicies = this.byId('DashBoardTable').getSelectedIndices();
                aIndicies.sort((a, b) => b - a);

                Modules.messageBoxConfirm('warning', "삭제하시겠습니까?", "삭제").then(async (bCheck) => {
                    if (bCheck) {
                        for (const iIdx of aIndicies) {
                            let sPath = oTable.getBinding("rows").getContexts()[iIdx].getPath();
                            let oDeleteContext = oModel.bindContext(sPath, null, { $$updateGroupId: "DashBoard" })
                            oDeleteContext.getBoundContext().setProperty("delete_yn", true)
                        }
                    }
                    oModel.submitBatch("DashBoard").then(() => {
                        MessageToast.show("삭제가 완료되었습니다.")
                        oModel.refresh();
                        this.getOwnerComponent().getModel("publish").refresh();
                    }).catch(e => {
                        MessageToast.show("삭제를 실패하였습니다.")
                    })
                })
            },

            onSelectionChange: function () {
                let aIndicies = this.byId('DashBoardTable').getSelectedIndices();
                let bDeleteEnabled = aIndicies.length > 0;
                this.getView().getModel("ui").setProperty("/deleteEnabled", bDeleteEnabled);
            },

            onActivation: async function (oEvent) {
                let oSwitch = oEvent.getSource();
                let oContext = oSwitch.getBindingContext("ai");
                let oModel = oContext.getModel();
                let bOriginState = oContext.getProperty("use_yn")
                let bStateFlag = oEvent.getParameter("state");

                if (bStateFlag) {
                    oSwitch.setState(!bStateFlag);
                    Modules.messageBoxConfirm('information', "메뉴를 활성화 시키겠습니까??",
                        "메뉴 활성화").then(async (bCheck) => {
                            if (bCheck) {
                                oContext.setProperty("use_yn", true);
                                oModel.submitBatch("DashBoard")
                            } else {
                                oSwitch.setState(!bOriginState);
                            }
                        })
                } else {
                    oSwitch.setState(!bStateFlag);
                    Modules.messageBoxConfirm('information', "메뉴를 비활성화 시키겠습니까??",
                        "메뉴 활성화").then(async (bCheck) => {
                            if (bCheck) {
                                oContext.setProperty("use_yn", false);
                                oModel.submitBatch("DashBoard")
                            } else {
                                oSwitch.setState(!bOriginState);
                            }
                        })
                }

            },
        });
    });
