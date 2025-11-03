sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/m/MessageToast",
],
    function (
        Controller,
        JSONModel,
        Modules,
        MessageToast,
    ) {
        "use strict";

        return Controller.extend("bix.admin.publish.controller.PublishManagement", {

            onInit: function () {
                const myRoute = this.getOwnerComponent().getRouter().getRoute("PublishManagement");
                myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
            },

            onMyRoutePatternMatched: async function (oEvent) {
                // 대쉬보드 목록 테이블 바인딩
                this._bindTable();

                this.getView().setModel(new JSONModel({
                    deleteEnabled: false, // 테이블 삭제 버튼 enable
                }), "uiModel");
            },

            /** 
             *  대쉬보드 목록 테이블 바인딩
             */
            _bindTable: function () {
                const oTable = this.byId("DashBoardTable");

                oTable.bindRows({
                    path: 'publish>/dashboard_list',
                    parameters: {
                        $orderby: 'use_yn desc',
                        $filter: 'delete_yn ne true',
                        $$updateGroupId: "DashBoard",
                        $count: true
                    },
                    events: {
                        dataRequested: function () {
                            oTable.setBusy(true);
                        }.bind(this),
                        dataReceived: function (oEvent) {
                            const oHeaderContext = oEvent.getSource().getHeaderContext();
                            this.byId("tableTitle").setBindingContext(oHeaderContext, 'publish');
                            
                            const iDataCount =  oHeaderContext.getObject()["$count"];
                            Modules.setVisibleRowCount(oTable, iDataCount, this, "_iColumnCount");
                           
                            oTable.clearSelection();
                            oTable.setNoData("데이터가 없습니다.");
                            oTable.setBusy(false);
                        }.bind(this),
                    },
                })
                oTable.getBinding('rows').refresh();
            },

            /**
             *  생성 페이지 이동
             */
            onCreate: function () {
                this.getOwnerComponent().getRouter().navTo('RouteCreatePage');
            },

            /**
             * 대쉬 보드 목록 디테일 페이지 이동
             * @param {*} oEvent 
             * @returns 
             */
            onNavDetail: function (oEvent) {
                const oCellControl = oEvent.getParameter("cellControl");
                if (oCellControl instanceof sap.m.Switch) return;

                const sPath = oEvent.getParameters().rowBindingContext?.getPath();
                if (!sPath) return;
                const sId = sPath.slice(sPath.indexOf("(") + 1, sPath.lastIndexOf(")"));
                this.getOwnerComponent().getRouter().navTo('PublishManagementDetail', { seq: sId });
            },

            /**
             *  대시 보드 목록 테이블 삭제
             */
            onDelete: async function () {
                const oModel = this.getOwnerComponent().getModel("publish");
                const oTable = this.byId('DashBoardTable');
                const aIndicies = this.byId('DashBoardTable').getSelectedIndices();
                aIndicies.sort((a, b) => b - a);

                Modules.messageBoxConfirm('warning', "삭제하시겠습니까?", "삭제").then(async (bCheck) => {
                    if (bCheck) {
                        for (const iIdx of aIndicies) {
                            const sPath = oTable.getBinding("rows").getContexts()[iIdx].getPath();
                            const oDeleteContext = oModel.bindContext(sPath, null, { $$updateGroupId: "DashBoard" });
                            oDeleteContext.getBoundContext().setProperty("delete_yn", true);
                        }
                        oModel.submitBatch("DashBoard").then(() => {
                            MessageToast.show("삭제가 완료되었습니다.");
                            this.byId("DashBoardTable").getBinding('rows').refresh();
                        }).catch(e => {
                            MessageToast.show("삭제를 실패하였습니다.");
                        })
                    } else {
                        MessageToast.show("삭제가 취소되었습니다.");
                        oTable.clearSelection();
                    }
                })
            },

            /**
             *  테이블 선택 시 uiModel 제어 함수
             */
            onSelectionChange: function () {
                const aIndicies = this.byId('DashBoardTable').getSelectedIndices();
                const bDeleteEnabled = aIndicies.length > 0;
                this.getView().getModel("uiModel").setProperty("/deleteEnabled", bDeleteEnabled);
            },

            /**
             * 테이블 활성화 버튼 제어 로직
             * @param {*} oEvent 
             */
            onActivation: async function (oEvent) {
                const oSwitch = oEvent.getSource();
                const oTable = this.byId("DashBoardTable");
                const oContext = oSwitch.getBindingContext("publish");
                const oModel = oContext.getModel();
                const bOriginState = oContext.getProperty("use_yn");
                const bStateFlag = oEvent.getParameter("state");
                const iTableLength = oTable.getBinding("rows").getLength();
                const aContexts = oTable.getBinding("rows").getContexts(0, iTableLength);

                if (!bStateFlag) {
                    Modules.messageBox('warning', "모든 템플릿 비활성화는 할 수 없습니다.");
                    oSwitch.setState(!bStateFlag);
                    // oContext.setProperty("use_yn", !bOriginState)
                } else {
                    oSwitch.setState(!bStateFlag);
                    Modules.messageBoxConfirm('information', "대시보드에는 하나의 템플릿만 활성화될 수 있습니다." + '\n'
                        + "선택한 템플릿으로 변경하시겠습니까?",
                        "대시보드 템플릿 변경").then(async (bCheck) => {
                            if (bCheck) {
                                aContexts.forEach((ctx) => {
                                    if (ctx !== oContext && ctx.getProperty("use_yn") === true) {
                                        ctx.setProperty("use_yn", false);
                                    }
                                })
                                oContext.setProperty("use_yn", true);
                                oModel.submitBatch("DashBoard");
                            } else {
                                oSwitch.setState(!bOriginState);
                            }
                        })
                }
            },
        });
    });
