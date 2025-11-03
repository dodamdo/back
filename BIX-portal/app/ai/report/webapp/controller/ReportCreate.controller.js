sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/m/MessageToast",
    "sap/ui/core/ComponentContainer",
    "sap/ui/core/Icon"
],
    function (
        Controller, JSONModel, Modules, MessageToast, ComponentContainer, Icon
    ) {
        "use strict";

        let MenuSeq;

        return Controller.extend("bix.ai.report.controller.ReportCreate", {
            _aWidgetList: [],
            _oComponent: [],
            onInit: function () {
                const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteReportCreate");
                myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
                const myRouteEdit = this.getOwnerComponent().getRouter().getRoute("ReportListUpdate");
                myRouteEdit.attachPatternMatched(this.onMyRoutePatternMatchedEdit, this);
            },

            onMyRoutePatternMatched: async function (oEvent) {
                // 필드 초기화
                await this._onClear();

                let oSwipe = this.byId("navCon");
                oSwipe.removeAllPages();

                this._aWidgetList = [];
                MenuSeq = null;

                this.getView().setModel(new JSONModel({}), "publishModel");
                this.getView().setModel(new JSONModel({ edit: false }), "uiModel");

                let oModel = this.getOwnerComponent().getModel("publish");   // getModel() 의 파라미터는 모델명

                let sWidgetPath = `/get_all_card_list`;  // 함수 명과 함수에 들어가는 파라미터
                const oWidgetBinding = oModel.bindContext(sWidgetPath);
                let oWidgetRequest = await oWidgetBinding.requestObject();

                await this._setHome(oWidgetRequest.value, []);

                this.addWBPPage();
            },

            onMyRoutePatternMatchedEdit: async function (oEvent) {
                // 필드 초기화
                await this._onClear();

                let oSwipe = this.byId("navCon");
                oSwipe.removeAllPages();

                let currentIdx = oEvent.getParameter("arguments")['idx'];

                this._aWidgetList = [];

                MenuSeq = oEvent.getParameter('arguments').seq;

                let oPublishModel = this.getOwnerComponent().getModel("publish");   // getModel() 의 파라미터는 모델명
                let oAiModel = this.getOwnerComponent().getModel("ai");

                let sDashBoardPath = `/report_dashboard('${MenuSeq}')?$expand=content`;  // 함수 명과 함수에 들어가는 파라미터
                const oDashBoardBinding = oAiModel.bindContext(sDashBoardPath);
                let aDashBoardRequestContexts = await oDashBoardBinding.requestObject();
                this.getView().setModel(new JSONModel(aDashBoardRequestContexts), "publishModel");


                let sWidgetPath = `/get_all_card_list`;  // 함수 명과 함수에 들어가는 파라미터
                const oWidgetBinding = oPublishModel.bindContext(sWidgetPath);
                let oWidgetRequest = await oWidgetBinding.requestObject();

                let sContentPath = `/get_ai_content(dashboard_id='${MenuSeq}')`;  // 함수 명과 함수에 들어가는 파라미터
                const oContentBinding = oAiModel.bindContext(sContentPath);
                let oContentRequest = await oContentBinding.requestObject();

                this._setHome(oWidgetRequest.value, oContentRequest.value);

                this.byId('navCon').to(currentIdx);
                this._buttonSetting(currentIdx);
            },

            onSave: async function () {
                let oModel = this.getOwnerComponent().getModel("ai");
                if (this.getView().getModel("uiModel").getProperty("/edit")) {
                    let oPublishData = this.getView().getModel("publishModel").getData();
                    if (!oPublishData.name) {
                        MessageToast.show("제목을 입력해주세요.")
                        return;
                    }
                    Modules.messageBoxConfirm("information", "저장하시겠습니까?",
                        "게시물 저장").then(async (bCheck) => {
                            if (bCheck) {
                                let oContent = [];
                                let oNavCon = this.byId("navCon");
                                let aNavConPages = oNavCon.getPages();
                                let currentPage = oNavCon.getCurrentPage();

                                // NavContainer 특성 상 렌더링 되지않으면 component가 생성되지않아 전체 페이지 순회
                                for (let i = 0; i < aNavConPages.length; i++) {
                                    oNavCon.to(aNavConPages[i].getId(), 'show');
                                    await new Promise(resolve => setTimeout(resolve, 300))
                                }
                                oNavCon.to(currentPage.getId(), "show");

                                for (let i = 0; i < aNavConPages.length; i++) {
                                    let pageNum = i + 1;
                                    let oComponent = aNavConPages[i].getComponentInstance();
                                    let oData = oComponent.getPageData();
                                    let oRows = oData.workPage.contents.rows;
                                    for (let i = 0; i < oRows.length; i++) {
                                        let oTemp = {
                                            title: oRows[i].descriptor.value.title,
                                            dashboard_ID: MenuSeq,
                                            ui_seq: i,
                                            page: pageNum,
                                            Child: []
                                        }
                                        oContent.push(oTemp);
                                        for (let j = 0; j < oRows[i].columns.length; j++) {
                                            let oTemp2 = {
                                                page: pageNum,
                                                ui_seq: j,
                                                column_width: oRows[i].columns[j].descriptor.value.columnWidth,
                                                Child: []
                                            }
                                            oTemp.Child.push(oTemp2);
                                            for (let k = 0; k < oRows[i].columns[j].cells.length; k++) {
                                                let oTemp3 = {
                                                    page: pageNum,
                                                    ui_seq: k,
                                                    Child: []
                                                }
                                                oTemp2.Child.push(oTemp3);
                                                for (let z = 0; z < oRows[i].columns[j].cells[k].widgets.length; z++) {
                                                    let oTemp4 = {
                                                        page: pageNum,
                                                        title: "",
                                                        sub_title: "",
                                                        ui_seq: z,
                                                        widget_id: oRows[i].columns[j].cells[k].widgets[z].visualization.id,
                                                    }
                                                    oTemp3.Child.push(oTemp4);
                                                }
                                            }
                                        }
                                    }
                                }
                                let oBinding = oModel.bindContext(`/report_dashboard('${MenuSeq}')`, undefined, undefined, undefined, {
                                    $$updateGroupId: "UpdateDashBoard"
                                });
                                oBinding.getBoundContext().setProperty("name", oPublishData.name);

                                let oConentBinding = oModel.bindList(`/report_list`, undefined, undefined, undefined, {
                                    $filter: `dashboard_ID eq '${MenuSeq}'`,
                                    $$updateGroupId: "UpdateContent"
                                });
                                let aContentContext = await oConentBinding.requestContexts()
                                for (const oContext of aContentContext) {
                                    oContext.delete();
                                }
                                // oBinding.getBoundContext().setProperty("content",oContent);
                                for (const oContentItem of oContent) {
                                    oConentBinding.create(oContentItem);
                                }
                                oModel.submitBatch("UpdateContent").then(async () => {
                                    this.getOwnerComponent().getModel("ai").refresh();
                                    this.getOwnerComponent().getModel("publish").refresh();
                                    MessageToast.show("메뉴가 수정되었습니다.")
                                    this.getOwnerComponent().getRouter().navTo('ReportDetail', { seq: MenuSeq });
                                })
                            }
                        })
                }
                else {
                    let oPublishData = this.getView().getModel("publishModel").getData();
                    if (!oPublishData.name) {
                        MessageToast.show("제목을 입력해주세요.")
                        return;
                    }
                    Modules
                        .messageBoxConfirm(
                            "information",
                            "저장하시겠습니까?",
                            "게시물 저장"
                        )
                        .then(async (bCheck) => {
                            if (bCheck) {
                                let oContent = [];
                                let aCarouselPages = this.byId("navCon").getPages()
                                for (let i = 0; i < aCarouselPages.length; i++) {
                                    let pageNum = i + 1;
                                    let oComponent = aCarouselPages[i].getComponentInstance();
                                    let oData = oComponent.getPageData();
                                    let oRows = oData.workPage.contents.rows;
                                    for (let i = 0; i < oRows.length; i++) {
                                        let oTemp = {
                                            title: oRows[i].descriptor.value.title,
                                            page: pageNum,
                                            ui_seq: i,
                                            Child: []
                                        }
                                        oContent.push(oTemp);
                                        for (let j = 0; j < oRows[i].columns.length; j++) {
                                            let oTemp2 = {
                                                page: pageNum,
                                                ui_seq: j,
                                                column_width: oRows[i].columns[j].descriptor.value.columnWidth,
                                                Child: []
                                            }
                                            oTemp.Child.push(oTemp2);
                                            for (let k = 0; k < oRows[i].columns[j].cells.length; k++) {
                                                let oTemp3 = {
                                                    ui_seq: k,
                                                    Child: [],
                                                    page: pageNum
                                                }
                                                oTemp2.Child.push(oTemp3);
                                                for (let z = 0; z < oRows[i].columns[j].cells[k].widgets.length; z++) {
                                                    let oTemp4 = {
                                                        title: "",
                                                        sub_title: "",
                                                        ui_seq: z,
                                                        page: pageNum,
                                                        widget_id: oRows[i].columns[j].cells[k].widgets[z].visualization.id,
                                                        Child: []
                                                    }
                                                    oTemp3.Child.push(oTemp4);
                                                }
                                            }
                                        }
                                    }

                                    if (oContent.length < 0) {
                                        MessageToast.show("생성할 메뉴가 없습니다.")
                                    }
                                }
                                let oTemp = {
                                    name: oPublishData.name,
                                    content: oContent,
                                };
                                let oBinding = oModel.bindList("/report_dashboard", undefined, undefined, undefined, {
                                    $$updateGroupId: "AddDashBoard"
                                });
                                oBinding.create(oTemp)

                                if (oModel.hasPendingChanges("AddDashBoard")) {
                                    oModel.submitBatch("AddDashBoard").then(async () => {
                                        this.getOwnerComponent().getModel("ai").refresh();
                                        MessageToast.show("메뉴가 생성되었습니다.")
                                        this.getOwnerComponent().getRouter().navTo('ReportList');
                                    })
                                } else {
                                    MessageToast.show("생성할 메뉴가 없습니다.")
                                    this.getOwnerComponent().getModel("ai").refresh();
                                    return;
                                }
                            }
                        })
                }
            },

            onEdit: function () {
                this.byId('workpagesBuilder').removeStyleClass("detail");
                this.oComponent.setEditMode(true);
                this.getView().getModel("uiModel").setProperty("/edit", false)
            },

            onCancel: async function () {
                await Modules.messageBoxConfirm(
                    "warning",
                    "작성된 내용은 저장되지 않습니다. 취소하시겠습니까?",
                    "취소 확인"
                ).then(async (bCheck) => {
                    if (bCheck) {
                        this.onNavBack();
                    }
                });
            },

            addWBPPage: function () {
                let oSwipe = this.byId("navCon");
                let oComponent = new ComponentContainer({
                    name: "bix.common.library.home.library.ushell.components.workPageBuilder",
                    width: "100%",
                    height: "90%",
                    manifest: false,
                    componentCreated: this.workPageBuilderComponentCreated.bind(this),
                    async: true,
                })
                oSwipe.addPage(oComponent);

                // this._createDot();
                //마지막 장으로 이동
                let iIndex = oSwipe.getPages().length - 1
                oSwipe.to(oSwipe.getPages()[iIndex].getId(), 'flip')

                this._buttonSetting(iIndex);
                // this._circleSetting(iIndex);
            },

            // 앞장으로 가기 뒷장으로 가기 버튼 
            navTo: function (oEvent, sType) {
                // 컨테이너 가져오기
                let oSwipe = this.byId("navCon");

                // 현재 페이지 id
                let sCurrentPage = oSwipe.getCurrentPage().getId()

                // 전체 페이지
                let aPages = this.byId("navCon").getPages()

                // 현재 페이지의 index 확인
                let iIndex
                for (let i = 0; i < aPages.length; i++) {
                    if (aPages[i].getId() === sCurrentPage) iIndex = i;
                }

                // type에 따라 index 변화
                if (sType === 'left') {
                    iIndex--
                } else {
                    iIndex++
                }

                // 페이지 이동
                oSwipe.to(oSwipe.getPages()[iIndex].getId(), 'flip')

                // 현재 페이지의 위치에 따라 앞으로 뒤로 버튼의 visible 처리 및 circle 처리
                this._buttonSetting(iIndex);
                // this._circleSetting(iIndex);
            },

            _createDot: function () {
                //circle_container추가
                let oHBox = this.byId("circle_container")
                let oIcon = new Icon({
                    src: "sap-icon://circle-task-2",
                    size: "30%",
                    color: "gray",

                })
                oIcon.addStyleClass("sapUiTinyMarginBegin")
                oHBox.addItem(oIcon)
            },

            // 현재페이지의 circle 진하게
            _circleSetting: function (iIndex) {
                let oHBox = this.byId("circle_container")
                let aItems = oHBox.getItems();

                for (let i = 0; i < aItems.length; i++) {
                    if (i === iIndex) {
                        aItems[i].setColor("black")
                        aItems[i].setSize("50%")
                    } else {
                        aItems[i].setColor("gray")
                        aItems[i].setSize("30%")
                    }
                }
            },

            _buttonSetting: async function (iIndex) {
                // 전체 페이지
                let aPages = this.byId("navCon").getPages()
                let oBeforeButton = this.byId("before")
                let oAfterButton = this.byId("after")

                // 기본 버튼 setting
                oBeforeButton.setVisible(true)
                oAfterButton.setVisible(true)

                // 첫째 페이지
                if (iIndex === 0) {
                    oBeforeButton.setVisible(false)
                    if (aPages.length > 1) {
                        oAfterButton.setVisible(true)
                    } else {
                        oAfterButton.setVisible(false)
                    }
                } else if (iIndex === aPages.length - 1) {// 마지막 페이지
                    oAfterButton.setVisible(false)
                }
            },

            workPageBuilderComponentCreated: async function (oEvent) {
                let oWorkPageBuilderData = {
                    visualizations: {
                        nodes: []
                    },
                    workPage: {
                        contents: {
                            descriptor: {
                                value: {
                                    title: "",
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

                let Visualizations = JSON.parse(this._aWidgetList);
                Visualizations.forEach(viz => {
                    oWorkPageBuilderData.visualizations.nodes.push(JSON.parse(viz.src));
                    oWorkPageBuilderData.workPage.usedVisualizations.nodes.push(JSON.parse(viz.src));
                });

                let oCreatedComponent = oEvent.getParameter("component");
                oCreatedComponent = oEvent.getParameter("component");
                oCreatedComponent.setShowPageTitle(false);
                oCreatedComponent.setNavigationDisabled(true);
                oCreatedComponent.setEditMode(true);

                let fnGetVisualizations = (oEvent) => {
                    let iSkip = oEvent.getParameter("pagination").skip;
                    let iTop = oEvent.getParameter("pagination").top;
                    let aTypes = oEvent.getParameter("types") || [];
                    let sSearchTerm = oEvent.getParameter("search");
                    let aVisualizations = oWorkPageBuilderData.visualizations.nodes;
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
                    setTimeout(() => {
                        oCreatedComponent.setVisualizationData({
                            visualizations: {
                                totalCount: aVisualizations.length,
                                nodes: aVisualizations.slice(iSkip, iSkip + iTop)
                            }
                        });
                    }, 0);
                }

                oCreatedComponent.attachEvent("visualizationFilterApplied", fnGetVisualizations, this);
                oCreatedComponent.setPageData(oWorkPageBuilderData);
            },

            _setHome: async function (aWidgetData, content) {
                await this._cardSetting(aWidgetData);

                this._aWidgetList = JSON.stringify(this._aWidgetList);
                // 수정일 때 콘텐츠 삽입
                if (this.getView().getModel("uiModel").getProperty("/edit")) {
                    await this._contentSetting(content);
                }
            },

            _cardSetting: function (aWidgetData) {
                aWidgetData.forEach(oData => {
                    let oWidget = Modules.cardSetting(oData);
                    this._aWidgetList.push({
                        id: oWidget.id,
                        src: JSON.stringify(oWidget),
                        type: oWidget.type
                    })
                })
            },

            _contentSetting: function (aContentData) {
                // 데이터가 없을 때
                if (aContentData.length === 0) {
                    aContentData = [];
                }
                let oSwipe = this.byId("navCon");

                //페이지별로 데이터 sort
                const mPages = aContentData.reduce((acc, cur) => {
                    const pageNum = cur.page || 1;
                    (acc[pageNum] ||= []).push(cur);
                    return acc;
                }, {});

                Object.keys(mPages).sort((a, b) => a - b).forEach((pageNo) => {
                    const aRows = mPages[pageNo];
                    // aContentData.forEach((oContent) => {
                    let oCreatedComponent = new ComponentContainer({
                        name: "bix.common.library.home.library.ushell.components.workPageBuilder",
                        width: "100%",
                        height: "100%",
                        manifest: false,
                        async: true,
                    })

                    let oWorkPageBuilderData = {
                        visualizations: {
                            nodes: []
                        },
                        workPage: {
                            // id: "standard-workpage",
                            contents: {
                                descriptor: {
                                    value: {
                                        title: "Home",
                                        description: ""
                                    },
                                    schemaVersion: "3.2.0"
                                },
                                rows: []
                            },
                            usedVisualizations: { nodes: [] }
                        }
                    };

                    // 위젯 목록 추가
                    let Visualizations = JSON.parse(this._aWidgetList);
                    Visualizations.forEach(viz => {
                        oWorkPageBuilderData.visualizations.nodes.push(JSON.parse(viz.src));
                        oWorkPageBuilderData.workPage.usedVisualizations.nodes.push(JSON.parse(viz.src));
                    });
                    aRows.forEach((oRow) => {
                        let oNewRow = {
                            id: oRow.ID,
                            descriptor: {
                                schemaVersion: "3.2.0",
                                value: { title: oRow.title }
                            },
                            columns: []
                        }
                        oRow.children.forEach((oColumn) => {
                            let oNewColumn = {
                                id: oRow.ID,
                                descriptor: {
                                    schemaVersion: "3.2.0",
                                    value: { columnWidth: oColumn.column_width }
                                },
                                cells: []
                            }
                            oColumn.children.forEach((oCell) => {
                                let oNewCell = {
                                    widgets: []
                                }
                                oCell.children.forEach((oWidget => {
                                    let oNewWidget = {
                                        visualization: { id: oWidget.widget_id }
                                    }
                                    oNewCell.widgets.push(oNewWidget);
                                }))
                                oNewColumn.cells.push(oNewCell);
                            });

                            oNewRow.columns.push(oNewColumn);
                        });
                        oWorkPageBuilderData.workPage.contents.rows.push(oNewRow);
                    });

                    // 생성된 후의 이벤트 실행
                    oCreatedComponent.attachComponentCreated((oEvent) => {

                        let oComponent = oEvent.getParameter("component");
                        oComponent.setShowPageTitle(false);
                        oComponent.setNavigationDisabled(true);

                        let fnGetVisualizations = (oEvent) => {
                            let iSkip = oEvent.getParameter("pagination").skip;
                            let iTop = oEvent.getParameter("pagination").top;
                            let aTypes = oEvent.getParameter("types") || [];
                            let sSearchTerm = oEvent.getParameter("search");
                            let aVisualizations = oWorkPageBuilderData.visualizations.nodes;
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
                            setTimeout(() => {
                                oComponent.setVisualizationData({
                                    visualizations: {
                                        totalCount: aVisualizations.length,
                                        nodes: aVisualizations.slice(iSkip, iSkip + iTop)
                                    }
                                });
                            }, 0);
                        }
                        oComponent.attachEvent("visualizationFilterApplied", fnGetVisualizations, this);
                        oComponent.setPageData(oWorkPageBuilderData);
                        oComponent.setEditMode(true);
                    })

                    oSwipe.addPage(oCreatedComponent);
                });

            },

            onNavBack: function () {
                let oSwipe = this.byId("navCon");
                oSwipe.removeAllPages();
                this.getOwnerComponent().getRouter().navTo('ReportList');
            },

            /**
             * 필드 초기화
             */
            _onClear: function () {
                Modules.globalClear("Clear", this);
                Modules.globalClear("Input", this);
                Modules.globalClear("Required", this);
            },
        });
    });
