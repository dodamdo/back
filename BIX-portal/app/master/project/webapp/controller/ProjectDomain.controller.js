sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "bix/common/library/control/Modules",
    "sap/ui/core/EventBus",
    "sap/ui/core/Messaging",
], (Controller, JSONModel, MessageToast, Filter, FilterOperator, Modules, EventBus, Messaging) => {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.Input} Input
     * @typedef {sap.ui.model.json.JSONModel} JSONModel
     */
    return Controller.extend("bix.master.project.controller.ProjectDomain", {
        _oEventBus: EventBus.getInstance(),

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
        onMyRoutePatternMatched: async function (oEvent) {
            this.getView().setBusy(true);
            Modules.setIconTab(oEvent); // hash 값 , 새로고침 시 메뉴, 사이드메뉴 select 모듈함수

            // 모든 메시지 삭제
            Messaging.removeAllMessages();

            // messageModel 설정
            let oMessageModel = Messaging.getMessageModel();
            this.getView().setModel(oMessageModel, "messageModel");

            // 초기 모델 설정
            await this._setModel();

            // 모델 속성 변경 시 발생하는 이벤트
            this.getOwnerComponent().getModel("cm").attachPropertyChange(function (oEvent) {
                this.getView().getModel("uiModel").setProperty("/hasPendingChanges", true);
            }.bind(this))

            this.getView().setBusy(false);
        },

        /**
         * 초기 모델 설정
         */
        _setModel: async function () {
            // 검색창 , UI 초기화
            this.getView().setModel(new JSONModel({ edit: false, hasPendingChanges: false, count: 0 }), "uiModel");
        },

        /**
       * Footer 버튼 클릭 이벤트
       * @param {Event} oEvent 
       * @param {String} sFlag save: 저장, cancel: 취소 
       */
        onFooterButton: async function (oEvent, sFlag) {
            const oTable = this.byId('projectTable');
            if (sFlag === "edit") { // 수정 버튼 클릭
                this.getView().getModel("uiModel").setProperty("/edit", true);
            } else if (sFlag === "save") { // 저장
                const oModel = this.getView().getModel("cm");
                let bConfirm = await Modules.messageBoxConfirm('information', '저장하시겠습니까?', '도메인 저장');
                if (!bConfirm) return;

                this.getView().setBusy(true);

                const iBeforeError = this.getView().getModel("messageModel").getData().length;
                oModel.submitBatch("projectMaster").then(() => {
                    // submitBatch 실행 이후의 에러 메시지 개수
                    const aMessageData = this.getView().getModel("messageModel").getData();
                    const iAfterError = aMessageData.length;

                    // submitBatch 실행 이전과 실행 이후의 에러 메시지 개수가 같을 때
                    if (iBeforeError === iAfterError) {
                        MessageToast.show("저장이 완료되었습니다.");
                        this.getView().getModel("uiModel").setProperty("/edit", false);
                        this.getView().getModel("uiModel").setProperty("/hasPendingChanges", false);
                        oTable.getBinding('rows').refresh();
                        this.getView().setBusy(false);
                    } else {
                        // 시스템에서 보낸 에러 메시지를 메시지토스트로 띄움
                        const sErrorMessage = aMessageData[aMessageData.length - 1].message;
                        MessageToast.show(sErrorMessage);
                        this.getView().setBusy(false);
                    }
                }
                )
            } else if (sFlag === "cancel") { // 취소
                // 수정 사항이 있을 경우 확인
                const oModel = this.getView().getModel("cm");
                if (oModel.hasPendingChanges("projectMaster")) {
                    let bConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 취소하시겠습니까?', '취소 확인');
                    if (!bConfirm) return;
                }

                // 변경 취소 및 데이터 모델 새로고침
                oModel.resetChanges("projectMaster");

                // uiModel 초기화
                this.getView().getModel("uiModel").setProperty("/edit", false);
                this.getView().getModel("uiModel").setProperty("/hasPendingChanges", false);
            };
        },

        /**
        * 입력 필드 liveChange 이벤트
        * @param {Event} oEvent 
        */
        onLiveChange: async function (oEvent) {
            const oSource = /** @type {Input} */ (oEvent.getSource());
            const sNewValue = oSource.getValue();
            const oTableRowContext = oSource.getBindingContext();

            const oModel = this.getView().getModel("cm");
            //현재 입력한 input 의 필드값을 가져옴 ex) bd_n3_cd
            const sField = oSource.getBindingPath("value");
            const sRowPath = oTableRowContext.getPath();  // 해당 컨텍스트 키값을 포함한 Path

            const oContext = await oModel.bindContext(sRowPath, undefined, {
                $$updateGroupId: "projectMaster"
            })
            oContext.getBoundContext().setProperty(sField, sNewValue)
        },

        /**
         * 검색창 검색 이벤트
         * @param {String} sFlag search : 검색, refresh : 초기화 
         */
        onSearch: async function (oEvent, sFlag) {
            let oTable = this.byId("projectTable");
            let aFilters = [];

            const oModel = this.getOwnerComponent().getModel('searchModel')
            this.getView().getModel("uiModel").setProperty("/edit", false);

            // 초기화 시
            if (sFlag === "refresh") {
                this.getOwnerComponent().setModel(new JSONModel(), "searchModel");

                //this.byId("orgInput").setValueState("None")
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
            }
            // 테이블 바인딩
            oTable.bindRows({
                path: "cm>/project_master_map",
                filters: aFilters,
                parameters: {
                    $count: true,
                    $$updateGroupId: "projectMaster",
                    $orderby: "modifiedAt desc"
                },
                events: {
                    dataRequested: function () {
                        oTable.setBusy(true);
                    }.bind(this),
                    dataReceived: function (oEvent) {
                        // Title 에 count를 위해 바인딩 설정
                        let oHeaderContext = oEvent.getSource().getHeaderContext();
                        this.byId("projectTitle").setBindingContext(oHeaderContext);
                        this._setVisibleRowCount(oTable, oHeaderContext.getObject()["$count"]);

                        if (sFlag === 'search') {
                            MessageToast.show('검색이 완료되었습니다.')
                        }
                        oTable.setNoData("데이터가 없습니다.");

                        oTable.setBusy(false);
                    }.bind(this),
                },
            });
        },

        _setVisibleRowCount: function (oTable, iLength) {
            Modules.setVisibleRowCount(oTable, iLength, this, "_iColumnCount");
        },

        _setTableScrollToTop: function () {
            const oTable = this.byId('projectTable');
            oTable.setFirstVisibleRow(0);
        }
    });
});