sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
],
    function (
        Controller,
        JSONModel,
        Modules,
    ) {
        "use strict";

        let MenuSeq, WorkPageBuilderData
        let widgetlist;

        return Controller.extend("bix.admin.publish.controller.PublishManagementDetail", {
            /**
             *  대쉬보드 컴포넌트 객체
             */
            oComponent: undefined,

            onInit: function () {
                const myRoute = this.getOwnerComponent().getRouter().getRoute("PublishManagementDetail");
                myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
            },

            /**
             * 대시보드 상세페이지 라우팅 시
             * @param {*} oEvent 
             */
            onMyRoutePatternMatched: async function (oEvent) {
                widgetlist = []; // 대시보드를 구성할 카드 리스트 배열 생성
                // WorkPageBuilderData 객체 생성
                WorkPageBuilderData = {
                    visualizations: {
                        nodes: []
                    },
                    workPage: {
                        id: "standard-workpage",
                        contents: {
                            descriptor: {
                                value: {
                                    title: "Home",
                                    description: ""
                                },
                                schemaVersion: "3.2.0"
                            },
                            rows: [
                            ]
                        },
                        usedVisualizations: { nodes: [] }
                    }
                };

                MenuSeq = oEvent.getParameter('arguments').seq; // 라우팅 된 대시보드 페이지의 대시보드 ID

                const oModel = this.getOwnerComponent().getModel("publish");

                const sDashBoardPath = `/dashboard_list('${MenuSeq}')`;
                const oDashBoardBinding = oModel.bindContext(sDashBoardPath);
                const oDashBoardRequest = await oDashBoardBinding.requestObject();
                // 대시보드 모델 설정
                this.getView().setModel(new JSONModel(oDashBoardRequest), "publishModel");

                // 현재 사용 중인 모든 카드 리스트 요청
                const sWidgetPath = `/get_all_card_list`;
                const oWidgetBinding = oModel.bindContext(sWidgetPath);
                const oWidgetRequest = await oWidgetBinding.requestObject();
                // 대시 보드 콘텐츠 요청 (대시보드 안의 카드 구성 content)
                const sContentPath = `/get_dashboard_content(dashboard_id='${MenuSeq}')`;
                const oContentBinding = oModel.bindContext(sContentPath);
                const oContentRequest = await oContentBinding.requestObject();
                // 대시 보드 카드 구성 함수
                this._setHome(oWidgetRequest.value, oContentRequest.value);
            },

            /**
             * 대시 보드 카드 구성 함수
             * @param {*} card     // 현재 사용 가능한 card list
             * @param {*} content  // DB 에서 가져온 현재 대시보드의 카드 간 content
             */
            _setHome: async function (card, content) {
                // 카드를 widgetList에 데이터를 세팅한 뒤 content 세팅 후 wPB 객체에 주입
                await this._cardSetting(card);

                widgetlist = JSON.stringify(widgetlist);
                await this._contentSetting(content);
                await this._setWidgetData();

                if (this.oComponent) {
                    this.oComponent.setPageData(WorkPageBuilderData);
                    const oData = this.oComponent.getPageData();
                    const aRows = oData.workPage.contents.rows;
                    this.getView().getModel('workPageModel').setData(aRows);
                }
            },

            /**
             *  WPB 객체에 카드를 세팅
             */
            _setWidgetData: function () {
                const Visualizations = JSON.parse(widgetlist);
                Visualizations.forEach(viz => {
                    WorkPageBuilderData.visualizations.nodes.push(JSON.parse(viz.src));
                    WorkPageBuilderData.workPage.usedVisualizations.nodes.push(JSON.parse(viz.src));
                });
            },

            /**
             * WPB 객체에 주입할 카드 데이터 구조 세팅
             * @param {*} data 
             */
            _cardSetting: function (data) {
                for (let i = 0; i < data.length; i++) {
                    // sap.m.Card 형식으로 카드 데이터 세팅
                    let oWidget = Modules.cardSetting(data[i]);
                    widgetlist.push({
                        id: oWidget.id,
                        src: JSON.stringify(oWidget),
                        type: oWidget.type
                    })
                }
            },

            /**
             * 대시보드 내 카드 구성을 위한 content 세팅 함수 , WPB 객체에 카드 주입
             * @param {*} data 
             */
            _contentSetting: function (data) {
                if (data.length === 0) {
                    WorkPageBuilderData.workPage.contents.rows = [];
                }
                for (let i = 0; i < data.length; i++) {
                    let oTemp = {
                        id: data[i].ID,
                        descriptor: {
                            schemaVersion: "3.2.0",
                            value: { title: data[i].title }
                        },
                        columns: []
                    }
                    WorkPageBuilderData.workPage.contents.rows.push(oTemp)
                    for (let j = 0; j < data[i].children.length; j++) {
                        let oTemp2 = {
                            id: data[i].ID,
                            descriptor: {
                                schemaVersion: "3.2.0",
                                value: { columnWidth: data[i].children[j].column_width }
                            },
                            cells: []
                        }
                        WorkPageBuilderData.workPage.contents.rows[i].columns.push(oTemp2)
                        for (let k = 0; k < data[i].children[j].children.length; k++) {
                            let oTemp3 = {
                                widgets: []
                            }
                            WorkPageBuilderData.workPage.contents.rows[i].columns[j].cells.push(oTemp3)
                            for (let z = 0; z < data[i].children[j].children[k].children.length; z++) {
                                let oTemp4 = {
                                    visualization: { id: data[i].children[j].children[k].children[z].widget_id }
                                }
                                WorkPageBuilderData.workPage.contents.rows[i].columns[j].cells[k].widgets.push(oTemp4)
                            }
                        }
                    }
                }
            },

            /**
             * WPB 객체 컴포넌트 생성
             * @param {*} oEvent 
             */
            workPageBuilderComponentCreated: function (oEvent) {
                this.oComponent = oEvent.getParameter("component");
                this.oComponent.setShowPageTitle(false);
                this.oComponent.setNavigationDisabled(true);
                this.oComponent.attachEvent("visualizationFilterApplied", this._getVisualizations, this);
                this.oComponent.setPageData(WorkPageBuilderData);

                const oData = this.oComponent.getPageData();
                const aRows = oData.workPage.contents.rows;
                // 수정 시 기존 데이터와 비교를 위한(취소 시 메세지박스) 데이터 세팅
                const aClonedRows = structuredClone(aRows);
                this.getView().getModel('workPageModel').setData(aClonedRows);
            },

            /**
             * WPB 객체 이벤트 함수
             * @param {*} oEvent 
             */
            _getVisualizations: function (oEvent) {
                const iSkip = oEvent.getParameter("pagination").skip;
                const iTop = oEvent.getParameter("pagination").top;
                const aTypes = oEvent.getParameter("types") || [];
                const sSearchTerm = oEvent.getParameter("search");
                let aVisualizations = WorkPageBuilderData.visualizations.nodes;
                if (aTypes.length > 0) {
                    aVisualizations = aVisualizations.filter(function (oViz) {
                        return aTypes.indexOf(oViz.type) > -1;
                    });
                }

                if (sSearchTerm) {
                    aVisualizations = aVisualizations.filter(function (oViz) {
                        return oViz.descriptor.value["sap.app"].title.indexOf(sSearchTerm) > -1;
                    });
                }
                // Fake server call time
                setTimeout(function () {
                    this.oComponent.setVisualizationData({
                        visualizations: {
                            totalCount: aVisualizations.length,
                            nodes: aVisualizations.slice(iSkip, iSkip + iTop)
                        }
                    });
                }.bind(this), 2000);
            },

            /**
             *  대시보드 수정 페이지 라우팅
             */
            onEdit: function () {
                this.getOwnerComponent().getRouter().navTo('PublishManagementUpdate', { seq: MenuSeq });
            },

            /**
             *  대시보드 목록 페이지 라우팅
             */
            onCancel: function () {
                this.getOwnerComponent().getRouter().navTo("PublishManagement");
            },

        });
    });
