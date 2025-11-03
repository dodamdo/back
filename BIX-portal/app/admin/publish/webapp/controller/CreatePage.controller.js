sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/m/MessageToast"
],
    function (
        Controller,
        JSONModel,
        Modules,
        MessageToast
    ) {
        "use strict";

        let sEdit, MenuSeq, WorkPageBuilderData;
        let widgetlist = [];

        return Controller.extend("bix.admin.publish.controller.CreatePage", {
            onInit: function () {
                const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteCreatePage");
                myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);

                const myRouteEdit = this.getOwnerComponent().getRouter().getRoute("PublishManagementUpdate");
                myRouteEdit.attachPatternMatched(this.onMyRoutePatternMatchedEdit, this);
            },

            /**
             *  생성 페이지 연결 라우팅
             */
            onMyRoutePatternMatched: async function () {
                widgetlist = [];

                WorkPageBuilderData = this._returnWorkPageBuilderData();
                MenuSeq = null;
                sEdit = false;
                this.getView().setModel(new JSONModel({}), "publishModel");

                this.getView().setModel(new JSONModel({ edit: false }), "uiModel")
                let oModel = this.getOwnerComponent().getModel("publish");   // getModel() 의 파라미터는 모델명
                let sWidgetPath = `/get_all_card_list`;  // 함수 명과 함수에 들어가는 파라미터

                const oWidgetBinding = oModel.bindContext(sWidgetPath);
                let oWidgetRequest = await oWidgetBinding.requestObject();
                this._setHome(oWidgetRequest.value, []);
            },

            /**
             * 수정 페이지 연결 라우팅
             * @param {*} oEvent 
             */
            onMyRoutePatternMatchedEdit: async function (oEvent) {
                widgetlist = [];

                WorkPageBuilderData = this._returnWorkPageBuilderData();

                this.getView().setModel(new JSONModel({ edit: true }), 'uiModel');

                MenuSeq = oEvent.getParameter('arguments').seq;

                sEdit = true;

                const oModel = this.getOwnerComponent().getModel("publish");   // getModel() 의 파라미터는 모델명

                const sDashBoardPath = `/dashboard_list('${MenuSeq}')?$expand=content`;  // 함수 명과 함수에 들어가는 파라미터
                const oDashBoardBinding = oModel.bindContext(sDashBoardPath);
                const oDashBoardRequest = await oDashBoardBinding.requestObject();

                this.getView().setModel(new JSONModel(oDashBoardRequest), "publishModel");

                const sWidgetPath = `/get_all_card_list`;  // 함수 명과 함수에 들어가는 파라미터

                const oWidgetBinding = oModel.bindContext(sWidgetPath);
                const oWidgetRequest = await oWidgetBinding.requestObject();

                const sContentPath = `/get_dashboard_content(dashboard_id='${MenuSeq}')`;  // 함수 명과 함수에 들어가는 파라미터
                const oContentBinding = oModel.bindContext(sContentPath);
                const oContentRequest = await oContentBinding.requestObject();

                this._setHome(oWidgetRequest.value, oContentRequest.value);
            },

            /**
             *  저장, 수정 로직
             */
            onSave: async function () {
                const oModel = this.getOwnerComponent().getModel("publish");
                const oPublishData = this.getView().getModel("publishModel").getData();
                if (!oPublishData.name) {
                    this.byId('widgetTitle').setValueState('Error');
                    MessageToast.show("제목을 입력해주세요.");
                    return;
                }
                const oData = this.oComponent.getPageData();
                const oRows = oData.workPage.contents.rows;

                if (oRows.length === 0 || !oRows) {
                    MessageToast.show("저장할 템플릿이 없습니다.");
                    return
                }
                if (sEdit) {
                    Modules.messageBoxConfirm("information", "수정하시겠습니까?",
                        "템플릿 수정").then(async (bCheck) => {

                            if (bCheck) {
                                let oTarget = [], oContent = [];
                                for (let i = 0; i < oRows.length; i++) {
                                    let oTemp = {
                                        title: oRows[i].descriptor.value.title,
                                        dashboard_ID: MenuSeq,
                                        ui_seq: i,
                                        Child: []
                                    }
                                    oContent.push(oTemp);
                                    for (let j = 0; j < oRows[i].columns.length; j++) {
                                        let oTemp2 = {
                                            ui_seq: j,
                                            column_width: oRows[i].columns[j].descriptor.value.columnWidth,
                                            Child: []
                                        }
                                        oTemp.Child.push(oTemp2);
                                        for (let k = 0; k < oRows[i].columns[j].cells.length; k++) {
                                            let oTemp3 = {
                                                ui_seq: k,
                                                Child: []
                                            }
                                            oTemp2.Child.push(oTemp3);
                                            for (let z = 0; z < oRows[i].columns[j].cells[k].widgets.length; z++) {
                                                let oTemp4 = {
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

                                let oBinding = oModel.bindContext(`/dashboard_list('${MenuSeq}')`, undefined, undefined, undefined, {
                                    $$updateGroupId: "UpdateDashBoard"
                                });
                                oBinding.getBoundContext().setProperty("name", oPublishData.name);

                                let oConentBinding = oModel.bindList(`/dashboard_content`, undefined, undefined, undefined, {
                                    $filter: `dashboard_ID eq '${MenuSeq}'`,
                                    $$updateGroupId: "UpdateContent"
                                });
                                let aContentContext = await oConentBinding.requestContexts();
                                for (const oContext of aContentContext) {
                                    oContext.delete();
                                }
                                // oBinding.getBoundContext().setProperty("content",oContent);
                                for (const oContentItem of oContent) {
                                    oConentBinding.create(oContentItem);
                                }
                                oModel.submitBatch("UpdateContent").then(async () => {
                                    const bChange = oModel.hasPendingChanges('UpdateContent');
                                    if (!bChange) {
                                        MessageToast.show("템플릿이 수정되었습니다.");
                                        this.getOwnerComponent().getRouter().navTo('PublishManagementDetail', { seq: MenuSeq });

                                    } else {
                                        MessageToast.show("템플릿 수정에 실패했습니다.");
                                        oModel.resetChanges("UpdateContent");
                                    }
                                })
                            }
                        })
                }
                else {
                    Modules
                        .messageBoxConfirm(
                            "information",
                            "저장하시겠습니까?",
                            "템플릿 저장"
                        )
                        .then(async (bCheck) => {
                            if (bCheck) {
                                let oPublishData = this.getView().getModel("publishModel").getData();
                                let oTarget = [], oContent = [];
                                let oData = this.oComponent.getPageData();
                                let oRows = oData.workPage.contents.rows;

                                for (let i = 0; i < oRows.length; i++) {
                                    let oTemp = {
                                        title: oRows[i].descriptor.value.title,
                                        ui_seq: i,
                                        Child: []
                                    }
                                    oContent.push(oTemp);
                                    for (let j = 0; j < oRows[i].columns.length; j++) {
                                        let oTemp2 = {
                                            ui_seq: j,
                                            column_width: oRows[i].columns[j].descriptor.value.columnWidth,
                                            Child: []
                                        }
                                        oTemp.Child.push(oTemp2);
                                        for (let k = 0; k < oRows[i].columns[j].cells.length; k++) {
                                            let oTemp3 = {
                                                ui_seq: k,
                                                Child: []
                                            }
                                            oTemp2.Child.push(oTemp3);
                                            for (let z = 0; z < oRows[i].columns[j].cells[k].widgets.length; z++) {
                                                let oTemp4 = {
                                                    title: "",
                                                    sub_title: "",
                                                    ui_seq: z,
                                                    widget_id: oRows[i].columns[j].cells[k].widgets[z].visualization.id,
                                                    Child: []
                                                }
                                                oTemp3.Child.push(oTemp4);
                                            }
                                        }
                                    }
                                }
                                let oTemp = {
                                    name: oPublishData.name,
                                    use_yn: false,
                                    content: oContent,
                                    // target: oTarget,
                                };
                                let oBinding = oModel.bindList("/dashboard_list", undefined, undefined, undefined, {
                                    $$updateGroupId: "AddDashBoard"
                                });
                                oBinding.create(oTemp)
                                if (oModel.hasPendingChanges("AddDashBoard")) {
                                    oModel.submitBatch("AddDashBoard").then(async () => {
                                        MessageToast.show("템플릿이 생성되었습니다.");
                                        this.getOwnerComponent().getRouter().navTo('PublishManagement');
                                    })
                                } else {
                                    MessageToast.show("생성할 템플릿이 없습니다.");
                                    return;
                                }
                            }
                        })
                }
            },

            /**
             * 대시보드 세팅 해줄 카드 세팅
             * @param {*} card      전체 카드 정보
             * @param {*} content  수정 시 불러올 카드 정보
             */
            _setHome: async function (card, content) {
                await this._cardSetting(card);

                widgetlist = JSON.stringify(widgetlist);
                await this._contentSetting(content);
                await this.setWidgetData();

                if (this.oComponent) {
                    await this.oComponent.setPageData(WorkPageBuilderData);
                    const oData = this.oComponent.getPageData();
                    const aRows = oData.workPage.contents.rows;
                    const aClonedRows = structuredClone(aRows);
                    this.getView().getModel('workPageModel').setData(aClonedRows);
                }
            },

            _cardSetting: function (data) {
                for (let i = 0; i < data.length; i++) {
                    let oWidget = Modules.cardSetting(data[i]);
                    widgetlist.push({
                        id: oWidget.id,
                        src: JSON.stringify(oWidget),
                        type: oWidget.type
                    })
                }
            },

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
                                let oTemp3 = {
                                    visualization: { id: data[i].children[j].children[k].children[z].widget_id }
                                }
                                WorkPageBuilderData.workPage.contents.rows[i].columns[j].cells[k].widgets.push(oTemp3)
                            }
                        }
                    }
                }
            },

            /**
             * @param {*} oEvent  manifest 에 선언한 workPagebuilder 라이브러리 인스턴스
             */
            workPageBuilderComponentCreated: function (oEvent) {
                this.oComponent = oEvent.getParameter("component");
                this.oComponent.setShowPageTitle(false);
                this.oComponent.setNavigationDisabled(true);
                this.oComponent.setEditMode(true);
                this.oComponent.attachEvent("visualizationFilterApplied", this.getVisualizations, this);
                this.oComponent.setPageData(WorkPageBuilderData);

                const oData = this.oComponent.getPageData();
                const aRows = oData.workPage.contents.rows;
                // 수정 시 기존 데이터와 비교를 위한(취소 시 메세지박스) 데이터 세팅
                const aClonedRows = structuredClone(aRows);
                this.getView().getModel('workPageModel').setData(aClonedRows);
            },

            /**
             * setWidgetData통해 준비한 카드를 worPageBuilderData 에 전달 
             * @param {*} oEvent 
             */
            getVisualizations: function (oEvent) {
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
                }.bind(this), 0);

            },

            /**
             *  WorkPageBuilder 에 세팅해줄 카드(위젯) 데이터 세팅
             */
            setWidgetData: function () {
                const Visualizations = JSON.parse(widgetlist);
                Visualizations.forEach(viz => {
                    WorkPageBuilderData.visualizations.nodes.push(JSON.parse(viz.src));
                    WorkPageBuilderData.workPage.usedVisualizations.nodes.push(JSON.parse(viz.src));
                });
            },

            /**
             * @returns WorkPageBuilder data를 담을 껍데기 객체 
             */
            _returnWorkPageBuilderData: function () {
                return {
                    visualizations: {
                        nodes: []
                    },
                    workPage: {
                        id: "standard-workpage",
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
                }
            },

            onCancel: async function () {
                if (MenuSeq) {  // 디테일 페이지에서 취소 버튼 클릭 시
                    const oData = this.oComponent.getPageData();
                    const oColumns = oData.workPage.contents.rows;
                    const aOldData = this.getView().getModel('workPageModel').getData();
                    const aOldIds = this._extractCardIds(aOldData);
                    const aNewIds = this._extractCardIds(oColumns);
                    const bFlag = this._compareCardIds(aOldIds, aNewIds);
                 
                    // false 면 변경안됨, true 면 변경됨
                    if (bFlag) {
                        const bCheck = await Modules.messageBoxConfirm('warning', "작성된 내용은 저장되지 않습니다. 취소하시겠습니까?", "취소 확인");
                        if (bCheck) return this.getOwnerComponent().getRouter().navTo('PublishManagementDetail', { seq: MenuSeq });;
                    } else {
                        this.getOwnerComponent().getRouter().navTo('PublishManagementDetail', { seq: MenuSeq });
                    }

                } else { // 생성 페이지에서 취소 버튼 클릭 시
                    this.getOwnerComponent().getRouter().navTo('PublishManagement');
                }
            },
            /**
             * 
             * @param {*} aRows WPB 안에 세팅된 카드 데이터
             * @returns 
             */
            _extractCardIds: function (aRows) {
                const ids = [];
                aRows.forEach((row) => {
                    row.columns.forEach((column) => {
                        column.cells.forEach(cell => {
                            cell.widgets.forEach((widget) => {
                                if (widget.visualization && widget.visualization) {
                                    ids.push(widget.visualization.id);
                                }
                            })
                        });
                    })
                })
                return ids;
            },

            /**
             * 바뀐 카드 데이터가 있는 지 비교하는 함수
             * @param {*} oldIds 기존 카드 데이터 ID
             * @param {*} newIds 새로운 카드 데이터 ID
             * @returns 
             */
            _compareCardIds: function (oldIds, newIds) {
                for (let i = 0; i < oldIds.length; i++) {
                    if (oldIds[i] !== newIds[i]) {
                        return true; //변경됨
                    }
                }
                return false; // 변경안됨
            },

            /**
             * 대시보드 생성 '제목' 라벨  input liveChange
             */
            onWidgetTitleCheck: function () {
                this.byId('widgetTitle').setValueState('None')
            },
        });
    });
