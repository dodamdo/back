sap.ui.define([
    "sap/base/util/ObjectPath",
    "sap/base/util/deepExtend",
    "sap/m/library",
    "sap/ui/core/Fragment",
    "sap/ui/core/library",
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "bix/common/library/home/library/ushell/utils",
    "bix/common/library/home/library/ushell/utils/workpage/WorkPageVizInstantiation",
    "bix/common/library/home/library/ushell/components/workPageBuilder/controller/WorkPageBuilder.accessibility",
    "bix/common/library/home/library/ushell/components/workPageBuilder/controller/WorkPageBuilder.layout",
    "bix/common/library/home/library/ushell/components/workPageBuilder/controller/WorkPageBuilder.controller",
    "sap/ui/integration/library",
    "sap/ui/core/EventBus"


],
    function (
        ObjectPath,
        deepExtend,
        mLibrary,
        Fragment,
        coreLibrary,
        Controller,
        JSONModel,
        Modules,
        utils,
        WorkPageVizInstantiation,
        WorkPageBuilderAccessibility,
        WorkPageBuilderLayoutHelper,
        WorkPageBuilder,
        integrationLibrary,
        EventBus
    ) {
        "use strict";

        let _this, CreateMenuList, EditMenuList, DeleteMenuList, MoveMenuList;
        let SelectedParentIndex, SelectedSeq, ParentFlag, ChildrenFlag;
        let widgetlist = [];
        let WorkPageBuilderData;
        let bInitCheck = false;
        let etag
        let oI18n
        let ValueState, CONFIGURATION_LEVELS, MIN_GRID_COLUMN_WIDTH, MAX_GRID_COLUMN_WIDTH, STEP_SIZE
        let MAX_COLUMNS_PER_ROW, LoadState, InvisibleMessageMode, CardPreviewMode, aVisualizations;


        return Controller.extend("bix.common.dashboard.controller.Home", {
            WorkPageBuilder: WorkPageBuilder,
            _oEventBus: EventBus.getInstance(),

            onInit: function () {
                _this = this;
                this.getView().setModel(new JSONModel({ "userName": null, "month": null, "deadline": null }), "information");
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
                const myRoute = this.getOwnerComponent().getRouter().getRoute("Home");
                myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
                this.getView().setModel(new JSONModel({ edit: false }), "editUi");
            },
            onMyRoutePatternMatched: async function (oEvent) {
                let oDateModel = this.getOwnerComponent().getModel("cm");
                let aData = await oDateModel.bindContext('/Version').requestObject();
                let oData = aData.value.find((data) => data.tag === 'C')
                let sTodayYear = oData.year
                let sTodayMonth = oData.month

                this.getView().setModel(new JSONModel(oData), "date")
                // let sTodayMonth = (new Date().getMonth() + 1).length > 1 ? (new Date().getMonth() + 1) : "0" + (new Date().getMonth() + 1);
                // let sTodayMonth = (new Date().getMonth()).length > 1 ? (new Date().getMonth()) : "0" + (new Date().getMonth()); // 지난달 로직 임시로 -1, datepicker Date형식으로 기입 필요
                // let sTodayYear = new Date().getFullYear();
                // this.getView().getModel('information').setProperty("/userName", sUserName);
                this.getView().getModel('information').setProperty("/month", sTodayYear + "-" + sTodayMonth);
                this.getView().getModel('information').setProperty("/deadline", sTodayYear + "-" + sTodayMonth);
                this.byId('dashinfo').setText(sTodayYear + "-" + sTodayMonth + ' 마감 실적 기준 현황입니다.');

                //다른 manifest에 속한 카드에 초기 데이터 넘겨주기 세션스토리지
                let sOriginInit = sessionStorage.getItem("initSearchModel")
                 let oSettingData;
                 if (sOriginInit) {
                    oSettingData = JSON.parse(sOriginInit);
                    oSettingData["yearMonth"] = new Date(sTodayYear + "-" + sTodayMonth)
                    oSettingData["orgId"] = "5"
                } else {
                     oSettingData = { 
                        yearMonth: new Date(sTodayYear + "-" + sTodayMonth),
                        orgId : "5"
                    }
                 }
                 sessionStorage.setItem("initSearchModel", JSON.stringify(oSettingData))

                // Eventbus publish를 위한 change 이벤트 발생
                // this.byId("monthpicker").
                // 
                // 
                // 
                // 
                // 
                // 
                // 
                // ({value: new Date()});

                oI18n = _this.getView().getModel("i18n").getResourceBundle();
                widgetlist = [];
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
                CreateMenuList = [];
                EditMenuList = [];
                DeleteMenuList = [];
                MoveMenuList = [];
                bInitCheck = false;

                let oModel = this.getOwnerComponent().getModel("publish");
                // card list
                let sWidgetPath = `/get_all_card_list`;
                const oWidgetBinding = oModel.bindContext(sWidgetPath);
                let oWidgetRequest= await oWidgetBinding.requestObject();
                
                // content
                let sContentPath = `/get_dashboard_display_content`;
                const oContentBinding = oModel.bindContext(sContentPath);
                let oContentRequest= await oContentBinding.requestObject();

                this._setHome([], oWidgetRequest.value, oContentRequest.value);

                // let aData = oResult[0][1];
                // let customOrder = ["Main", "Team", "My Work"];
                // function sortData(aData) {
                //     let aCustomItems = [];
                //     let aOtherItems = [];
                //     aData.forEach(function (item) {
                //         if (!customOrder.includes(item.name)) {
                //             aOtherItems.push(item);
                //         }
                //     });

                //     aOtherItems.sort(function (a, b) {
                //         return a.seq - b.seq;
                //     });

                //     aData.forEach(function (item) {
                //         if (customOrder.includes(item.name)) {
                //             aCustomItems.push(item);
                //         }
                //     })
                //     aCustomItems.sort(function (a, b) {
                //         return customOrder.indexOf(a.name) - customOrder.indexOf(b.name);
                //     });
                //     aCustomItems.filter((item) => {
                //         item.name = oI18n.getText(item.name.toLowerCase().replace(" ", "_"));
                //         return item;
                //     })
                //     return aCustomItems.concat(aOtherItems);
                // }
                // let aSortedData = sortData(aData);
                // this.getView().setModel(new JSONModel(aSortedData), 'upmenu');
                _this.getView().getModel("editUi").setProperty("/edit", false);
                _this._globalVarSet();

                // FCL setBusy 해제
                this._oEventBus.publish("mainApp", "busy", {loaded: true});
            },

            _setHome: async function (tile, card, content) {
                await this._tileSetting(tile);
                await this._cardSetting(card);

                widgetlist = JSON.stringify(widgetlist);
                await this._contentSetting(content);
                this.setWidgetData();
                if (this.oComponent) {
                    this.oComponent.setPageData(WorkPageBuilderData);
                }
            },

            _tileSetting: function (data) {
                for (let i = 0; i < data.length; i++) {
                    let oWidget = Modules.tileSetting(data[i]);
                    widgetlist.push({
                        id: oWidget.id,
                        src: JSON.stringify(oWidget),
                        type: oWidget.type
                    })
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
                        id: globalThis.crypto.randomUUID(),
                        descriptor: {
                            schemaVersion: "3.2.0",
                            value: { title: data[i].title }
                        },
                        columns: []
                    }
                    WorkPageBuilderData.workPage.contents.rows.push(oTemp)
                    for (let j = 0; j < data[i].children.length; j++) {
                        let oTemp2 = {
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
            _globalVarSet: async function () {
                oI18n = this.getView().getModel("i18n").getResourceBundle();
                this._fnDeleteRowHandler = this.deleteRow.bind(this);
                this._fnDeleteCellHandler = this.deleteCell.bind(this);
                this._fnSaveCardConfiguration = this._onSaveCardEditor.bind(this);
                this._fnResetCardConfiguration = this._onResetCardConfigurations.bind(this);

                ValueState = coreLibrary.ValueState;
                CONFIGURATION_LEVELS = ["PR", "CO", "PG" /*, "US"*/];
                MIN_GRID_COLUMN_WIDTH = 6;
                MAX_GRID_COLUMN_WIDTH = 24;
                STEP_SIZE = 2;
                MAX_COLUMNS_PER_ROW = 4; //섹션 갯수
                LoadState = mLibrary.LoadState;
                InvisibleMessageMode = coreLibrary.InvisibleMessageMode;
                CardPreviewMode = integrationLibrary.CardPreviewMode;
                aVisualizations = WorkPageBuilderData.visualizations.nodes;

                this.oWorkPageBuilderAccessibility = new WorkPageBuilderAccessibility();
                this.oWorkPageVizInstantiation = await WorkPageVizInstantiation.getInstance();
            },

            workPageBuilderComponentCreated: function (oEvent) {
                this.oComponent = oEvent.getParameter("component");
                this.oComponent.setShowPageTitle(false);
                this.oComponent.setNavigationDisabled(true);
                this.oComponent.setEditMode(false); //****** */
                this.oComponent.attachEvent("visualizationFilterApplied", this.getVisualizations, this);
                this.oComponent.setPageData(WorkPageBuilderData);
                // sap.ui.getCore().byId(this.byId('workpagesBuilder').mAggregations.content.mAggregations.mainContents[1].mAssociations.component+'---workPageBuilder--workPage').setBreakpoint('st-lp-4')

            },

            getVisualizations: function (oEvent) {

                let iSkip = oEvent.getParameter("pagination").skip;
                let iTop = oEvent.getParameter("pagination").top;
                let aTypes = oEvent.getParameter("types") || [];
                let sSearchTerm = oEvent.getParameter("search");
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
            _viewDataSet: function () {
                let oWorkPage = this.byId("workpagesBuilder");
                let loadData;
                if (localStorage.getItem("workpageData")) {
                    loadData = localStorage.getItem("workpageData");

                } else {
                    loadData = null;
                }

                this.oModel = new JSONModel({
                    maxColumns: MAX_COLUMNS_PER_ROW,
                    editMode: true,
                    previewMode: false,
                    loaded: false,
                    navigationDisabled: false,
                    showFooter: false,
                    showPageTitle: false,
                    data: {
                        workPage: loadData === null ? null : loadData.workPage,
                        visualizations: [],
                        usedVisualizations: loadData === null ? [] : loadData.usedVisualizations
                    }
                });
                this.oModel.setSizeLimit(Infinity);

                oWorkPage.bindElement({
                    path: "/data/workPage",
                });

                this.getView().setModel(this.oModel);
                this.getView().getModel();
                WorkPageBuilderLayoutHelper.register(oWorkPage);
                this.getView().setModel(WorkPageBuilderLayoutHelper.getModel(), "viewSettings");

            },

            setWidgetData: function () {
                let Visualizations = JSON.parse(widgetlist);
                Visualizations.forEach(viz => {
                    WorkPageBuilderData.visualizations.nodes.push(JSON.parse(viz.src));
                    WorkPageBuilderData.workPage.usedVisualizations.nodes.push(JSON.parse(viz.src));
                });

            },

            _onClear: function () {
                Modules.globalClear("Clear", this);
                Modules.globalClear("Input", this);
                Modules.globalClear("Required", this);
            },

            /**
             * Set the editMode to true or false
             * @param {boolean} bEditMode true or false
             *
             * @private
             * @since 1.109.0
             */
            setEditMode: function (bEditMode) {
                this.oModel.setProperty("/editMode", !!bEditMode);
            },

            /**
             * Set the previewMode to true or false
             * @param {boolean} bPreviewMode true or false
             *
             * @private
             * @since 1.116.0
             */
            setPreviewMode: function (bPreviewMode) {
                this.oModel.setProperty("/previewMode", !!bPreviewMode);
            },

            /**
             * Get the previewMode property from the model
             * @returns {boolean} the previewMode property value
             * @private
             * @since 1.116.0
             */
            getPreviewMode: function () {
                return this.oModel.getProperty("/previewMode");
            },

            /**
             * Get the editMode property from the model
             * @returns {boolean} the editMode property value
             * @private
             * @since 1.109.0
             */
            getEditMode: function () {
                return this.oModel.getProperty("/editMode");
            },

            /**
             * Set the showFooter property to true or false
             * @param {boolean} bVisible true or false
             *
             * @private
             * @since 1.110.0
             */
            setShowFooter: function (bVisible) {
                this.oModel.setProperty("/showFooter", !!bVisible);
            },

            /**
             * Set the showPageTitle property to true or false
             * @param {boolean} bVisible true or false
             *
             * @private
             * @since 1.116.0
             */
            setShowPageTitle: function (bVisible) {
                this.oModel.setProperty("/showPageTitle", !!bVisible);
            },

            /**
             * Set the model data with the WorkPage data
             * @param {{workPage: object, usedVisualizations: object[]}} oPageData WorkPage data object
             *
             * @private
             * @since 1.109.0
             */
            setPageData: function (oPageData) {
                let oMappedVisualizations = {};
                let aUsedVisualizations = ObjectPath.get(
                    "workPage.usedVisualizations.nodes",
                    oPageData
                );
                let oWorkPageContents = ObjectPath.get(
                    "workPage.contents",
                    oPageData
                );

                if (aUsedVisualizations && aUsedVisualizations.length > 0) {
                    // create a map for the usedVisualizations using the id as a key.
                    oMappedVisualizations = aUsedVisualizations.reduce(function (
                        oAcc,
                        oViz
                    ) {
                        oAcc[oViz.id] = oViz;
                        return oAcc;
                    },
                        {});
                }

                this.oModel.setProperty(
                    "/data/usedVisualizations",
                    oMappedVisualizations
                );
                this.oModel.setProperty("/data/workPage", oWorkPageContents);
                this.oModel.setProperty("/loaded", true);
            },

            /**
             * Get the WorkPage data from the model.
             * It must also include the usedVisualizations array, because of the reuse scenario.
             * It is necessary that the same data structure is returned that is put into setPageData.
             *
             * @returns {{workPage: {contents: object, usedVisualizations: {nodes: object[]} }}} The WorkPage data to save.
             * @private
             * @since 1.109.0
             */
            getPageData: function () {
                let oMappedVisualizations =
                    this.oModel.getProperty("/data/usedVisualizations") || {};
                return {
                    workPage: {
                        contents: this.oModel.getProperty("/data/workPage"),
                        usedVisualizations: {
                            nodes: Object.values(oMappedVisualizations),
                        },
                    },
                };
            },

            /**
             * Set the paginated visualization data for the ContentFinder.
             *
             * @param {{visualizations: {nodes: object[]}}} oVizNodes an Array of Visualizations' objects
             * @returns {Promise} A promise resolving when the data has been set to the contentFinder
             *
             * @private
             * @since 1.115.0
             */
            setVisualizationData: function (oVizNodes) {
                return this.oContentFinderPromise.then(function (oContentFinder) {
                    oContentFinder.setVisualizationData(oVizNodes);
                });
            },

            /**
             * Deletes the cell from the model.
             *
             * @param {sap.base.Event} oEvent The button click event.
             */

            /**
             * Deletes the provided cell.
             *
             * @param {sap.base.Event} oEvent The "press" event.
             * @param {object} cellData Object containing the cell to delete.
             * @param {sap.ushell.components.workPageBuilder.controls.WorkPageCell} cellData.cell The cell to delete.
             * @param {boolean} cellData.dialog True if a dialog is shown to confirm the deletion.
             * @returns {Promise} A promise resolving when the cell has been deleted.
             */
            deleteCell: function (oEvent, cellData) {
                let oCell = cellData.cell;
                let oModel = this.getView().getModel();
                let oColumn = oCell.getParent();
                let iCellIndex = oColumn.indexOfAggregation("cells", oCell);
                let sCellsPath = oColumn.getBindingContext().getPath() + "/cells";
                let aCells = oModel.getProperty(sCellsPath);

                // Filter out the cell at iCellIndex instead of splicing to avoid mutation of the original array.
                let aNewCells = aCells.filter(function (oOriginalCell, iIndex) {
                    return iIndex !== iCellIndex;
                });

                oModel.setProperty(sCellsPath, aNewCells);
                this.getOwnerComponent().fireEvent("workPageEdited");
                if (cellData.dialog) {
                    return this.oDeleteCell.then(function (oDialog) {
                        oDialog.close();
                    });
                }
                return Promise.resolve();
            },


            /**
             * Deletes the row with the context given in oRowData.
             *
             * @returns {Promise} A promise resolving when the row has been deleted.
             *
             * @param {sap.base.Event} oEvent The "press" event.
             * @param {object} oRowData Object containing the WorkPageRow context to delete.
             */
            deleteRow: function (oEvent, oRowData) {
                let oModel = this.getView().getModel();
                let oWorkPageRowContext = oRowData.rowContext;
                let aRows = oModel.getProperty("/data/workPage/rows");
                let oRowContextData = oWorkPageRowContext.getObject();

                // Filter out the row with the given id to avoid mutation of the original array.
                let aFilteredRows = aRows.filter(function (oRow) {
                    return oRow.id !== oRowContextData.id;
                });

                oModel.setProperty("/data/workPage/rows", aFilteredRows);
                this.getOwnerComponent().fireEvent("workPageEdited");
                return this.oLoadDeleteDialog.then(function (oDialog) {
                    oDialog.close();
                });
            },

            /**
             *
             * @param {sap.base.Event} oEvent The press event.
             * @param {{ widgetContextPath: string, widgetConfigurations: Configuration[] }} oContextData The context data object.
             * @since 1.117.0
             * @private
             */
            _onResetCardConfigurations: function (oEvent, oContextData) {
                let oDialog = oEvent.getSource().getParent();
                let aWidgetConfigurations = oContextData.widgetConfigurations;
                let sWidgetConfigurationsPath =
                    oContextData.widgetContextPath + "/configurations";
                let aRemainingConfigurations = aWidgetConfigurations.filter(function (
                    oConfig
                ) {
                    return oConfig.level !== "PG";
                });

                this.oModel.setProperty(
                    sWidgetConfigurationsPath,
                    aRemainingConfigurations
                );

                this.getOwnerComponent().fireEvent("workPageEdited");

                oDialog.close();
            },

            /**
             * Saves the card's new configuration
             * @since 1.114.0
             * @param {sap.base.Event} oEvent The event object.
             * @param {string} sWidgetContextPath The path to the card.
             * @private
             */
            _onSaveCardEditor: function (oEvent, sWidgetContextPath) {
                let oDialog = oEvent.getSource().getParent();
                let oCardEditor = oDialog.getContent()[0];
                let oCard = oCardEditor.getCard();
                let sWidgetConfigurationsPath =
                    sWidgetContextPath + "/configurations";
                let oCurrentSettings = oCardEditor.getCurrentSettings();
                let aWidgetConfigurations =
                    this.oModel.getProperty(sWidgetConfigurationsPath) || [];

                let oWidgetConfiguration = aWidgetConfigurations.find(function (
                    oConfiguration
                ) {
                    return oConfiguration.level === "PG";
                });

                if (!oWidgetConfiguration) {
                    oWidgetConfiguration = {};
                    oWidgetConfiguration.id = this._generateUniqueId();
                    oWidgetConfiguration.level = "PG";
                    oWidgetConfiguration.settings = {
                        value: oCurrentSettings,
                        schemaVersion: "3.2.0",
                    };
                    aWidgetConfigurations.push(oWidgetConfiguration);
                } else {
                    aWidgetConfigurations = aWidgetConfigurations.map(function (
                        oConfiguration
                    ) {
                        if (oConfiguration.level === "PG") {
                            oConfiguration.settings.value = deepExtend(
                                {},
                                oConfiguration.settings.value,
                                oCurrentSettings
                            );
                        }
                        return oConfiguration;
                    });
                }

                this.oModel.setProperty(
                    sWidgetConfigurationsPath,
                    aWidgetConfigurations
                );

                oCard.setManifestChanges([oCurrentSettings]);
                
                this.getOwnerComponent().fireEvent("workPageEdited");

                oDialog.close();
            },


            /**
             * Check if Navigation is disabled
             *
             * @private
             * @since 1.109.0
             */

            getNavigationDisabled: function () {
                return this.oModel.getProperty("/navigationDisabled");
            },

            /**
             * Disable the navigation on tiles and widgets
             * @param {boolean} bNavigation true or false
             *
             * @private
             * @since 1.109.0
             */

            setNavigationDisabled: function (bNavigation) {
                this.oModel.setProperty("/navigationDisabled", bNavigation);
            },

            /**
             * Returns a unique id which does not yet exist on the WorkPage.
             * Optionally an array of existing IDs can be given as an argument.
             * This can be helpful if new entities are created in a loop but not yet entered into the model.
             *
             * @since 1.112.0
             * @param {string[]} [aExistingIds] An array of existing IDs as strings.
             * @returns {string} A unique ID.
             * @private
             */
            _generateUniqueId: function (aExistingIds) {
                // make a copy to not change the passed array.
                let aIds = (aExistingIds || []).concat([]);
                let oWorkPage = this.oModel.getProperty("/data/workPage");
                let fnCollectIds = this._collectIds.bind(this);

                aIds = aIds.concat(fnCollectIds(oWorkPage));

                (oWorkPage.rows || []).forEach(function (oRow) {
                    aIds = aIds.concat(fnCollectIds(oRow));
                    (oRow.columns || []).forEach(function (oColumn) {
                        aIds = aIds.concat(fnCollectIds(oColumn));
                        (oColumn.cells || []).forEach(function (oCell) {
                            aIds = aIds.concat(fnCollectIds(oCell));
                            (oCell.widgets || []).forEach(function (oWidget) {
                                aIds = aIds.concat(fnCollectIds(oWidget));
                            });
                        });
                    });
                });

                aIds = aIds.filter(function (sId) {
                    return !!sId;
                });

                return utils.generateUniqueId(aIds);
            },

            /**
             * Collects the id and all the configuration ids of an entity on the WorkPage.
             *
             * @param {object} oEntity An entity on the WorkPage
             * @returns {string[]} An array of all ids related to this entity.
             * @private
             * @since 1.116.0
             */
            _collectIds: function (oEntity) {
                let aIds = [oEntity.id];
                let aSettings = oEntity.configurations || [];

                let aConfigIds = aSettings.map(function (oConfig) {
                    return oConfig.id;
                });

                return aIds.concat(aConfigIds);
            },
            removeWeekNum: function (oEvent) {
                oEvent.getSource()._getCalendar().setShowWeekNumbers(false);
            },
            deadlinchange: function (oEvent) {
                this.byId('dashinfo').setText(oEvent.getSource().getValue() + ' 마감 실적 기준 현황입니다.');

                let dSelectedDate = oEvent.getSource().getDateValue();
                let sYear = String(dSelectedDate.getFullYear());
                let sMonth = String(dSelectedDate.getMonth() + 1).padStart(2, "0");


                 //다른 manifest에 속한 카드에 초기 데이터 넘겨주기용 세션스토리지
                 let sOriginInit = sessionStorage.getItem("initSearchModel")
                 let oSettingData;
                 if (sOriginInit) {
                    oSettingData = JSON.parse(sOriginInit);
                    oSettingData["yearMonth"] = new Date(sYear + "-" + sMonth)
                    oSettingData["orgId"] = "5"
                } else {
                     oSettingData = { 
                        yearMonth: new Date(sYear + "-" + sMonth),
                        orgId : "5"
                    }
                 }
                 sessionStorage.setItem("initSearchModel", JSON.stringify(oSettingData))

                this._oEventBus.publish("home", "search", { orgId: '5', year: sYear, month: sMonth });
            },
            
        });
    });
