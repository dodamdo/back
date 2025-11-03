sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "bix/common/library/control/Modules",
    "sap/ui/core/EventBus",
    "sap/ui/core/Fragment",
    "sap/ui/table/Column",
    "sap/m/Label",
    "sap/m/CheckBox",
    "sap/m/Text",
    "sap/m/Input",
    "sap/m/ComboBox",
    "sap/m/Button",
    "sap/ui/core/ListItem",
    "sap/m/DatePicker",
    "sap/ui/model/Sorter",
    "sap/m/Popover",
    "sap/m/HBox",
], (Controller, JSONModel, MessageToast, Filter, FilterOperator, Modules, EventBus, Fragment, Column, Label, CheckBox, Text, Input, ComboBox, Button, ListItem, DatePicker, Sorter, Popover, HBox) => {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.Input} Input
     * @typedef {sap.ui.model.json.JSONModel} JSONModel
     * @typedef {sap.ui.core.ListItem} ListItem
     * @typedef {sap.ui.model.odata.v4.Context} V4Context
     */
    return Controller.extend("bix.master.projectmap.controller.ProjectMap", {
        _oEventBus: EventBus.getInstance(),
        _pendingCreateData: new Map(),
        _oComboBoxList: {   //콤보박스로 edit할 컬럼 리스트 
            "prj_tp_cd": "",
            "deal_stage_cd": "",
            "dgtr_task_cd": "",
            "biz_tp_account_cd": "",
            "cls_rsn_tp_cd": "",
            "bd_n1_cd": "",
            "bd_n2_cd": "",
        },
        /**
         * 초기 실행 메소드
         */
        onInit: function () {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("ProjectMap");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        /**
         * 프로젝트 목록 페이지 라우팅 시 실행 코드
         */
        onMyRoutePatternMatched: async function (oEvent) {
            this.getView().setBusy(true);
            Modules.setIconTab(oEvent); // hash 값 , 새로고침 시 메뉴, 사이드메뉴 select 모듈함수
            // 초기 모델 설정
            await this._setModel();
            await this.setTableColumn(); //테이블 컬럼 세팅
            await this._setDataJasonModel(); //자주 사용되는 data 모델로 초기 설정
        },

        /** 
         * 초기 모델 설정
         */
        _setModel: async function () {
            // 검색창 , UI 초기화
            this.getView().setModel(new JSONModel({ edit: false }), "uiModel");

            this.getView().setModel(new JSONModel({ if_source: "" }), "searchModel");

            this.onSearch()
            this.getView().setBusy(false)
        },

        //자주 사용 되는 데이터 호출 말고 json으로 저장
        _setDataJasonModel: async function () {
            let oModel = this.getOwnerComponent().getModel()

            Modules.getBindListData(oModel, "/OrgTypeView");
            const aFilters = [new Filter("tag", FilterOperator.EQ, "C")]; //tag 에 따라 값이 중복되는 경우가 존해 하여 필터로 설정
            const oSorter = [new Sorter("biz_tp_account_nm", false)]

            //사용되는 데이터 한번에  promise
            const contexts = [
                Modules.getBindListData(oModel, "/GetCodeItemView(category='if_source')/Set"),
                Modules.getBindListData(oModel, "/GetCodeItemView(category='project_type')/Set"),
                Modules.getBindListData(oModel, "/GetCodeItemView(category='deal_stage_code')/Set"),
                Modules.getBindListData(oModel, "/GetCodeItemView(category='close_reason')/Set"),
                Modules.getBindListData(oModel, "/GetCodeItemView(category='BD1')/Set"),
                Modules.getBindListData(oModel, "/GetCodeItemView(category='BD2')/Set"),
                Modules.getBindListData(oModel, "/dt_task_view", null, [], aFilters),
                Modules.getBindListData(oModel, "/account_view", null, oSorter, aFilters), //account_name 에 따른 정렬
            ]
            const results = await Promise.allSettled(contexts);

            const vals = results.map(r => r.status === "fulfilled" ? (r.value ?? []) : []);

            const [oCodeData, oPrjTpCdData, oDealStageData, oCloseReasonData, oBD1Data, oBD2Data, oDtTaskData, oAccountData] = vals;
            //인터페이스 출처 코드
            this.getView().setModel(new JSONModel(oCodeData), "codeModel");
            //프로젝트 타입 코드
            this.getView().setModel(new JSONModel(oPrjTpCdData), "prjtpcdModel");
            this._oComboBoxList["prj_tp_cd"] = { model: "prjtpcdModel", key: "value", text: "name" };
            //dealstage 코드
            this.getView().setModel(new JSONModel(oDealStageData), "dealstageModel");
            this._oComboBoxList["deal_stage_cd"] = { model: "dealstageModel", key: "value", text: "name" };
            //사회기업종료 코드
            this.getView().setModel(new JSONModel(oCloseReasonData), "closereasonModel");
            this._oComboBoxList["cls_rsn_tp_cd"] = { model: "closereasonModel", key: "value", text: "name" };
            //비즈니스도메인1
            this.getView().setModel(new JSONModel(oBD1Data), "bd1Model");
            this._oComboBoxList["bd_n1_cd"] = { model: "bd1Model", key: "name", text: "value" };
            //비즈니스도메인2
            this.getView().setModel(new JSONModel(oBD2Data), "bd2Model");
            this._oComboBoxList["bd_n2_cd"] = { model: "bd2Model", key: "name", text: "value" };
            //dt과제 코드
            this.getView().setModel(new JSONModel(oDtTaskData), "dttaskModel");
            this._oComboBoxList["dgtr_task_cd"] = { model: "dttaskModel", key: "dgtr_task_cd", text: "dgtr_task_nm" };
            //account 코드
            this.getView().setModel(new JSONModel(oAccountData), "accountModel");
            this._oComboBoxList["biz_tp_account_cd"] = { model: "accountModel", key: "biz_tp_account_cd", text: "biz_tp_account_nm" };
        },

        //처음 테이블  컬럼 세팅
        setTableColumn: async function () {
            let oTable = this.byId("projectMapTable");
            oTable.setNoData("");

            // 테이블 바인딩
            oTable.bindRows({
                path: "/project_master_cust_map_view",
                sorter: [new Sorter("prj_no", false)],
                filters: [],
                parameters: {
                    $count: true,
                },
                events: {
                    dataRequested: function () {
                        oTable.setBusy(true);
                    }.bind(this),
                    dataReceived: async function (oEvent) {
                        let oHeaderContext = oEvent.getSource().getHeaderContext();
                        this.byId("projectTitle").setBindingContext(oHeaderContext);

                        const oModel = this.getOwnerComponent().getModel();
                        const oMetaModel = oModel.getMetaModel();
                        await oMetaModel.requestObject("/wideview_view");
                        const oMetadata = oMetaModel.getData();

                        //메타데이터 가져오기
                        let oMetadataField = oMetadata["ComService.project_master_cust_map_view"];

                        //메타데이터안에서 필요한 값들 추출
                        //각 컬럼에 속성들의 값들을 배열로 저장
                        const aKeys = Object.keys(oMetadataField)
                            .filter((sKey) => oMetadataField[sKey]?.$kind === "Property")
                            .map((sKey) => {
                                const oFieldMeta = oMetadataField[sKey];
                                const oFieldAnnotaions = oMetadata["$Annotations"]["ComService.project_master_cust_map_view/" + sKey] || {};
                                return {
                                    key: sKey,
                                    Alignment: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Alignment"] || "Center",
                                    type: oFieldMeta["$Type"],
                                    label: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Label"] || sKey,
                                    sort: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Sort"],
                                    editable: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Editable"] || false,
                                    visible: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Visible"] || false
                                }
                                //MAX_SAFE_INTEGER 로 sort 값이 undefined인 경우 최대 수로 뒤로 밀어둠
                            }).sort((a, b) => (a.sort ?? Number.MAX_SAFE_INTEGER )- (b.sort ?? Number.MAX_SAFE_INTEGER))

                        //메타 데이터 관련 json 모델 저장
                        this.getView().setModel(new JSONModel(aKeys), "metaDataModel");

                        oTable.destroyColumns();

                        //배열에 따른 테이블에 컬럼 추가 
                        aKeys.forEach((sKey) => {
                            //visible에 따른 처리
                            if (!sKey.visible) {
                                return;
                            }
                            //type 에 따른 컬럼안의 template 다르게 설정 
                            if (sKey.type === "Edm.Boolean") {
                                oTable.addColumn(new Column({
                                    hAlign: "Center",
                                    label: new Label({ text: sKey.label }),
                                    template: new CheckBox({
                                        selected: `{${sKey.key}}`,
                                        editable: false,
                                    }),
                                    width: "10rem"
                                }))
                            } else if (sKey.type === "Edm.Date") {
                                oTable.addColumn(new Column({
                                    label: new Label({
                                        text: sKey.label,
                                        textAlign: "Center",
                                        width: "100%"
                                    }),
                                    template: new Text({
                                        textAlign: sKey.Alignment,
                                        text: {
                                            path: sKey.key,
                                            formatter: function (value) {
                                                if (!value) return "";
                                                const oDateFromat = sap.ui.core.format.DateFormat.getDateInstance({ pattern: "yyyy-MM-dd" });
                                                return oDateFromat.format(new Date(value))
                                            }
                                        },
                                        tooltip: `{${sKey.key}}`,
                                        wrapping: false,
                                        width: "100%"
                                    }),
                                    width: "10rem"
                                }))
                            } else if (sKey.key === "prj_no") {
                                oTable.addColumn(new Column({
                                    label: new Label({
                                        text: sKey.label,
                                        textAlign: "Center",
                                        width: "100%"
                                    }),
                                    template: new Text({
                                        textAlign: sKey.Alignment,
                                        text: `{${sKey.key}}`,
                                        tooltip: `{${sKey.key}}`,
                                        wrapping: false,
                                        width: "100%"
                                    }),
                                    width: "10rem"
                                }))
                                oTable.addColumn(new Column({
                                    label: new Label({
                                        text: "메모",
                                        textAlign: "Center",
                                        width: "100%"
                                    }),
                                    template: new HBox({
                                        items:
                                            [
                                                new Button({
                                                    icon: "sap-icon://notes",
                                                    press: (oEvent) => this.onPressMemo(oEvent, 'edit')
                                                }),
                                                new Text({
                                                    text: `{memo}`,
                                                    visible: false,
                                                    wrapping: false,
                                                })
                                            ],
                                        justifyContent: "Center",
                                        width: "100%"
                                    }),
                                    width: "5rem",
                                    hAlign: "Center"
                                }))
                            } else {
                                oTable.addColumn(new Column({
                                    label: new Label({
                                        text: sKey.label,
                                        textAlign: "Center",
                                        width: "100%"
                                    }),
                                    template: new Text({
                                        textAlign: sKey.Alignment,
                                        text: `{${sKey.key}}`,
                                        tooltip: `{${sKey.key}}`,
                                        wrapping: false,
                                        width: "100%"
                                    }),
                                    width: "10rem"
                                }))
                            }
                        })
                        oTable.setNoData("데이터가 없습니다.");

                        this._iColumnCount = oTable.getVisibleRowCount();
                        // 전역변수의 row 갯수 기준을 넘어가면 rowcountmode를 자동으로 하여 넘치는것을 방지
                        // 전역변수의 row 갯수 기준 이하면 rowcountmode를 수동으로 하고, 각 데이터의 길이로 지정
                        if (oTable.getBinding("rows").getContexts().length > this._iColumnCount) {
                            oTable.setVisibleRowCountMode("Auto")
                        } else if (oTable.getBinding("rows").getContexts().length === 0) {
                            oTable.setVisibleRowCountMode("Fixed")
                            oTable.setVisibleRowCount(1)
                        } else {
                            oTable.setVisibleRowCountMode("Fixed")
                            oTable.setVisibleRowCount(oTable.getBinding("rows").getContexts().length)
                        }
                        oTable.setBusy(false);
                    }.bind(this),
                },
            });
            Modules.resetTableScroll(oTable);
        },
        /**
         * 플라그먼트 테이블 세팅
         * @param {Array} aKeys 
         */
        setFragmentTableColumn: async function (aKeys) {
            let oModel = this.getOwnerComponent().getModel()

            //선택된 행과 같은 path값을 필터로 설정해서 fragment 의 테이블에 바인딩
            let sRegisterTableId = Fragment.createId("registerMap", "registerTable");
            let oTable = this.byId(sRegisterTableId);
            //기존행 제거
            oTable.removeAllColumns();
            oTable.setNoData("");
            aKeys.forEach((sKey) => {
                if (!sKey.visible) {
                    return
                }
                if (sKey.editable) {
                    if (sKey.key === "cstco_cd") {
                        oTable.addColumn(new Column({
                            hAlign: "Center",
                            label: new Label({ text: sKey.label }),
                            template: new Input({
                                value: `{${sKey.key}}`,
                                showValueHelp: true,
                                valueHelpRequest: async (oEvent) => {
                                    this._custField = oEvent.getSource();
                                    let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
                                    if (!this._registerCustDialog) {
                                        this._registerCustDialog = await this.loadFragment({
                                            id: "registerCust",
                                            name: `${sComponentName}.view.fragment.registerCust`,
                                            controller: this,
                                        });
                                    }
                                    this.getView().setModel(new JSONModel({
                                        codeName: "",
                                    }), "searchRegisterCustModel");
                                    this._registerCustDialog.open();
                                    this.onCustSearchDialog(oEvent, 'refresh');
                                },
                                change: async (oEvent) => {
                                    const oSource = oEvent.getSource();
                                    const sValue = oSource.getValue();

                                    const oCtx = oSource.getBindingContext();
                                    const oData = await oCtx.requestObject();
                                    if (!sValue || sValue === "") {
                                    } else {
                                        const oList = oModel.bindList("/Customer_view", null, null, [new Filter("code", FilterOperator.EQ, sValue)]);
                                        const aCtx = await oList.requestContexts(0, 1);

                                        if (aCtx.length > 0) {
                                            const oData = await aCtx[0].requestObject();
                                            oCtx.setProperty("cstco_nm", oData.name)
                                        } else {
                                            const originCdValue = this.oOriginData[`${oData["ver"]}_${oData["year"]}_${oData["month"]}_${oData["prj_no"]}_${oData["seq"]}`]?.[sKey.key]
                                            oSource.setValue(originCdValue);
                                            const originNmValue = this.oOriginData[`${oData["ver"]}_${oData["year"]}_${oData["month"]}_${oData["prj_no"]}_${oData["seq"]}`]?.["cstco_nm"]
                                            oCtx.setProperty("cstco_nm", originNmValue)
                                        }
                                    }
                                }
                            }),
                            width: "10rem"
                        }))
                    } else if (Object.keys(this._oComboBoxList).includes(sKey.key)) {
                        const sModelModel = this._oComboBoxList[sKey.key].model || "model"
                        const sModelKey = this._oComboBoxList[sKey.key].key || "model"
                        const sModelName = this._oComboBoxList[sKey.key].text || "model"
                        // 콤보박스 세팅
                        oTable.addColumn(new Column({
                            hAlign: "Center",
                            label: new Label({ text: sKey.label }),
                            template: new ComboBox({
                                selectedKey: `{${sKey.key}}`,
                                showSecondaryValues: true,
                                items: {
                                    path: `${sModelModel}>/`,
                                    template: new ListItem({
                                        key: `{${sModelModel}>${sModelKey}}`,
                                        text: `{${sModelModel}>${sModelKey}}`,
                                        additionalText: `{${sModelModel}>${sModelName}}`
                                    }),
                                    templateShareable: false
                                },
                                valueState: {
                                    parts: [
                                        { path: `${sModelModel}>/` },
                                        { path: sKey.key }
                                    ],
                                    formatter: function (aItems, sSelectedKey) {
                                        if (!sSelectedKey || sSelectedKey === "") {
                                            return "None"
                                        }
                                        let bExists = aItems.some(oItem =>
                                            String(oItem[sModelKey]).toLowerCase() === String(sSelectedKey).toLowerCase());
                                        return bExists ? "None" : "Error"
                                    }
                                },
                                change: async (oEvent) => {
                                    const oSource = oEvent.getSource();
                                    let sValue = oSource.getValue();
                                    const aItems = oSource.getItems();

                                    const oCtx = oSource.getBindingContext();
                                    const oData = await oCtx.requestObject();
                                    const sOriginValue = this.oOriginData[`${oData["ver"]}_${oData["year"]}_${oData["month"]}_${oData["prj_no"]}_${oData["seq"]}`]?.[sKey.key]
                                    const bExists = aItems.some(oItem => oItem.getText().toLowerCase() === sValue.toLowerCase());
                                    if (!sValue || sValue === "") {
                                    } else if (!bExists) {
                                        sValue = sOriginValue;
                                        oSource.setSelectedKey(sOriginValue);
                                    }
                                    const sName = oSource.getSelectedItem?.()?.getAdditionalText?.() ?? null;

                                    if (oCtx) {
                                        let sProperty = ""
                                        if (sKey.key === "prj_tp_cd") {
                                            sProperty = "prj_tp_nm"
                                        } else if (sKey.key === "dgtr_task_cd") {
                                            sProperty = "dgtr_task_nm"
                                        } else if (sKey.key === "biz_tp_account_cd") {
                                            sProperty = "biz_tp_account_nm"
                                        } else if (sKey.key === "cls_rsn_tp_cd") {
                                            sProperty = "cls_rsn_tp_nm"
                                        }
                                        oCtx.setProperty(sProperty, sName)
                                    }
                                },
                            }),
                            width: "10rem"
                        }))
                    } else if (sKey.type === "Edm.Boolean") {
                        oTable.addColumn(new Column({
                            hAlign: "Center",
                            label: new Label({ text: sKey.label }),
                            template: new CheckBox({
                                selected: `{${sKey.key}}`,
                            }),
                            width: "10rem"
                        }))
                    } else if (sKey.type === "Edm.Date") {
                        oTable.addColumn(new Column({
                            hAlign: "Center",
                            label: new Label({ text: sKey.label }),
                            template: new DatePicker({
                                dateValue: `{${sKey.key}}`,
                                displayFormat: 'yyyy-MM-dd',
                                liveChange: (oEvent) => {
                                    Modules.fieldCheck(oEvent.getSource())
                                }
                            }),
                            width: "10rem"
                        }))
                    } else if (sKey.type === "Edm.Decimal") {
                        oTable.addColumn(new Column({
                            hAlign: "Center",
                            label: new Label({ text: sKey.label }),
                            template: new Input({
                                textAlign: 'End',
                                value: {
                                    path: `${sKey.key}`,
                                    type: 'sap.ui.model.odata.type.Decimal',
                                    constraints: { precision: sKey.precision, scale: sKey.scale }
                                },
                                liveChange: (oEvent) => {
                                    this.onDecimalChange(oEvent);
                                }
                            }),
                            width: "10rem"
                        }))
                    } else {
                        oTable.addColumn(new Column({
                            hAlign: "Center",
                            label: new Label({ text: sKey.label }),
                            template: new Input({
                                value: `{${sKey.key}}`,
                                maxLength: sKey.maxLength,
                            }),
                            width: "10rem"
                        }))
                    }
                } else {
                    if (sKey.type === "Edm.Boolean") {
                        oTable.addColumn(new Column({
                            hAlign: "Center",
                            label: new Label({ text: sKey.label }),
                            template: new CheckBox({
                                selected: `{${sKey.key}}`,
                                editable: sKey.editable
                            }),
                            width: "10rem"
                        }))
                    } else {
                        oTable.addColumn(new Column({
                            hAlign: "Center",
                            label: new Label({ text: sKey.label }),
                            template: new Text({ text: `{${sKey.key}}` }),
                            width: "10rem"
                        }))
                    }
                }
            })
        },

        /**
         * 검색창 검색 이벤트
         * @param {Event} oEvent 
         * @param {String} sFlag search : 검색, refresh : 초기화 
         */
        onSearch: async function (oEvent, sFlag) {
            let oTable = this.byId("projectMapTable");
            let aFilters = [];

            // 초기화 시
            if (sFlag === "refresh") {
                this.getView().setModel(new JSONModel({ if_source: "" }), "searchModel");
                aFilters = [];
                MessageToast.show("검색조건이 초기화되었습니다.")
            } else if (sFlag === "search") {
                let oComponentData = this.getView().getModel("searchModel")
                let oSearchData = oComponentData.getData();

                // 프로젝트 번호로 검색
                if (oSearchData.prj_no) {
                    aFilters.push(
                        new Filter({
                            path: "prj_no",
                            operator: FilterOperator.Contains,
                            variable: "prj_no",
                            value1: oSearchData.prj_no,
                            caseSensitive: false,
                        })
                    );
                }
                //프로젝트 명
                if (oSearchData.prj_nm) {
                    aFilters.push(
                        new Filter({
                            path: "prj_nm",
                            operator: FilterOperator.Contains,
                            variable: "prj_nm",
                            value1: oSearchData.prj_nm,
                            caseSensitive: false,
                        })
                    );
                }
                //인터페이스 명 조회
                if (oSearchData.if_source) {
                    if (oSearchData.if_source === "erp") { //erp 의 경우  erp_wbs, promis 를 같이 검색
                        aFilters.push(
                            new Filter({
                                filters: [
                                    new Filter({
                                        path: "if_source",
                                        operator: FilterOperator.EQ,
                                        variable: "if_source",
                                        value1: "erp_wbs",
                                        caseSensitive: false,
                                    }),
                                    new Filter({
                                        path: "if_source",
                                        operator: FilterOperator.EQ,
                                        variable: "if_source",
                                        value1: "promis",
                                        caseSensitive: false,
                                    })
                                ],
                                and: false
                            })
                        );
                    } else {
                        aFilters.push(
                            new Filter({
                                path: "if_source",
                                operator: FilterOperator.EQ,
                                variable: "if_source",
                                value1: oSearchData.if_source,
                                caseSensitive: false,
                            })
                        );
                    }
                }
            }
            // 테이블 바인딩
            oTable.bindRows({
                path: "/project_master_cust_map_view",
                filters: aFilters,
                sorters: [new Sorter("prj_no", false)],
                parameters: {
                    $count: true,
                },
                events: {
                    dataRequested: function () {
                        oTable.setBusy(true);
                    }.bind(this),
                    dataReceived: async function (oEvent) {
                        let oHeaderContext = oEvent.getSource().getHeaderContext();
                        this.byId("projectTitle").setBindingContext(oHeaderContext);
                        oTable.setNoData("데이터가 없습니다.");
                        // 전역변수의 row 갯수 기준을 넘어가면 rowcountmode를 자동으로 하여 넘치는것을 방지
                        // 전역변수의 row 갯수 기준 이하면 rowcountmode를 수동으로 하고, 각 데이터의 길이로 지정
                        if (oTable.getBinding("rows").getContexts().length > this._iColumnCount) {
                            oTable.setVisibleRowCountMode("Auto")
                        } else if (oTable.getBinding("rows").getContexts().length === 0) {
                            oTable.setVisibleRowCountMode("Fixed")
                            oTable.setVisibleRowCount(1)
                        } else {
                            oTable.setVisibleRowCountMode("Fixed")
                            oTable.setVisibleRowCount(oTable.getBinding("rows").getContexts().length)
                        }

                        oTable.setBusy(false);
                    }.bind(this),
                },
            });
            Modules.resetTableScroll(oTable);
        },
        /**
         * 등록
         *  Dialog Open 
         * @param {Event} oEvent 
         */
        onRegister: async function (oEvent) {
            let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
            if (!this._registerMapDialog) {
                this._registerMapDialog = await this.loadFragment({
                    id: "registerMap",
                    name: `${sComponentName}.view.fragment.registerMap`,
                    controller: this,
                })
            }
            //등록의 검색모델 초기화
            this.getView().setModel(new JSONModel({
                prj_nm: "",
                prj_no: "",
                if_source: ""
            }), "searchRegisterModel");

            this.getView().getModel("uiModel").setProperty("/edit", false);
            this._registerMapDialog.open();
            const aKeys = await this.setRegisterKeys();
            await this.setFragmentTableColumn(aKeys);
            await this.onSearchRegister();
        },
        setRegisterKeys: async function () {
            const oPlModel = this.getOwnerComponent().getModel("pl");
            const oMetaModel = oPlModel.getMetaModel();
            await oMetaModel.requestObject("/wideview_view");
            const oMetadata = oMetaModel.getData();
            let oMetadataField = oMetadata["PL_Service.wideview_view"];

            //메타데이터 추출
            const aKeys = Object.keys(oMetadataField)
                .filter((sKey) => oMetadataField[sKey]?.$kind === "Property")
                .map((sKey) => {
                    const oFieldMeta = oMetadata["PL_Service.wideview_view"][sKey];
                    const oFieldAnnotaions = oMetadata["$Annotations"]["PL_Service.wideview_view/" + sKey];
                    return {
                        key: sKey,
                        type: oFieldMeta["$Type"],
                        precision: oFieldMeta["$Precision"],
                        scale: oFieldMeta["$Scale"],
                        maxLength: oFieldMeta["$MaxLength"],
                        label: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Label"] || sKey,
                        sort: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Sort"],
                        editable: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Editable"] || false,
                        visible: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Visible"]
                    }
                }).sort((a, b) =>  (a.sort ?? Number.MAX_SAFE_INTEGER )- (b.sort ?? Number.MAX_SAFE_INTEGER))
            return aKeys
        },
        /**
         * 수정
         *  Dialog Open 
         * @param {Event} oEvent 
         */
        onEdit: async function (oEvent) {
            const oTable = this.byId("projectMapTable");
            //체크된 행의 path값 저장
            const aSelectedContexts = oTable.getSelectedIndices().map(iIndex => oTable.getContextByIndex(iIndex));

            //선택된 행 없는경우 리턴
            if (aSelectedContexts.length === 0) {
                MessageToast.show("선택된 항목이 없습니다.")
                return;
            }
            //fragment 열기
            let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
            if (!this._registerMapDialog) {
                this._registerMapDialog = await this.loadFragment({
                    id: "registerMap",
                    name: `${sComponentName}.view.fragment.registerMap`,
                    controller: this,
                });
                //this.getView().addDependent(this._registerMapDialog);
            }
            //uiModel에서의 수정모드
            this.getView().getModel("uiModel").setProperty("/edit", true);
            this._registerMapDialog.open();
            const aKeys = await this.setEditKeys();
            await this.setFragmentTableColumn(aKeys);
            await this.onSearchEdit(aSelectedContexts);
        },
        setEditKeys: async function () {
            const oModel = this.getOwnerComponent().getModel();
            const oMetaModel = oModel.getMetaModel();
            await oMetaModel.requestObject("/wideview_view");
            const oMetadata = oMetaModel.getData();
            //메타데이터 추출
            let oMetadataField = oMetadata["ComService.project_master_cust_map_view"];
            const aKeys = Object.keys(oMetadataField)
                .filter((sKey) => oMetadataField[sKey]?.$kind === "Property")
                .map((sKey) => {
                    const oFieldMeta = oMetadataField[sKey];
                    const oFieldAnnotaions = oMetadata["$Annotations"]["ComService.project_master_cust_map_view/" + sKey] || {};
                    return {
                        key: sKey,
                        type: oFieldMeta["$Type"],
                        precision: oFieldMeta["$Precision"],
                        scale: oFieldMeta["$Scale"],
                        maxLength: oFieldMeta["$MaxLength"],
                        label: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Label"] || sKey,
                        sort: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Sort"],
                        editable: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Editable"] || false,
                        visible: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Visible"]
                    }
                }).sort((a, b) =>  (a.sort ?? Number.MAX_SAFE_INTEGER )- (b.sort ?? Number.MAX_SAFE_INTEGER))
            return aKeys;
        },
        //선택된 행 삭제 
        onDelete: async function (oEvent) {
            const oTable = this.byId("projectMapTable");
            const oModel = this.getOwnerComponent().getModel();
            const aSelectedContexts = oTable.getSelectedIndices();

            if (aSelectedContexts.length === 0) {
                MessageToast.show("선택된 항목이 없습니다.")
                return;
            }
            // 삭제 확인
            let isConfirm = await Modules.messageBoxConfirm('warning', '선택한 내용을 삭제하시겠습니까?', '삭제');
            if (!isConfirm) return;

            this.getView().setBusy(true)
            try {
                for (const iIndex of aSelectedContexts) {
                    const oCtx = oTable.getContextByIndex(iIndex);
                    const oData = oCtx.getObject();

                    //선택된 행 key값을 기반으로 path설정
                    const sPath = `/project_master_cust_map(prj_no='${oData.prj_no}',if_source='${oData.if_source}',platform_cstco_cd='${oData.platform_cstco_cd}',platform_biz_opp_no='${oData.platform_biz_opp_no}',platform_quote_issue_no='${oData.platform_quote_issue_no}',platform_quote_target_no='${oData.platform_quote_target_no}')`;

                    const oDeleteCtx = oModel.bindContext(sPath, undefined, {
                        $$updateGroupId: "Delete"
                    });
                    await oDeleteCtx.requestObject();
                    let result = oDeleteCtx.getBoundContext()
                    result.delete();
                    MessageToast.show("삭제가 완료되었습니다.");
                }
                await oModel.submitBatch("Delete");
            } catch (error) {
                console.error(error)
            }
            this._setModel();
        },
        //등록 창에서의 검색 function 
        onSearchRegister: async function (oEvent, sFlag) {
            this.oOriginData = {};
            //fragment 에서의 검색창 모델 초기화 
            if (sFlag === "refresh") {
                this.getView().setModel(new JSONModel({
                    prj_nm: "",
                    prj_no: "",
                    if_source: ""
                }), "searchRegisterModel");
            }
            let sRegisterTableId = Fragment.createId("registerMap", "registerTable");
            let oTable = this.byId(sRegisterTableId);
            //수정이랑 같은 테이블을 사용하기때문에 기존 컬럼 제거 
            let aFilters = [];
            let oRegisterSearchData = this.getView().getModel("searchRegisterModel").getData();

            // 프로젝트 번호로 검색
            if (oRegisterSearchData.prj_no) {
                aFilters.push(
                    new Filter({
                        path: "prj_no",
                        operator: FilterOperator.Contains,
                        variable: "prj_no",
                        value1: oRegisterSearchData.prj_no,
                        caseSensitive: false,
                    })
                );
            }
            //프로젝트 명
            if (oRegisterSearchData.prj_nm) {
                aFilters.push(
                    new Filter({
                        path: "prj_nm",
                        operator: FilterOperator.Contains,
                        variable: "prj_nm",
                        value1: oRegisterSearchData.prj_nm,
                        caseSensitive: false,
                    })
                );
            }
            //인터페이스 출처 
            if (oRegisterSearchData.if_source) {
                if (oRegisterSearchData.if_source === "erp") {  //erp 의 경우  erp_wbs, promis 를 같이 검색
                    aFilters.push(
                        new Filter({
                            filters: [
                                new Filter({
                                    path: "if_source",
                                    operator: FilterOperator.EQ,
                                    variable: "if_source",
                                    value1: "erp_wbs",
                                    caseSensitive: false,
                                }),
                                new Filter({
                                    path: "if_source",
                                    operator: FilterOperator.EQ,
                                    variable: "if_source",
                                    value1: "promis",
                                    caseSensitive: false,
                                })
                            ],
                            and: false
                        })
                    );
                } else {
                    aFilters.push(
                        new Filter({
                            path: "if_source",
                            operator: FilterOperator.EQ,
                            variable: "if_source",
                            value1: oRegisterSearchData.if_source,
                            caseSensitive: false,
                        })
                    );
                }
            }

            // 테이블 바인딩
            oTable.bindRows({
                path: "/project_master_cust_map_pl_view",
                filters: aFilters,
                parameters: {
                    $count: true,
                    $$updateGroupId: "register",
                    $orderby: "year desc,month desc",
                },
                events: {
                    dataRequested: () => {
                        oTable.setBusy(true);
                    },
                    dataReceived: async (oEvent) => {
                        const oPlModel = this.getOwnerComponent().getModel("pl");
                        const oMetaModel = oPlModel.getMetaModel();
                        await oMetaModel.requestObject("/wideview_view");
                        const oMetadata = oMetaModel.getData();
                        let oMetadataField = oMetadata["PL_Service.wideview_view"];

                        //메타데이터 추출
                        const aKeys = Object.keys(oMetadataField)
                            .filter((sKey) => oMetadataField[sKey]?.$kind === "Property")
                            .map((sKey) => {
                                const oFieldMeta = oMetadata["PL_Service.wideview_view"][sKey];
                                const oFieldAnnotaions = oMetadata["$Annotations"]["PL_Service.wideview_view/" + sKey];
                                return {
                                    key: sKey,
                                    type: oFieldMeta["$Type"],
                                    precision: oFieldMeta["$Precision"],
                                    scale: oFieldMeta["$Scale"],
                                    maxLength: oFieldMeta["$MaxLength"],
                                    label: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Label"] || sKey,
                                    sort: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Sort"],
                                    editable: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Editable"] || false,
                                    visible: oFieldAnnotaions["@com.sap.vocabularies.Common.v1.Visible"]
                                }
                            }).sort((a, b) =>  (a.sort ?? Number.MAX_SAFE_INTEGER )- (b.sort ?? Number.MAX_SAFE_INTEGER))
                        //기존 데이터 저장을 위해 현재 테이블의 데이터 가져오기
                        let oRows = oEvent.getSource().getAllCurrentContexts().map(ctx => ctx.getObject());
                        oRows.forEach((oRow) => {
                            const sKey = `${oRow["ver"]}_${oRow["year"]}_${oRow["month"]}_${oRow["prj_no"]}_${oRow["seq"]}`;
                            if (!this.oOriginData[sKey]) {
                                this.oOriginData[sKey] = {};
                                aKeys.forEach((field) => {
                                    if (!this.oOriginData[sKey][field.key]) {
                                        this.oOriginData[sKey][field.key] = oRow[field.key]
                                    }
                                })
                            }
                        })

                        oTable.setNoData("데이터가 없습니다.");
                        oTable.setVisibleRowCountMode("Fixed")
                        if (oTable.getBinding("rows").getContexts().length > 10) {
                            oTable.setVisibleRowCount(10)
                        } else if (oTable.getBinding("rows").getContexts().length === 0) {
                            oTable.setVisibleRowCount(1)
                        } else {
                            oTable.setVisibleRowCount(oTable.getBinding("rows").getContexts().length)
                        }
                        //데이터 수에 맞게끔 rowCount 변경
                        oTable.setBusy(false);
                    },
                },
            });

            if (sFlag === "refresh") {
                MessageToast.show("검색조건이 초기화되었습니다.")
            } else if (sFlag === "search") {
                MessageToast.show("검색이 완료되었습니다.")
            }
            this.getView().setBusy(false);
        },
        //수정창 데이터 세팅 
        onSearchEdit: async function (aSelectedContexts) {
            //선택된 행과 같은 path값을 필터로 설정해서 fragment 의 테이블에 바인딩
            let sRegisterTableId = Fragment.createId("registerMap", "registerTable");
            let oEditTable = this.byId(sRegisterTableId);

            //선택한 데이터 key 값들의 필터 생성
            let aRowFilters = aSelectedContexts.map(ctx => {
                const item = ctx.getObject();
                return new Filter({
                    filters: [
                        new Filter("prj_no", FilterOperator.EQ, item.prj_no),
                        new Filter("if_source", FilterOperator.EQ, item.if_source),
                        new Filter("platform_cstco_cd", FilterOperator.EQ, item.platform_cstco_cd),
                        new Filter("platform_biz_opp_no", FilterOperator.EQ, item.platform_biz_opp_no),
                        new Filter("platform_quote_issue_no", FilterOperator.EQ, item.platform_quote_issue_no),
                        new Filter("platform_quote_target_no", FilterOperator.EQ, item.platform_quote_target_no)
                    ],
                    and: true
                })
            });
            const aFilters = new Filter({
                filters: aRowFilters,
                and: false
            })
            // 테이블 바인딩
            oEditTable.bindRows({
                path: "/project_master_cust_map",
                filters: [aFilters],
                sorters: [new Sorter("prj_no", false)],
                parameters: {
                    $$updateGroupId: "edit",
                },
                events: {
                    dataRequested: () => {
                        oEditTable.setBusy(true);
                    },
                    dataReceived: async (oEvent) => {
                        //기존 데이터 유지
                        let aPlatForm = ["cstco_cd", "cstco_nm", "biz_opp_no", "quote_issue_no", "quote_target_no", "prj_tp_cd", "deal_stage_cd", "dgtr_task_cd", "biz_tp_account_cd", "cls_rsn_tp_cd", "bd_n1_cd", "bd_n2_cd"]

                        //기존 데이터 저장을 위해 현재 테이블의 데이터 가져오기
                        let oRows = oEvent.getSource().getAllCurrentContexts().map(ctx => ctx.getObject());
                        const oOriginData = {}
                        oRows.forEach((oRow) => {
                            const sKey = `${oRow["prj_no"]}_${oRow["if_source"]}_${oRow["platform_cstco_cd"]}_${oRow["platform_biz_opp_no"]}_${oRow["platform_quote_issue_no"]}_${oRow["platform_quote_target_no"]}`;
                            oOriginData[sKey] = {};
                            aPlatForm.forEach((field) => {
                                oOriginData[sKey][field] = oRow[field] || ""
                            })
                        })

                        ///oEditTable.setShowNoData(true);
                        oEditTable.setNoData("데이터가 없습니다.");
                        oEditTable.setBusy(false)

                        //데이터 수에 맞게끔 rowCount 변경
                        oEditTable.setVisibleRowCountMode("Fixed")
                        if (oEditTable.getBinding("rows").getContexts().length > 10) {
                            oEditTable.setVisibleRowCount(10)
                        } else if (oEditTable.getBinding("rows").getContexts().length === 0) {
                            oEditTable.setVisibleRowCount(1)
                        } else {
                            oEditTable.setVisibleRowCount(oEditTable.getBinding("rows").getContexts().length)
                        }
                        //Modules.setVisibleRowCount(oEditTable, oEditTable.getBinding("rows").getContexts().length, this._iColumnCount);
                    },
                },
            });
            Modules.resetTableScroll(oEditTable);
        },

        /**
         * 등록 저장 및 취소 이벤트
         * @param {Event} oEvent 
         * @param {String} sFlag 저장, 취소
         */
        onRegisterButton: async function (oEvent, sFlag) {
            let sRegisterTableId = Fragment.createId("registerMap", "registerTable");
            let oTable = this.byId(sRegisterTableId);

            let aBindingContexts = oTable.getBinding("rows").getContexts(0, Infinity);
            let aChangedData = []
            let bValid = true // 유효성 체크
            aBindingContexts.forEach((oCtx) => {
                if (oCtx.hasPendingChanges()) {
                    let oData = oCtx.getObject();
                    aChangedData.push(oData)
                    //시작날이 종료날보다 뒤에 올경우 체크
                    if (oData.prj_prfm_str_dt > oData.prj_prfm_end_dt) {
                        bValid = false;
                    }
                }
            })
            if (sFlag === "Close") {
                let isConfirm = true;
                if (aChangedData.length > 0) {
                    isConfirm = await Modules.messageBoxConfirm("warning", "작성된 내용은 저장되지 않습니다. 취소하시겠습니까?", "취소 확인");
                }
                if (!isConfirm) return;

                oTable.unbindRows();
                this._registerMapDialog.close();
                Modules.resetTableScroll(oTable);
                // 세로스크롤 초기화
                oTable.setFirstVisibleRow(0)
                return;
            }

            if (aChangedData.length === 0) {
                MessageToast.show("변경된 데이터가 없습니다.");
                return;
            }
            if (!bValid) {
                MessageToast.show("유효하지 않은 데이터가 존재합니다.");
                return;
            }

            if (sFlag === "Edit") {
                let isConfirm = await Modules.messageBoxConfirm("information", "수정하시겠습니까?", "수정");
                if (!isConfirm) return;

                this.getView().setBusy(true)
                const oModel = this.getOwnerComponent().getModel();
                const oMetaModel = oModel.getMetaModel();
                await oMetaModel.requestObject("/project_master_cust_map");
                const oMetadata = oMetaModel.getData();

                let oMetadataField = oMetadata["ComService.project_master_cust_map"];
                const aKeys = Object.keys(oMetadataField).filter((sKey) => oMetadataField[sKey]?.$kind === "Property");
                for (const oData of aChangedData) {
                    let oFiltered = Object.fromEntries(
                        Object.entries(oData).filter(([key]) => aKeys.includes(key))
                    )
                    try {
                        const sPath = `/project_master_cust_map(prj_no='${oData.prj_no}',if_source='${oData.if_source}',platform_cstco_cd='${oData.platform_cstco_cd}',platform_biz_opp_no='${oData.platform_biz_opp_no}',platform_quote_issue_no='${oData.platform_quote_issue_no}',platform_quote_target_no='${oData.platform_quote_target_no}')`;
                        const oCtx = oModel.bindContext(sPath, undefined, {
                            $$updateGroupId: "Update"
                        })

                        const oBoundContext = oCtx.getBoundContext();
                        for (const key in oFiltered) {
                            if (oFiltered.hasOwnProperty(key)) {
                                oBoundContext.setProperty(key, oFiltered[key]);
                            }
                        }
                        await oModel.submitBatch("Update")
                        MessageToast.show("수정에 성공하였습니다.");
                    } catch (err) {
                        MessageToast.show("수정에 실패하였습니다.");
                    }
                }
                oTable.unbindRows();
                this._registerMapDialog.close();
                this._setModel();

            } else if (sFlag === "Save") {
                let aChangedSaveData = []
                aChangedData.forEach((oData) => {

                    const sKey = `${oData.ver}_${oData.year}_${oData.month}_${oData.prj_no}_${oData.seq}`;
                    const oOriginData = this.oOriginData[sKey];

                    //if_source 가 PLATFORM 인경우만 기존값 저장 
                    if (oData.if_source === "PLATFORM") {
                        oData = {
                            ...oData,
                            platform_cstco_cd: this.oOriginData[`${oData["ver"]}_${oData["year"]}_${oData["month"]}_${oData["prj_no"]}_${oData["seq"]}`]?.["cstco_cd"] || "",
                            platform_biz_opp_no: this.oOriginData[`${oData["ver"]}_${oData["year"]}_${oData["month"]}_${oData["prj_no"]}_${oData["seq"]}`]?.["biz_opp_no"] || "",
                            platform_quote_issue_no: this.oOriginData[`${oData["ver"]}_${oData["year"]}_${oData["month"]}_${oData["prj_no"]}_${oData["seq"]}`]?.["quote_issue_no"] || "",
                            platform_quote_target_no: this.oOriginData[`${oData["ver"]}_${oData["year"]}_${oData["month"]}_${oData["prj_no"]}_${oData["seq"]}`]?.["quote_target_no"] || ""
                        }
                    } else { //if_source 가 PLATFORM 이 아닌 경우에는 그냥 "" 값 저장
                        oData = {
                            ...oData,
                            platform_cstco_cd: "",
                            platform_biz_opp_no: "",
                            platform_quote_issue_no: "",
                            platform_quote_target_no: "",
                        }
                    }


                    Object.keys(oData).forEach((field) => {
                        //기존 originData 와 같은 경우 전송하지 않기 위해 제거   if_source와 prj_no는 키값이므로 제외
                        if (oData[field] === oOriginData[field] && field !== "if_source" && field !== "prj_no") {
                            delete oData[field];
                        }
                    })

                    aChangedSaveData.push(oData)
                })


                let isConfirm = await Modules.messageBoxConfirm('information', '등록하시겠습니까?', '등록');
                if (!isConfirm) return;

                const oModel = this.getOwnerComponent().getModel();
                const oMetaModel = oModel.getMetaModel();
                await oMetaModel.requestObject("/project_master_cust_map");
                const oMetadata = oMetaModel.getData();
                const oBinding = oModel.bindList("/project_master_cust_map");

                let oMetadataField = oMetadata["ComService.project_master_cust_map"];
                const aKeys = Object.keys(oMetadataField).filter((sKey) => oMetadataField[sKey]?.$kind === "Property");

                //컬럼명이 다르기 때문에 비교하여 같은 컬럼만 추출하여 create 할 데이터 생성
                for (const oData of aChangedSaveData) {
                    //key 값 비교후 보내야 할 값만 추출
                    let oFiltered = Object.fromEntries(
                        Object.entries(oData).filter(([key]) => aKeys.includes(key))
                    )
                    try {
                        const oCtx = oBinding.create(oFiltered);
                        await oCtx.created();
                        MessageToast.show("저장에 성공하였습니다.");

                    } catch (err) {
                        MessageToast.show("저장에 실패하였습니다.");
                    }
                }
                oTable.unbindRows();
                this._registerMapDialog.close();
                this._setModel();
            }
        },
        onCustSearchDialog: function (oEvent, sFlag) {
            if (sFlag === "refresh") {
                this.getView().setModel(new JSONModel([]), "searchRegisterCustModel");
            }
            let sRegisterTableId = Fragment.createId("registerCust", "registerTable");
            let oTable = this.byId(sRegisterTableId);
            let aFilters = [];

            let oRegisterSearchData = this.getView().getModel("searchRegisterCustModel").getData();
            // 프로젝트 번호로 검색
            if (oRegisterSearchData.codeName) {
                aFilters.push(
                    new Filter({
                        filters: [
                            new Filter({
                                path: "code",
                                operator: FilterOperator.Contains,
                                variable: "code",
                                value1: oRegisterSearchData.codeName,
                                caseSensitive: false,
                            }),
                            new Filter({
                                path: "name",
                                operator: FilterOperator.Contains,
                                variable: "name",
                                value1: oRegisterSearchData.codeName,
                                caseSensitive: false,
                            })
                        ],
                        and: false
                    })
                );
            }
            oTable.bindRows({
                path: "/Customer_view",
                filters: aFilters,
                parameters: {
                    $count: true,
                },
                events: {
                    dataRequested: function () {
                        oTable.setBusy(true);
                    }.bind(this),
                    dataReceived: async function (oEvent) {
                        const iDataLength = oTable.getBinding("rows").getContexts().length;

                        // 데이터 수에 맞게끔 rowCount 변경
                        if (iDataLength > 10) {
                            oTable.setVisibleRowCount(10)
                        } else if (iDataLength === 0) {
                            oTable.setVisibleRowCount(1)
                        } else {
                            oTable.setVisibleRowCount(iDataLength)
                        }

                        oTable.setNoData("데이터가 없습니다.");
                        oTable.setBusy(false);
                    }.bind(this),
                },
            });
            //테이블 스크롤 초기화
            Modules.resetTableScroll(oTable);
            // 세로스크롤 초기화
            oTable.setFirstVisibleRow(0)
        },
        // 고객사 코드 다이얼로그 버튼 
        onCustRegisterButton: function (oEvent, sFlag) {
            if (sFlag === "Save") {
                let sRegisterTableId = Fragment.createId("registerCust", "registerTable");
                let oTable = this.byId(sRegisterTableId);

                let aSelectedRows = oTable.getSelectedIndices();
                let sCode, sName;
                if (aSelectedRows.length > 0) {
                    let oSelectedData = oTable.getBinding("rows").getContexts(0, Infinity)[aSelectedRows[0]].getObject();
                    sCode = oSelectedData.code;
                    sName = oSelectedData.name;
                    this._custField.setValue(sCode);
                    const aCells = this._custField.getParent().getCells()

                    let oNameField = aCells.find((oCell) => {
                        const oBindingInfo = oCell.getBindingInfo?.("value");
                        return oBindingInfo?.parts?.[0]?.path === "cstco_nm"
                    })
                    if (oNameField?.setValue) {
                        oNameField.setValue(sName);
                    }
                    //this._custField.getParent().getCells()[this._custField.getParent().getCells().findIndex(o => o.getId() === this._custField.getId()) + 1].setValue(sName)
                }
                this._registerCustDialog.close();
            } else if (sFlag === "Close") {
                this._registerCustDialog.close();
            }
        },
        /**
         * 엑셀 다운로드
         */
        onExcelDownload: async function () {
            let workbook = new ExcelJS.Workbook();
            let worksheet = workbook.addWorksheet("Sheet1");
            //메타데이터
            const oMetaData = this.getView().getModel("metaDataModel");
            const aKeys = oMetaData.getData().filter(col => col.visible);
            const oSorter = [new Sorter("prj_no", false)]
            console.log(aKeys)

            //메모는 메타데이터 모델에 없어서 임의로 추가 
            aKeys.push({
                label:"메모",
                key:"memo", 
                Alignment: 'Begin', 
                type: 'Edm.String',
            })
            
            // 헤더 추가
            worksheet.columns = aKeys.map(col => ({
                header: col.label,
                key: col.key,
                width: col.key==="memo"? 200: 20, // 메모의 경우에만 너비 200
                style: { alignment: { horizontal: col.Alignment?.toLowerCase() || "center" } }
            }));
            // 데이터 받아서 추가
            let oModel = this.getOwnerComponent().getModel()
            const aData1 = await Modules.getBindListData(oModel, "/project_master_cust_map_view", null, oSorter)
            aData1.forEach(row => worksheet.addRow(aKeys.map(col => row[col.key] ?? "")));
            //헤더는 가운데 정렬
            worksheet.getRow(1).eachCell(cell => cell.alignment = { horizontal: "center" })

            //원본 데이터 시트2 에 저장
            worksheet = workbook.addWorksheet("원본_Data");
            // 헤더 추가
            worksheet.columns = aKeys.map(col => ({
                header: col.label,
                key: col.key,
                width: 20,
                style: { alignment: { horizontal: col.Alignment?.toLowerCase() || "center" } }
            }));

            const aPLData = await Modules.getBindListData(oModel, "/project_master_cust_map_origin_view", null, oSorter)
            aPLData.forEach(row => worksheet.addRow(aKeys.map(col => row[col.key] ?? "")));

            //헤더는 가운데 정렬
            worksheet.getRow(1).eachCell(cell => cell.alignment = { horizontal: "center" })

            worksheet.columns = aKeys.map(col => ({
                header: col.label,
                key: col.key,
                width: 20,
                style: { alignment: { horizontal: col.Alignment?.toLowerCase() || "center" } }
            }));

            //엑셀 다운로드 
            workbook.xlsx.writeBuffer().then((buffer) => {
                let blob = new Blob([buffer], { type: "application/vnd.op enxmlformats-officedocument.spreadsheetml.sheet" });
                let link = document.createElement("a");
                link.href = URL.createObjectURL(blob);
                link.download = `프로젝트_수기관리.xlsx`;
                link.click();
            });
        },

        onDecimalChange: async function (oEvent, scale) {
            let oField = oEvent.getSource();
            let sValue = oField.getValue();
            try {
                oField.getBinding("value").getType().parseValue(sValue, 'string');
                let regex = /^(?:\d{1,16}(\.\d{0,2})?)?$/;

                if (!regex.test(sValue)) {
                    oField.setValue(oField.getLastValue());
                    oField.setValueStateText("숫자 형식이 맞지 않습니다.");
                } else {
                    oField.setLastValue(sValue);
                }
            } catch (oError) {
                oField.setValue(oField.getLastValue());
                oField.setValueStateText("숫자를 입력해주세요.");
            }
        },
        //메모 popover  오픈  
        onPressMemo: async function (oEvent) {
            const oButton = oEvent.getSource();
            const oContext = oButton.getBindingContext();
            const oData = oContext.getObject();
            let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
            if (!this._popover) {
                this._popover = await this.loadFragment({
                    id: "Popover",
                    name: `${sComponentName}.view.fragment.Popover`,
                    controller: this,
                });
            }
            this.getView().setModel(new JSONModel(oData), "popoverModel");
            this._popover.openBy(oButton);
        },
        //popover 하단의 버튼 
        onPopoverButton: async function (oEvent, sFlag) {
            if (sFlag === "edit") {
                let isConfirm = await Modules.messageBoxConfirm("information", "수정하시겠습니까?", "수정");
                if (!isConfirm) return;

                const oModel = this.getOwnerComponent().getModel();
                const oData = this.getView().getModel("popoverModel").getData();

                try {
                    const sPath = `/project_master_cust_map(prj_no='${oData.prj_no}',if_source='${oData.if_source}',platform_cstco_cd='${oData.platform_cstco_cd}',platform_biz_opp_no='${oData.platform_biz_opp_no}',platform_quote_issue_no='${oData.platform_quote_issue_no}',platform_quote_target_no='${oData.platform_quote_target_no}')`;
                    const oCtx = oModel.bindContext(sPath, undefined, {
                        $$updateGroupId: "Update"
                    })
                    const oBoundContext = oCtx.getBoundContext();
                    oBoundContext.setProperty("memo", oData.memo);
                    await oModel.submitBatch("Update")
                    MessageToast.show("수정에 성공하였습니다.");

                    this.onSearch(oEvent, "search");

                } catch (err) {
                    MessageToast.show("수정에 실패하였습니다.");
                    console.log(err)
                }
            }
            this._popover.close();
        }
    });
}); 