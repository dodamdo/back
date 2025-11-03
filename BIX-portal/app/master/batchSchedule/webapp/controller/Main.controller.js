sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "bix/common/library/control/Modules",
    "sap/ui/core/Fragment",
    "sap/ui/core/format/DateFormat",
], (Controller, JSONModel, MessageToast, Modules, Fragment, DateFormat) => {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.ui.table.Table} Table
     * @typedef {sap.ui.model.odata.v4.ODataListBinding} ODataListBinding
     */
    return Controller.extend("bix.master.batchSchedule.controller.Main", {
        /**
         * 초기 메소드
         */
        onInit: function () {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteMain");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        /**
         *  배치 스케줄 페이지로 라우팅했을 때
         */
        onMyRoutePatternMatched: function () {
            // 초기 모델 설정
            this._setModel();
        },

        /**
         * 초기 모델 설정
         */
        _setModel: async function () {
            this.getView().setModel(new JSONModel({
                scheduleDeleteButton: false,
                scheduleCreateButton: false,
                editSchedule: undefined,
            }), "uiModel");

            return;

            // v4로 function 실행하는 방법
            let oModel = this.getOwnerComponent().getModel("v4");
            let oContext = oModel.bindContext("/get_job_list(...)");
            oContext.invoke().then(() => {
                // function 결과 받아오는 방법
                let oData = oContext.getBoundContext().getObject("value");
            })
        },

        /**
         * Job Data를 받고 난 뒤 실행되는 이벤트
         * @param {Event} oEvent 
         */
        onJobDataReceived: function (oEvent) {
            let sEventId = oEvent.getId();
            let oTable = this.byId("jobTable");

            if (sEventId === "dataRequested") { // 데이터 요청 시   
                oTable.setBusy(true);
            } else if (sEventId === "dataReceived") {   // 데이터 반환 시
                // JobTableTitle에 Context 설정
                let oHeaderContext = /** @type {ODataListBinding} */ (oEvent.getSource()).getHeaderContext();
                this.byId("jobTableTitle").setBindingContext(oHeaderContext, 'if');

                this._setVisibleRowCount(oTable, oHeaderContext.getObject()["$count"], this._iColumnCount)
                oTable.setBusy(false);
            }
        },

        /**
         * 스케줄 테이블 버튼 클릭 이벤트
         * @param {Event} oEvent 
         * @param {String} sFlag add : 추가 / edit : 수정 / delete : 삭제
         */
        onScheduleTableButton: async function (oEvent, sFlag) {
            let oScheduleTable = this.byId("scheduleTable");

            if (sFlag === "add") {    //code item 행추가
                // 테이블이 바인딩되어있지 않을 때 메시지 박스
                let oJobTable = this.byId("jobTable");
                const oBinding = oJobTable.getBinding("rows");
                if (!oBinding) {
                    Modules.messageBox('warning', 'Job을 먼저 선택해주세요.', 'Job 선택');
                    return;
                }

                // 생성일 때 editSchedule 속성 false
                this.getView().getModel("uiModel").setProperty("/editSchedule", false);

                // Fragment가 저장되어 있지 않을 때만 호출
                if (!this._scheduleDialog) {
                    await this._loadScheduleFragment();
                }

                // 새로운 데이터 설정
                let oNewData = {
                    jobId: String(this._sSelectedJob),
                    data: null,
                    description: null,
                    active: false,
                    startTime: null,
                    endTime: null,
                    type: "one-time",
                    cron: null,
                    time: null,
                    repeatInterval: null,
                    repeatAt: null,
                    nextRunAt: null,
                }

                // Fragment 데이터 설정
                this._scheduleDialog.setModel(new JSONModel(oNewData), "scheduleModel");
                this._scheduleDialog.open();
            } else if (sFlag === "edit") {
                let oItem = oEvent.getParameters()["item"];
                let oBindingContext = oItem.getBindingContext('if');
                let oBindingObject = oBindingContext.getObject();

                // 수정일 때 editSchedule 속성 true
                this.getView().getModel("uiModel").setProperty("/editSchedule", true);

                // Fragment가 저장되어 있지 않을 때만 호출
                if (!this._scheduleDialog) {
                    await this._loadScheduleFragment();
                }

                // 날짜 데이터를 UI5Date 형식으로 변경
                oBindingObject.startTime = (oBindingObject.startTime) ? new Date(oBindingObject.startTime) : null;
                oBindingObject.endTime = (oBindingObject.endTime) ? new Date(oBindingObject.endTime) : null;

                // Fragment 데이터 설정
                this._scheduleDialog.setModel(new JSONModel(oBindingObject), "scheduleModel");
                this._scheduleDialog.open();
            } else if (sFlag === "delete") { //code item 행삭제
                // 삭제 확인
                let isConfirm = await Modules.messageBoxConfirm('warning', '선택한 Schedule을 삭제하시겠습니까?', 'Schedule 삭제');
                if (!isConfirm) return;

                this.getView().setBusy(true);

                // jsonModel로 해서 create가 되지 않음
                const oModel = oScheduleTable.getModel('if');
                const aActions = [];
                // 선택한 행 delete 요청 생성 (reverse를 통해 거꾸로 순회)
                const aSelectedIndices = oScheduleTable.getSelectedIndices();
                aSelectedIndices.reverse().forEach(function (index) {
                    let oContext = oScheduleTable.getContextByIndex(index);
                    let oBindingObject = oContext.getObject();

                    let oAction = oModel.bindContext("/delete_job_schedule(...)");
                    oAction.setParameter("jobId", oBindingObject["jobId"]);
                    oAction.setParameter("scheduleId", oBindingObject["scheduleId"]);

                    aActions.push(oAction);
                }.bind(this));

                await Promise.all(aActions.map(oAction => oAction.invoke())).then(() => {
                    // 실패한 액션 배열
                    let aFailedActions = aActions.filter(oAction => oAction.getBoundContext().getObject("status") !== 200);
                    if (aFailedActions.length === 0) {  // 삭제 성공    
                        // 메인 테이블 2개 Refresh
                        let oModel = this.getOwnerComponent().getModel('if');
                        oModel.refresh();

                        // ScheduleTable Selection 해제
                        let oScheduleTable = this.byId("scheduleTable");
                        oScheduleTable.clearSelection();

                        MessageToast.show("삭제되었습니다.");
                    } else {
                        Modules.messageBox('warning', '삭제에 실패했습니다.');
                    }
                }).catch(function (oError) {
                    MessageToast.show("삭제에 실패했습니다.");
                    console.error(oError);
                });

                this.getView().setBusy(false);
            }
        },

        /**
         * schedule fragment 호출
         */
        _loadScheduleFragment: async function () {
            await new Promise((resolve) => {
                let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();

                // Fragment 호출
                this.loadFragment({
                    id: "scheduleDialog",
                    name: `${sComponentName}.view.fragment.schedule`,
                    controller: this,
                }).then((oDialog) => {
                    this._scheduleDialog = oDialog;

                    // Fragment Open시마다 실행되는 함수
                    oDialog.attachBeforeOpen((oEvent) => {
                        let oDialog = oEvent.getSource();

                        // 수정, 생성 구분
                        let isEdit = this.getView().getModel("uiModel").getProperty("/editSchedule");
                        oDialog.setModel(new JSONModel({
                            edit: isEdit, // true: 수정, false: 생성
                            isError: false,     // 오류 발생 시
                            hasPendingChanges: false, // 변경된 정보가 있을 때
                        }), "uiModel");

                        // Fragment의 데이터 변경 시 실행되는 이벤트
                        oDialog.getModel("scheduleModel").attachPropertyChange((oEvent) => {
                            // Schedule 데이터
                            let oModel = oEvent.getSource();
                            let oData = oModel.getData();

                            // 유효성 검사
                            let isError = false;
                            if (oData["type"] === "one-time") {
                                if (!oData["time"]) isError = true;
                            } else if (oData["type"] === "recurring") {
                                if (!oData["cron"]) isError = true;
                            }

                            // 이름
                            if (!oData["description"]) isError = true;

                            // ValueState가 Error인 요소가 있을 때
                            let oErrorObject = oDialog.getControlsByFieldGroupId("schedule").find((object) => {
                                if (object.getFieldGroupIds().length > 0 && object.getValueState() === "Error") {
                                    return object;
                                }
                            })
                            if (oErrorObject) isError = true;

                            // 데이터가 유효하지 않을 때 isError true로 설정
                            this._scheduleDialog.getModel("uiModel").setProperty("/isError", isError);

                            // 변경된 정보가 있을 때 hasPendingChanges true로 설정
                            this._scheduleDialog.getModel("uiModel").setProperty("/hasPendingChanges", true);
                        })

                        // ValueState 초기화
                        oDialog.getControlsByFieldGroupId("schedule").forEach((object) => {
                            if (object.getFieldGroupIds().length > 0) {
                                object.setValueState("None");
                            }
                        })
                    });

                    // 저장 버튼 클릭 로직
                    let oSaveButton = this.byId(Fragment.createId("scheduleDialog", "saveButton"));
                    oSaveButton.attachPress(async (oEvent) => {
                        let isConfirm = await Modules.messageBoxConfirm('information', 'Schedule을 저장하시겠습니까?', 'Schedule 저장');
                        if (!isConfirm) return;

                        // 생성, 수정에 따른 로직
                        const isEdit = this._scheduleDialog.getModel("uiModel").getProperty("/edit");
                        const oJobData = this._scheduleDialog.getModel("scheduleModel").getData();
                        let oModel = this.getOwnerComponent().getModel('if');

                        // Action 실행
                        if (isEdit) {   // 수정
                            var oAction = oModel.bindContext("/update_job_schedule(...)");
                        } else {    // 생성
                            var oAction = oModel.bindContext("/create_job_schedule(...)");
                        }

                        // 시작일 및 종료일 형식 변경
                        const dStartTime = (oJobData?.startTime) ? oJobData.startTime.toISOString() : null;
                        const dEndTime = (oJobData?.endTime) ? oJobData.endTime.toISOString() : null;

                        // 액션 데이터 설정
                        oAction.setParameter("schedule", {
                            jobId: oJobData?.jobId,
                            scheduleId: oJobData?.scheduleId,
                            data: oJobData?.data,
                            description: oJobData?.description,
                            active: oJobData?.active,
                            startTime: dStartTime,
                            endTime: dEndTime,
                            cron: oJobData?.cron,
                            time: oJobData?.time,
                            type: oJobData?.type,
                            repeatInterval: oJobData?.repeatInterval,
                            repeatAt: oJobData?.repeatAt,
                            nextRunAt: oJobData?.nextRunAt,
                        });

                        this.getView().setBusy(true);

                        // 액션 실행
                        oAction.invoke().then(() => {
                            let oResult = oAction.getBoundContext().getObject();
                            if ((oResult["status"] === 200 && isEdit) || (oResult["status"] === 201 && !isEdit)) {  // 생성 및 수정 성공    
                                // 메인 테이블 2개 Refresh
                                let oModel = this.getOwnerComponent().getModel('if');
                                oModel.resetChanges();
                                oModel.refresh();

                                MessageToast.show("저장되었습니다.");

                                // ScheduleTable Selection 해제
                                let oScheduleTable = this.byId("scheduleTable");
                                oScheduleTable.clearSelection();

                                // Fragment 닫기
                                let oCancelButton = this.byId(Fragment.createId("scheduleDialog", "cancelButton"));
                                oCancelButton.firePress();
                            } else {
                                Modules.messageBox('warning', oResult.message);
                            }
                        }).catch(function (oError) {
                            MessageToast.show("저장에 실패했습니다.");
                            console.error(oError);
                        })

                        this.getView().setBusy(false);
                    });

                    // 취소 버튼 클릭 로직
                    let oCloseButton = this.byId(Fragment.createId("scheduleDialog", "closeButton"));
                    oCloseButton.attachPress((oEvent) => {
                        this._scheduleDialog.close();
                    });

                    let oCancelButton = this.byId(Fragment.createId("scheduleDialog", "cancelButton"));
                    oCancelButton.attachPress((oEvent) => {
                        this._scheduleDialog.close();
                    });

                    resolve();
                });
            })
        },

        /**
         * 스케쥴 Fragment liveChange 이벤트
         * @param {Event} oEvent 
         * @param {String} sFlag data
         */
        onScheduleChange: function (oEvent, sFlag) {
            let oSource = /** @type {any} */ (oEvent.getSource());
            let sValue = oEvent.getParameters()["value"];

            if (sFlag === "description" || sFlag === "cron" || sFlag === "time") {
                // 값이 없을 때 오류
                if (sValue.length > 0) {
                    oSource.setValueState("None");
                } else {
                    oSource.setValueState("Error");
                }
            } else if (sFlag === "data") { // Data(JSON)
                if (sValue.length > 0) {
                    try {
                        // JSON 형태가 아닐 때 오류 반환
                        let isObject = JSON.parse(sValue);
                        if (typeof isObject === "object") {
                            oSource.setValueState("None");
                        } else {
                            oSource.setValueState("Error");
                        }
                    } catch {
                        oSource.setValueState("Error");
                    }
                } else {
                    oSource.setValueState("None");
                }
            } else if (sFlag === "startTime" || sFlag === "endTime") {  // DateTimePicker
                // 값이 유효하지 않을 때
                let oDateInstance = DateFormat.getDateTimeInstance({ pattern: 'yyyy-MM-dd hh:mm:ss' });

                // 값이 있을 때 입력값 유효성 검사
                if (!!sValue) {
                    let isValid = oDateInstance.parse(sValue);
                    if (!!isValid) {
                        oSource.setValueState("None");
                    } else {
                        oSource.setValueState("Error");
                        oSource.setValueStateText("올바른 형식을 입력해주십시오.");
                    }
                } else {    // 값이 없으면 None
                    oSource.setValueState("None");
                }

                // 시작일이 종료일보다 늦을 때 오류
                let oScheduleData = oSource.getBinding("dateValue").getModel("scheduleModel").getData();
                if (oSource.getValueState() === "None" && (oScheduleData["startTime"] && oScheduleData["endTime"])) {
                    if (oScheduleData["startTime"] >= oScheduleData["endTime"]) {
                        oSource.setValueState("Error");
                        oSource.setValueStateText("시작일은 종료일보다 이전이어야 합니다.");
                    } else {
                        oSource.setValueState("None");
                    }
                }

                // 날짜 변경 시 hasPendingChanges를 수동으로 true로 설정
                this._scheduleDialog.getModel("uiModel").setProperty("/hasPendingChanges", true);
            } else if (sFlag === "type") {  // type Select
                let sKey = oSource.getSelectedKey();
                let oBindingModel = oSource.getBinding("selectedKey").getModel("scheduleModel");

                // 선택하지 않은 필드 null 값으로 설정
                if (sKey === "recurring") {
                    oBindingModel.setProperty("/time", null);
                } else if (sKey === "one-time") {
                    oBindingModel.setProperty("/cron", null);
                }
            }
        },

        /**
         * 코드 아이템 테이블 행 선택 이벤트
         * @param {Event} oEvent 
         */
        onScheduleTableSelect: function (oEvent) {
            let oTable = /** @type {Table} */ (oEvent.getSource());

            // 선택한 행이 있을 때 true로 설정
            let isSelected = oTable.getSelectedIndices().length > 0;
            this.getView().getModel("uiModel").setProperty("/scheduleDeleteButton", isSelected);
        },

        /**
         * 코드 그룹 테이블 상세 버튼 클릭 이벤트
         * @param {Event} oEvent 
         */
        onNavItem: async function (oEvent) {
            // 이벤트 파라미터 정보
            let oEventParameter = oEvent.getParameters();

            // 선택한 코드 그룹 정보
            const oSelectedItem = oEventParameter["item"];
            const oJobContext = oSelectedItem.getBindingContext('if');
            const oSelectedJob = oJobContext.getObject();
            const sJobId = oSelectedJob["jobId"];

            // job 테이블에 데이터 바인딩
            let oScheduleTable = this.byId("scheduleTable");
            oScheduleTable.bindRows({
                path: `if>/get_job_schedule(jobId='${sJobId}')`,
                events: {
                    dataRequested: (oEvent) => {
                        oScheduleTable.setBusy(true);
                    },
                    dataReceived: (oEvent) => {
                        // 스케쥴 테이블 타이틀 설정
                        const oHeaderContext = /** @type {ODataListBinding} */ (oEvent.getSource()).getHeaderContext();
                        this.byId("scheduleTableTitle").setBindingContext(oHeaderContext, 'if');
                        this.byId("scheduleTableTitle2").setBindingContext(oJobContext, 'if');
                        this._setVisibleRowCount(oScheduleTable, oHeaderContext.getObject()["$count"], this, "_iColumnCount2")

                        // 스케쥴 테이블의 생성 버튼 활성화
                        this.getView().getModel("uiModel").setProperty("/scheduleCreateButton", true);

                        // 선택한 jobId 저장
                        this._sSelectedJob = sJobId;

                        oScheduleTable.setBusy(false);
                    }
                }
            });
        },
        _setVisibleRowCount: function (oTable, iLength, iColumnCount) {
            Modules.setVisibleRowCount(oTable, iLength, this, "_iColumnCount");
        },
    });
});