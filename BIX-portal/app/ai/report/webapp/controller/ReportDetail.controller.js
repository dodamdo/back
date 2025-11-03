sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/ComponentContainer",
],
    function (
        Controller,
        JSONModel,
        Modules,
        ComponentContainer,
    ) {
        "use strict";

        let MenuSeq, oWorkPageBuilderData

        return Controller.extend("bix.ai.report.controller.ReportDetail", {
            _aWidgetList: [],

            onInit: function () {
                const myRoute = this.getOwnerComponent().getRouter().getRoute("ReportDetail");
                myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
            },

            onMyRoutePatternMatched: async function (oEvent) {
                this._aWidgetList = [];

                let oSwipe = this.byId("navCon");
                oSwipe.removeAllPages();

                oWorkPageBuilderData = {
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
                MenuSeq = oEvent.getParameter('arguments').seq;

                let oAiModel = this.getOwnerComponent().getModel("ai");
                let sDashBoardPath = `/report_dashboard('${MenuSeq}')`;
                const oDashBoardBinding = oAiModel.bindContext(sDashBoardPath);

                let oPublishModel = this.getOwnerComponent().getModel("publish");
                let sWidgetPath = `/get_all_card_list`;
                const oWidgetBinding = oPublishModel.bindContext(sWidgetPath);

                let sContentPath = `/get_ai_content(dashboard_id='${MenuSeq}')`;
                const oContentBinding = oAiModel.bindContext(sContentPath);

                const [oDashBoardRequest, oWidgetRequest, oContentRequest] = await Promise.all([
                    oDashBoardBinding.requestObject(),
                    oWidgetBinding.requestObject(),
                    oContentBinding.requestObject(),
                ]);
                this.getView().setModel(new JSONModel(oDashBoardRequest), "publishModel");
                this._setHome(oWidgetRequest.value, oContentRequest.value);
            },
            _setHome: async function (aWidgetData, aContentData) {
                // 위젯 목록 추가
                await this._cardSetting(aWidgetData);
                this._aWidgetList = JSON.stringify(this._aWidgetList);

                await this._contentSetting(aContentData);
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

                //페이지별로 데이터 가공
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
                    })

                    oSwipe.addPage(oCreatedComponent);
                    //마지막 장으로 이동
                    oSwipe.to(oSwipe.getPages()[0].getId(), 'flip')
                    this._buttonSetting(0);
                });
            },

            workPageBuilderComponentCreated: function (oEvent) {
                let oCreatedComponent = oEvent.getParameter("component");
                oCreatedComponent.setShowPageTitle(false);
                oCreatedComponent.setNavigationDisabled(true);
                oCreatedComponent.attachEvent("visualizationFilterApplied", this.getVisualizations, this);
                oCreatedComponent.setPageData(oWorkPageBuilderData);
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
                oSwipe.to(oSwipe.getPages()[iIndex].getId(), "flip")
                // 현재 페이지의 위치에 따라 앞으로 뒤로 버튼의 visible 처리                
                this._buttonSetting(iIndex);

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

            onPDF: async function () {
                let oPdfObject = document.querySelector(".workPage");

                new html2canvas(oPdfObject, { scale: 2 }).then((canvas) => {
                    const imgData = canvas.toDataURL("image/png");
                    const pdf = new window.jspdf.jsPDF({
                        orientation: "portrait",
                        unit: "mm",
                        format: "a4"
                    })
                    const imgProps = pdf.getImageProperties(imgData);
                    const pdfWidth = pdf.internal.pageSize.getWidth();
                    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
                    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
                    pdf.save("capture.pdf");
                })
            },

            /**
             * 수정 모드로 변경
             */
            onEdit: function () {
                let oNavCon = this.byId("navCon")
                let iCurrentIdx = oNavCon.getCurrentPage().getId()
                this.getOwnerComponent().getRouter().navTo('ReportListUpdate', { seq: MenuSeq, idx: iCurrentIdx });
            },

            onCancel: function () {
                let oSwipe = this.byId("navCon");
                oSwipe.removeAllPages();
                this.getOwnerComponent().getRouter().navTo("ReportList");
            },
        });
    });
