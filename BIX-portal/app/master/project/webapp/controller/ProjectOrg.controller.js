sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Filter",
    "bix/common/library/control/Modules",
    "bix/common/library/customDialog/OrgSingleSelect",
], (Controller, JSONModel, MessageToast, FilterOperator, Filter, Modules, OrgSingleSelect) => {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.Input} Input
     */
    return Controller.extend("bix.master.project.controller.ProjectOrg", {

        /**
         * 초기 실행 메소드
         */
        onInit: function () {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteMain");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        onMyRoutePatternMatched: async function (oEvent) {
            this._setModel();
        },

        /**
         *  초기 모델 설정
         */
        _setModel: async function () {
            this.getView().setModel(new JSONModel({ edit: false }), "uiModel");
        },
        /**
         * 검색 호출 함수
         * @param {*} oEvent 
         * @param {String} sFlag  'refresh', 'search'
         */
        onSearch: function (oEvent, sFlag) {
            const oTable = this.byId('OrgTable');
            let aFilters = [];
            const oModel = this.getOwnerComponent().getModel('searchModel')

            this.getView().getModel("uiModel").setProperty("/edit", false);
            //초기화 
            if (sFlag === "refresh") {
                this.getOwnerComponent().setModel(new JSONModel([]), "searchModel");
                MessageToast.show("검색 조건이 초기화되었습니다.")
            } else if (sFlag === "search") {
                let oSearchData = oModel.getData();

                // 프로젝트 번호로 검색
                if (oSearchData.label1) {
                    aFilters.push(
                        new Filter({
                            path: "prj_no",
                            operator: FilterOperator.Contains,
                            variable: "prj_no",
                            value1: oSearchData.label1.trim(),
                            caseSensitive: false,
                        })
                    );
                }
                if (oSearchData.label2) {
                    aFilters.push(
                        new Filter({
                            path: "prj_nm",
                            operator: FilterOperator.Contains,
                            variable: "prj_nm",
                            value1: oSearchData.label2.trim(),
                            caseSensitive: false,
                        })
                    );
                }

                if (oSearchData.label3) {
                    aFilters.push(
                        new Filter({
                            path: "if_source",
                            operator: FilterOperator.Contains,
                            variable: "if_source",
                            value1: oSearchData.label3.trim(),
                            caseSensitive: false,
                        })
                    );
                }
                //매출조직 수주조직 검색
                if (oSearchData.label4) {
                    const aOrgFilters = [
                        new Filter({
                            path: "org_name",
                            operator: FilterOperator.Contains,
                            value1: oSearchData.label4.trim(),
                            caseSensitive: false,
                        }),
                        new Filter({
                            path: "rodr_org_name",
                            operator: FilterOperator.Contains,
                            value1: oSearchData.label4.trim(),
                            caseSensitive: false,
                        })
                    ]
                    aFilters.push(new Filter(aOrgFilters, false)) // AND 조건
                }
            }

            oTable.bindRows({
                path: "/wideview_view",
                model: "pl",

                filters: aFilters,
                parameters: {
                    $$updateGroupId: "projectOrg",
                    $select: "prj_no,prj_nm,year,seq,if_source,org_name,rodr_org_name,org_id,rodr_org_id,rodr_ccorg_cd,sale_ccorg_cd",
                    $count: true,
                },
                events: {
                    dataRequested: function () {
                        oTable.setBusy(true);
                    }.bind(this),
                    dataReceived: function (oEvent) {
                        //count 를 위한 바인딩 
                        let oHeaderContext = oEvent.getSource().getHeaderContext();
                        this.byId("orgTitle").setBindingContext(oHeaderContext, "pl");

                        oTable.setNoData("데이터가 없습니다.");
                        Modules.setVisibleRowCount(oTable, oHeaderContext.getObject()["$count"], this, "_iColumnCount");
                        //처음 바인딩 될때 검색완료 문구 제외
                        if (sFlag === "search") {
                            this._setTableScrollToTop();
                            MessageToast.show("검색이 완료되었습니다.")
                        }
                        oTable.setBusy(false);
                    }.bind(this),
                }
            })
        },

        /**
         * view input liveChange 수주조직명 매출조직명 유효성 검사 
         * @param {*} oEvent 
         */
        onCheckValid: function (oEvent) {
            const oInput = oEvent.getSource();
            const sValue = oEvent.getParameter("value");
            const sOrgName = oEvent.getParameter('selectedRow')?.getBindingContext('orgModel').getObject().org_name;
            //input으로 입력받은 경우 
            if (sValue || sOrgName) {
                const oOrgData = this.getView().getModel("orgModel").getData();

                //orgModel 비교하여 유효성 체크 
                const bExists = oOrgData.some(oItem => oItem.org_name === sValue || sOrgName);

                if (bExists) {
                    oInput.setValueState("None")
                    oInput.setValueStateText("")
                } else if (!bExists) {
                    oInput.setValueState("Error")
                    oInput.setValueStateText("유효하지 않은 조직명입니다.")
                }
            } else {//suggestion 선택 시 유효성 true
                oInput.setValueState("None")
            }

            //값이 비어있는 경우 
            if (!sValue && !sOrgName || !sOrgName) {
                oInput.setValueState("Error")
                oInput.setValueStateText("조직을 선택 및 입력해주세요.")
            }

        },
        /**
         * 테이블 수정 및 저장, 취소
         * @param {*} oEvent 
         * @param {*} sFlag  'save', 'edit' , 'cancel'
         * @returns 
         */
        onFooterButton: async function (oEvent, sFlag) {
            if (sFlag === "edit") { // 수정 버튼 클릭
                this.getView().getModel("uiModel").setProperty("/edit", true);
            } else if (sFlag === "save") { // 저장
                const oModel = this.getView().getModel("cm");
                const oOrgData = this.getView().getModel("orgModel").getData();
                //기본적인 유효성 검사 
                const oTable = this.byId("OrgTable");

                let aBindingContexts = oTable.getBinding("rows").getContexts();
                let aChangedData = []
                let bValid = true

                //수정된 데이터 추출
                aBindingContexts.forEach((oCtx) => {
                    if (oCtx.hasPendingChanges()) {
                        let oData = oCtx.getObject();
                        aChangedData.push(oData)

                        //수정된 데이터 유효성 검사 및 빈값 체크 
                        const bOrgExists = oOrgData.some(oItem => oItem.org_name === oData.org_name);
                        const bRodrOrgExists = oOrgData.some(oItem => oItem.org_name === oData.rodr_org_name);
                        if (!bOrgExists || !bRodrOrgExists || oData.org_name === "" || oData.rodr_org_name === "") {
                            bValid = false;
                        }
                    }
                })

                if (!bValid) {
                    MessageToast.show("잘못된 값이 입력되었습니다.");
                    return;
                }

                if (aChangedData.length === 0) {
                    MessageToast.show("변경한 데이터가 없습니다.");
                    return;
                }

                let bConfirm = await Modules.messageBoxConfirm('information', '저장하시겠습니까?', '프로젝트 조직 저장');
                if (!bConfirm) return;

                this.getView().setBusy(true);

                //project_ccorg_map 로 보낼 데이터 create
                let oBinding = await oModel.bindList("/project_ccorg_map", undefined, undefined, undefined, {
                    $$updateGroupId: "createProjectOrg"
                })
                for (const oData of aChangedData) {
                    //데이터 
                    const oPayload = {
                        prj_no: oData.prj_no,
                        seq: oData.seq,
                        year: oData.year,
                        if_source: oData.if_source,
                        rodr_ccorg_cd: oData.rodr_ccorg_cd,
                        sale_ccorg_cd: oData.sale_ccorg_cd
                    }
                    oBinding.create(oPayload)
                }

                oModel.submitBatch("createProjectOrg").then(() => {
                    let bChange = oModel.hasPendingChanges('createProjectOrg')
                    if (!bChange) {
                        MessageToast.show("저장이 완료되었습니다.");
                        this.getView().getModel("uiModel").setProperty("/edit", false);
                        this.getView().setBusy(false);
                    } else {
                        this.getView().setBusy(false);
                        MessageToast.show("저장에 실패하였습니다.");
                    }
                })
            } else if (sFlag === "cancel") { // 취소
                // 수정 사항이 있을 경우 확인
                const oModelChange = this.getView().getModel('pl').hasPendingChanges("projectOrg")
                if (oModelChange) {
                    let bConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 취소하시겠습니까?', '취소 확인');
                    if (!bConfirm) return;
                }
                // uiModel 초기화
                this.getView().getModel("uiModel").setProperty("/edit", false);
                this.getOwnerComponent().getModel("pl").resetChanges("projectOrg");
            };
        },

        /**
         * 매출조직명 Dialog Open
         * @param {Event} oEvent 
         */
        onOrgSingleSelectDialogOpen: async function (oEvent) {
            //해당 칸에 바인딩되어있는 데이터를 fragment에 전달하기 위한 source
            let oSource = /** @type {Input} */  oEvent.getSource();
            // fragment setting
            this._oOrgSingleSelectDialog = new OrgSingleSelect({
                fragmentController: this,
                bindingSource: oSource,
            });

            // fragment open
            this._oOrgSingleSelectDialog.open();
        },

        _setTableScrollToTop: function () {
            const oTable = this.byId('OrgTable');
            oTable.setFirstVisibleRow(0);
        }
    });
});