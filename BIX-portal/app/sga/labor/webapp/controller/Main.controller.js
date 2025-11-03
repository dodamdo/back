sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "bix/common/library/customDialog/OrgSingleSelect",
    "bix/common/library/control/Modules",
    "sap/ui/table/Column",
    "sap/m/Label",
    "sap/m/Text",
    "sap/ui/core/library",
], (Controller, JSONModel, MessageBox, MessageToast, OrgSingleSelect, Module, Column, Label, Text, coreLib) => {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.ui.model.json.JSONModel} JSONModel
     * @typedef {sap.m.DatePicker} DatePicker
     * @typedef {sap.m.Input} Input
     * @typedef {sap.m.Button} Button
     */
    return Controller.extend("bix.sga.labor.controller.Main", {
        /**
         * 
         */
        _oOrgSingleSelectDialog: undefined,

        /**
         * 초기 실행 메소드
         */
        onInit: function () {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteMain");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        /**
         * 프로젝트 목록 페이지 라우팅 시 실행 코드
         */
        onMyRoutePatternMatched: async function () {
            // 검색창 초기화
            this.getView().getControlsByFieldGroupId("Search").forEach(function (object) {
                if (object.getFieldGroupIds().length > 0) {
                    object.setValue?.(null);        //searchField data 비우기
                    object.setValueState("None");   //searchField 에러스타일 reset
                }
            }.bind(this));

            //component에서 yearMonth 값을 가져옴
            const oInitYearMonth = this.getOwnerComponent().getModel("initYearMonth").getData();

            // 권한에 따른 조직목록
            let aOrgData = this.getOwnerComponent().getModel("orgModel").getData();

            // 검색모델 설정
            this.getOwnerComponent().setModel(new JSONModel({
                yearMonth: oInitYearMonth.yearMonth, // 검색 칸의 월일 지정(현재 연도, 현재 월의 전 달)
                category: "BrForecast",
                orgNm: aOrgData[0].org_name, // 최상위 name
                orgId: aOrgData[0].org_id    // 최상위 id                                         
            }), "searchModel");

            // 년월의 최소, 최댓값 설정
            const dNow = new Date();
            this.byId("searchMonthYear").setMinDate(new Date(dNow.getFullYear() - 1, 0, 1));
            this.byId("searchMonthYear").setMaxDate(new Date(dNow.getFullYear(), dNow.getMonth() - 1, 1));

            this.onSearch(null, "Search", true);
        },

        onSearch: async function (oEvent, sFlag, bInit) {
            const oContainer = this.byId("tableContainer");

            // 현재 보여지고있는[visible=true] view 가져오기
            const oView = oContainer.getContent().find((oView) => oView.getVisible())

            if (sFlag === "Search") {
                // 유효성 검사
                let isValid = this.getView().getControlsByFieldGroupId("Required").filter((object) => {
                    // 검색에 해당하는 칸이 있을 경우
                    if (object.getFieldGroupIds().includes("Search")) {
                        // 검색에 해당하는 칸에 데이터가 없을 경우
                        if (!object.getDateValue?.() && !object.getValue?.().length) {
                            // 검색 칸에 에러 셋팅
                            object.setValueState("Error");
                            // 메시지 박스 호출용 isValid 값 돌려주기
                            return true;
                            // 검색에 해당하는 칸에 데이터가 둘 다 있을 경우                                         
                        } else {
                            // 검색에서 매출 조직명에 적절한 데이터일 경우
                            if (object.getValueState() === "Error") {
                                // 메시지 박스 호출용 isValid 값 돌려주기                                                                
                                return true;
                            }
                        }
                    }
                });

                // 검색칸에 데이터가 부족하던가 부적절할 경우 메시지 박스 호출
                if (isValid.length > 0) {
                    MessageBox['warning']("필수 필드값을 확인해주세요.", {
                        title: "경고",
                    })
                    return;
                };

                if (!bInit) {
                    MessageToast.show("검색이 완료되었습니다.");
                }

            } else if (sFlag === "Refresh") {
                // 초기화 버튼 실행
                MessageToast.show("검색조건이 초기화되었습니다.");

                const oInitYearMonth = this.getOwnerComponent().getModel("initYearMonth").getData();

                // 조직 목록
                const aOrgData = this.getOwnerComponent().getModel("orgModel").getData();
                this.getOwnerComponent().setModel(new JSONModel({
                    yearMonth: oInitYearMonth.yearMonth, // 검색 칸의 월일 지정(현재 연도, 현재 월의 전 달)
                    category: this.getOwnerComponent().getModel("searchModel").getProperty("/category"),
                    orgNm: aOrgData[0].org_name,    // 최상위 조직명
                    orgId: aOrgData[0].org_id,  // 최상위 조직ID
                }), "searchModel");

                this.getView().getControlsByFieldGroupId("Search").forEach(
                    function (object) {
                        if (object.getFieldGroupIds().length > 0) {
                            object.setValueState("None");   //searchField 에러스타일 reset
                        };
                    }.bind(this)
                )
            };

            if (oView) {
                const oController = oView.getController();
                oController.onSearch();
            }
        },


        /**
         * 매출조직명 Dialog Open
         * @param {Event} oEvent 
         */
        onOrgSingleSelectDialogOpen: async function (oEvent) {
            //해당 칸에 바인딩되어있는 데이터를 fragment에 전달하기 위한 source
            let oSource = oEvent.getSource();
            // fragment setting
            this._oOrgSingleSelectDialog = new OrgSingleSelect({
                fragmentController: this,
                bindingSource: oSource,
            });

            // fragment open
            this._oOrgSingleSelectDialog.open();
        },

        /**
         * 검색 조건 변경 이벤트
         * @param {Event} oEvent 
         * @param {String} sFlag month(년월), org(매출조직명)
         */
        onChangeSearch: function (oEvent, sFlag) {
            let isValid, oSource;

            if (sFlag === "month") {
                oSource = /** @type {DatePicker} */ (oEvent.getSource());

                // DatePicker 유효성 검사
                let isValidValue1 = oSource.isValidValue();
                let isValidValue2 = oSource.getDateValue();
                isValid = !!isValidValue1 && !!isValidValue2;
            } else if (sFlag === "org") {
                oSource = /** @type {Input} */ (oEvent.getSource());

                // Input 유효성 검사
                let sValue = oEvent.getParameters()["value"];
                let aItems = oSource.getSuggestionItems();
                isValid = !!aItems.find(oItem => oItem.getText() === sValue);
            }

            // 유효성 검사 결과에 따른 ValueState 처리
            if (!isValid) {
                oSource.setValueState(coreLib.ValueState.Error);
            } else {
                oSource.setValueState(coreLib.ValueState.None);
            }
        },

        // 위의 카테고리 토글버튼에 따른 검색
        onTogglePress: async function (oEvent) {
            const aToolbar = this.byId('toggleContainer').getContent();
            const sPressedId = this.getView().getLocalId(oEvent.getSource().getId());

            // 선택된버튼을 제외하고는 pressed false로 변경
            aToolbar.forEach((oControl) => {
                oControl.setPressed(false)
            })
            oEvent.getSource().setPressed(true);
            
            const oModel = this.getOwnerComponent().getModel('searchModel')
            oModel.setProperty('/category', sPressedId)

            const oContainer = this.byId("tableContainer");

            // 현재 보여지고있는[visible=true] view 가져오기
            const oView = oContainer.getContent().find((oView) => oView.getVisible())

            if (oView) {
                const oController = oView.getController();
                oController.onSearch();
            }
        },
    });
});