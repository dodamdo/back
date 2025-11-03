sap.ui.define([
    "sap/ui/core/Fragment",
    "sap/ui/core/Control",
    "sap/m/MessageBox",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "sap/ui/model/odata/v4/ODataModel",
    "bix/common/library/control/Modules",
],
    function (Fragment, Control, MessageBox, JSONModel, Filter, FilterOperator, Sorter, ODataModel, Modules) {
        "use strict";

        var oExtendControl = {
            metadata: {
                properties: {
                    contentWidth: { type: "string", defaultValue: "30rem" },    // Dialog 너비
                    contentHeight: { type: "string", defaultValue: "auto" },    // Dialog 높이
                    fragmentController: { type: "object" }, // Dialog를 제어하는 컨트롤러
                    fragmentLoaded: { type: "function" },
                    bindingSource: { type: "object" },  // ValueHelp가 설정된 요소
                    level: { type: "string", defaultValue: "hdqt" },   // 조직을 보여줄 최소 레벨 단위
                    returnValue: { type: "string", defaultValue: "org_name" },  // bindingSource에 설정할 필드
                    maxSelectLevel: { type: "string" },   // 선택 가능한 최대 조직 레벨
                    minSelectLevel: { type: "string" },   // 선택 가능한 최소 조직 레벨
                },
                aggregations: {
                    _table: { type: "object", multiple: false, visibility: "hidden" }
                },
                events: {
                    beforeOpen: {},
                    beforeClose: {},
                    afterOpen: {},
                    afterClose: {},
                    afterSave: {},  // 저장 이후 실행할 로직
                }
            },

            _pDialog: undefined,
            _oDialog: undefined,
            /**
             * 선택한 조직 정보
             */
            _oSelectedData: {},

            /**
             * 코드 관리 Org Level 데이터
             */
            _aOrgLevelData: [],

            constructor: function () {
                Control.prototype.constructor.apply(this, arguments);

                if (!this._oDialog) {
                    this._loadFragment();
                }
            },

            init: function () {
                Control.prototype.init.apply(this, arguments);
            },

            _loadFragment: async function () {
                if (!this._pDialog) {
                    this._pDialog = new Promise(function (resolve) {
                        let oController = this.getFragmentController();
                        let fnFragmentLoaded = this.getFragmentLoaded();

                        Fragment.load({
                            id: this.getId(),
                            name: `bix.common.library.customDialog.OrgSingleSelect`,
                            controller: oController,
                        }).then(function (oDialog) {
                            this._oDialog = oDialog;

                            // 모델 적용
                            const oDataModel = new ODataModel({
                                serviceUrl: "../odata/v4/cm/",
                                synchronizationMode: "None",
                                operationMode: "Server",
                                earlyRequests: true,
                            });
                            oDialog.setModel(oDataModel);

                            // 속성 적용
                            oDialog.setContentWidth(this.getContentWidth());
                            oDialog.setContentHeight(this.getContentHeight());

                            // 취소 버튼 클릭 이벤트
                            let oCloseButton = Fragment.byId(this.getId(), "closeButton");
                            oCloseButton.attachPress(function () {
                                this.close();
                            }.bind(this));

                            // 취소 버튼 클릭 이벤트
                            let oCancelButton = Fragment.byId(this.getId(), "cancelButton");
                            oCancelButton.attachPress(function () {
                                this.close();
                            }.bind(this));

                            // 등록 버튼 클릭 이벤트
                            let oSaveButton = Fragment.byId(this.getId(), "saveButton");
                            oSaveButton.attachPress(function () {
                                //tree table 로직
                                let oTable = Fragment.byId(this.getId(), "treeTable");

                                // 선택된 조직이 없을 때
                                if (!this._oSelectedData?.org_id) {
                                    MessageBox["warning"]('조직을 선택해주세요.');
                                    return;
                                }

                                // 선택 가능한 레벨
                                const oMinOrgCode = this._aOrgLevelData.find(oData => oData.value === this.getMinSelectLevel()); // 제일 낮은 조직
                                const iMinOrgOrder = oMinOrgCode?.sort_order;

                                const oMaxOrgCode = this._aOrgLevelData.find(oData => oData.value === this.getMaxSelectLevel()); // 제일 높은 조직
                                const iMaxOrgOrder = oMaxOrgCode?.sort_order;

                                const oSelectOrgCode = this._aOrgLevelData.find(oData => oData.value === this._oSelectedData.org_level);
                                const iSelectOrgOrder = oSelectOrgCode?.sort_order;

                                if (iSelectOrgOrder > iMinOrgOrder) {
                                    MessageBox["warning"](`${oMinOrgCode?.name} 이상의 조직을 선택해주세요.`);
                                    return;
                                } else if (iSelectOrgOrder < iMaxOrgOrder) {
                                    MessageBox["warning"](`${oMaxOrgCode?.name} 이하의 조직을 선택해주세요.`);
                                    return;
                                }

                                // 멀티 인풋으로 열고 저장시 (value 속성 -> name / name 속성 -> id 입력)
                                let oBindingSource = this.getBindingSource();
                                let oValueModel = oBindingSource.getBinding("value").getModel();
                                let sValuePath = oBindingSource.getBinding("value").getPath();
                                let sOdataName = oBindingSource.getBindingInfo('value').parts[0].model || '';
                                if (oValueModel.getMetadata().getName().includes("v4")) {  // V4Model
                                    oBindingSource.getBindingContext(sOdataName).setProperty(sValuePath, this._oSelectedData[this.getReturnValue()]);
                                } else {    // JSONModel
                                    oValueModel.setProperty(sValuePath, this._oSelectedData[this.getReturnValue()]);
                                }

                                let oNameModel = oBindingSource.getBinding("name")?.getModel();
                                if (oNameModel) {
                                    // ui.Table에 바인딩된 fragment 사용시에 판별하여 id 바인딩
                                    if (oBindingSource.getBinding("name")?.getContext(sOdataName)) {
                                        oNameModel.setProperty(oBindingSource.getBinding("name").getContext().getPath() + "/" + oBindingSource.getBinding("name").getPath(), this._oSelectedData.org_id);
                                    } else {
                                        let sNamePath = oBindingSource.getBinding("name").getPath();
                                        oNameModel.setProperty(sNamePath, this._oSelectedData.org_id);
                                    }


                                }

                                // Input Value 및 ValueState 설정
                                oBindingSource.setValue?.(this._oSelectedData[this.getReturnValue()]);
                                if (!oBindingSource.getBinding("name")?.getContext(sOdataName)) oBindingSource.setValueState("None");

                                // orgType 넘기기
                                let sType;
                                if (this._oSelectedData.org_level === "lv1") {
                                    sType = "전사"
                                } else if (this._oSelectedData.org_level === "div") {
                                    sType = "부문"
                                } else if (this._oSelectedData.org_level === "hdqt") {
                                    sType = "본부"
                                } else if (this._oSelectedData.org_level === "team") {
                                    sType = "팀"
                                }

                                if (!oBindingSource.getBinding("name")?.getContext(sOdataName)) {
                                    this.getBindingSource().getBinding("value").getModel().oData["org_tp"] = this._oSelectedData.org_tp;
                                    this.getBindingSource().getBinding("value").getModel().oData["orgType"] = sType;
                                    this.getBindingSource().getBinding("value").getModel().oData["org_level"] = this._oSelectedData.org_level;
                                }

                                // Dialog 닫기
                                if (this._oDialog) {
                                    oCancelButton.firePress();

                                    // 사용자가 전달한 저장 이후 실행될 로직
                                    this.fireAfterSave();
                                };
                            }.bind(this));

                            // 검색창 검색 이벤트
                            let oSearchField = Fragment.byId(this.getId(), "searchField");
                            oSearchField.attachEvent("search", function (oEvent) {
                                this._onSearch(oEvent);
                            }.bind(this));

                            // 테이블 행 선택 이벤트
                            let oTable = Fragment.byId(this.getId(), "treeTable");
                            oTable.attachEvent("rowSelectionChange", function (oEvent) {
                                let oInput = Fragment.byId(this.getId(), "input");

                                if (oEvent.getSource().getSelectedIndex() === -1) {   // 선택된 데이터가 없을 때 Input 초기화
                                    this._oSelectedData = null;
                                    oInput.setValue(null);
                                } else {
                                    let oBindingObject = oEvent.getParameters()["rowContext"]?.getObject();

                                    this._oSelectedData = oBindingObject;
                                    oInput.setValue(oBindingObject.org_name);
                                }
                            }.bind(this));

                            // Dialog 열기 전 실행 로직
                            oDialog.attachBeforeOpen(async function (oEvent) {
                                // 테이블 행 선택 해제
                                let oTable = Fragment.byId(this.getId(), "treeTable");
                                oTable.setSelectedIndex(-1);

                                // 테이블 스크롤 최상단으로 이동
                                oTable.setFirstVisibleRow(0);

                                // 서치필드 초기화
                                let oSearchField = Fragment.byId(this.getId(), "searchField");
                                oSearchField.setValue(null);

                                // 조직 데이터 호출
                                await this._bindTable(oEvent);

                                // 코드 관리 조직 레벨 마스터 데이터 호출
                                if (!this._aOrgLevelData.length) {
                                    const sPath = `/GetCodeItemView(category='org_level')/Set`;
                                    const aSorter = new Sorter("sort_order");   // sort_order 오름차순
                                    const oParam = { $select: "value,name,sort_order" };
                                    this._aOrgLevelData = await Modules.getBindListData(oDataModel, sPath, null, aSorter, null, oParam);
                                }

                                // 테이블에 바인딩된 데이터
                                let aBindingContexts = oTable.getBinding("rows").getContexts();
                                let oBindingObject = aBindingContexts.map(oContext => oContext.getObject());

                                // 기존에 선택했던 값이 있는 경우 Dialog의 하단 Input에 선택했던 값 입력
                                let oInput = Fragment.byId(this.getId(), "input");
                                let oBindingSource = this.getBindingSource();
                                let sBindingSourceValue = oBindingSource.getValue?.();
                                this._oSelectedData = oBindingObject.find(oData => oData[this.getReturnValue()] === sBindingSourceValue) || null;

                                // valueHelp가 있는 요소에 입력된 조직 이름이 유효할 때 Fragment의 input에도 조직 이름 삽입
                                oInput.setValue(this._oSelectedData?.org_name || null);

                                // rowsUpdated 이벤트 추가 (스크롤 시 선택된 항목 체크 로직)
                                let fRowsUpdated = function (oEvent) {
                                    let oBindingSource = this.getBindingSource();
                                    let sValue = oBindingSource.getValue?.();

                                    if (sValue) {
                                        // 테이블 데이터 중 선택되어 있는 값이 있는 경우 Selected 처리
                                        let aRows = oTable.getRows();
                                        let oSelectedRow = aRows.find((oRow) => {
                                            let oBindingContext = oRow.getBindingContext("orgModel");
                                            if (!oBindingContext) return;

                                            let oBindingObject = oBindingContext.getObject();
                                            if (oBindingObject[this.getReturnValue()] === sValue) {
                                                return true;
                                            }
                                        })

                                        if (oSelectedRow) {
                                            let iIndex = oSelectedRow.getIndex();
                                            oTable.setSelectedIndex(iIndex);
                                        }
                                    }
                                }.bind(this);

                                // rowsUpdated 이벤트가 존재하지 않을 경우에만 attach
                                if (!oTable._fnRowsUpdated) {
                                    oTable._fnRowsUpdated = fRowsUpdated;
                                    oTable.attachEvent("rowsUpdated", fRowsUpdated);
                                }

                                oTable.fireRowsUpdated();
                            }.bind(this));

                            oDialog.attachEventOnce("beforeOpen", function () {
                                // 서치필드에 검색 이벤트 지정
                                let oSearchField = Fragment.byId(this.getId(), "searchField");
                                oSearchField.attachEvent("search", this._bindTable.bind(this));
                            }.bind(this));

                            oDialog.attachBeforeClose(function (oEvent) {
                                this.fireBeforeClose();
                            }.bind(this));

                            oDialog.attachAfterOpen(function (oEvent) {
                                this.fireAfterOpen();
                            }.bind(this));

                            oDialog.attachAfterClose(function (oEvent) {
                                this.fireAfterClose();
                            }.bind(this));

                            resolve(oDialog);
                        }.bind(this));

                    }.bind(this));
                }

                return this._pDialog;
            },

            /**
             * Dialog Open
             */
            open: async function () {
                this._loadFragment().then(function (oDialog) {
                    oDialog.open();
                }.bind(this));
            },

            /**
             * Dialog Close
             */
            close: function () {
                this._oDialog.close();
            },

            /**
             * 테이블 바인딩
             */
            _bindTable: async function (oEvent) {
                // 테이블
                const oTable = oEvent.getSource();

                // 사용자가 접근 가능한 조직 데이터 호출
                const oModel = oTable.getModel();
                const sOrgLevel = this.getLevel();
                const aOrgValue = await Modules.getBindListData(oModel, `/get_available_org_list(isTree=true,minLevel='${sOrgLevel}')`); // 트리구조로 호출
                oTable.setModel(new JSONModel(aOrgValue), "orgModel");

                // await new Promise((resolve, reject) => {
                //     oTable.bindRows({
                //         path: '/get_available_org_list',
                //         parameters: {
                //             numberOfExpandedLevels: 1,
                //             // arrayNames: ['children'],
                //             // treeAnnotationProperties: {
                //             //     hierarchyLevelFor: 'hierarchy_level',
                //             //     hierarchyNodeFor: 'org_id',
                //             //     hierarchyParentNodeFor: 'org_parent',
                //             //     hierarchyDrillStateFor: 'drill_state'
                //             // },
                //         },
                //         events: {
                //             dataRequested: () => {
                //                 oTable.setBusy(true);
                //             },
                //             dataReceived: (oEvent) => {
                //                 let aResults = oEvent.getParameters()["data"].results;
                //                 oTable.setModel(new JSONModel(aResults), "orgModel");

                //                 oTable.setBusy(false);
                //                 resolve();
                //             }
                //         }
                //     })
                // })
            },

            /**
             * 검색
             */
            _onSearch: function (oEvent) {
                const sQuery = oEvent.getParameter("query");
                let oTable = Fragment.byId(this.getId(), "treeTable");
                let oBinding = oTable.getBinding("rows");

                const aFilters = [];
                if (sQuery.length > 0) {
                    let oFilter = new Filter({
                        path: "org_name",
                        operator: FilterOperator.Contains,
                        value1: sQuery,
                        caseSensitive: false,
                    });
                    aFilters.push(oFilter);
                }
                oBinding.filter(aFilters);
                oTable.expandToLevel(6);
            }
        };

        return Control.extend("bix.common.library.customDialog.OrgSingleSelect", oExtendControl);
    })