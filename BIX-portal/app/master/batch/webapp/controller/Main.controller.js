sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/m/MessageToast",
    "sap/ui/core/format/DateFormat",
    "sap/ui/core/Item",
    "sap/ui/core/dnd/DragDropInfo",
    "sap/ui/core/Fragment",
    "sap/ui/core/library",
], (Controller, Filter, FilterOperator, Sorter, JSONModel, Modules, MessageToast, DateFormat, Item, DragDropInfo, Fragment, coreLib) => {
    "use strict";
    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.DatePicker} DatePicker
     * @typedef {sap.m.Button} Button
     * @typedef {sap.m.Input} Input
     */
    return Controller.extend("bix.master.batch.controller.Main", {
        /**
         * 로그 상세 Popover
         */
        _oLogDialog: undefined,

        /**
         * 초기 메소드
         */
        onInit: function () {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteMain");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        /**
         * 배치 관리 페이지로 라우팅했을 때
         */
        onMyRoutePatternMatched: async function () {
            // 라우팅 시 모든 노드 접은 상태에서 DOM 로드
            this.byId('batchTable').collapseAll();

            // 초기 모델 설정
            await this._setModel();

            // DatePicker fireChange 이벤트 강제 실행 (테이블 바인딩)
            this.onRefresh();
        },

        /**
         * 초기 모델 설정
         */
        _setModel: async function () {
            /**
             * UI 제어 모델
             */
            this.getView().setModel(new JSONModel({
                tableVisibleButton: false,  // 메인 테이블 순서(sort_order)변경 제어
                tableEnabledButton: false,  // 메인 테이블 추가 enable 제어 
                tableDeletedButton: false,  // 메인 테이블 삭제 enable 제어 
                tableCreateButton: true,    // 메인 테이블 생성 버튼 제어
                popupEdit: false,           // 팝업 수정 시 제어
                popupRead: false,           // 팝업 조회 시 제어
                popupCreate: false,         // 팝업 생성 시 제어
                hasPendingChanges: false,   // 팝업 생성, 수정 시 저장 버튼 제어
                popupJobName: false,        // 1레벨, 2레벨 배치스케줄명(job_name) enable제어 , 생성, 수정 시 분기 처리 값 (true 시 update, false 시 create)
                popupExecute: false,        // 주간 즉시실행 팝오버 실행 enable 제어 버튼
                dateState: "None",          // 1레벨 팝업  datePicker,  valueState 제어
                dateText: '',               // 1레벨 팝업  datePicker,  valueStateText 제어
                timeState: "None",          // 1레벨 팝업  timePicker,  valueState 제어
                timeText: ''                // 1레벨 팝업  timePicker,  valueStateText 제어
            }), "uiModel");

            /**
             * 실행 조건 모델
             */
            const aMonthly = [];
            for (let i = 1; i <= 31; i++) { // ex ) 1일,2일,,,31일, 말일
                aMonthly.push({ key: String(i), text: i + "일" });
            }
            aMonthly.push({ key: 'last', text: '말일' }); // 실행조건 '월간' 선택 시 '일수' 모델 설정

            this.getView().setModel(new JSONModel({
                //팝업 실행 조건 Select 모델
                aOptions: [
                    { key: 'now', text: '즉시', type: 'one-time' },
                    { key: 'monthly', text: '월간', type: 'recurring' },
                    { key: 'weekly', text: '주간', type: 'recurring' },
                    { key: 'time', text: '특정 시간', type: 'one-time' },
                    { key: 'cron', text: 'Cron', type: 'recurring' },
                ],
                // 특정 일 선택 시 모델 설정
                aMonthlyModel: aMonthly,
                a2LvType: [
                    { key: 'interface', text: '인터페이스 수행' },
                    { key: 'code', text: '코드 실행' }
                ],
                typeChanged: false, // 실행조건의 type(recurring (주간,월간, cron)<-> one-time(즉시, 특정날짜요일))이 변경되면 true

            }), 'executeSelectModel');

            /**
             * DatePicker 모델 설정 (searchModel)
             */
            // 태그 Y, C, P, N만 반환
            const oTagFilter = new Filter({
                filters: [
                    // ex) 2025/9월 현재 기준 , 2024(Y), 6(O), 7(C), 8(P), 9(N) , 8월 마감 확정 시 ~7(O), 8(C), 9(N) 
                    new Filter("tag", FilterOperator.EQ, "Y"), // 작년  
                    new Filter("tag", FilterOperator.EQ, "C"), // 현재
                    new Filter("tag", FilterOperator.EQ, "P"), // 진행중
                    new Filter("tag", FilterOperator.EQ, "N"), // NEW
                ],
                and: false
            });

            // 연, 월 내림차순
            const aSorter = [
                new Sorter("year", true),
                new Sorter("month", true)
            ];

            // 제일 이른, 늦은 날짜 반환
            const oModel = this.getOwnerComponent().getModel("cm");
            const aData = await Modules.getBindListData(oModel, "/Version", undefined, aSorter, oTagFilter);

            this.getView().setModel(new JSONModel(aData), "verModel");
            const oMaxVer = aData[0];
            const oMinVer = aData.find(oData => oData.tag === "Y"); // Y 버전 (작년)

            const dMaxDate = new Date(`${oMaxVer.year}-${Number(oMaxVer.month)}`);
            const dMinDate = oMinVer ? new Date(`${oMinVer.year}-12`) : new Date(`${new Date().getFullYear() - 1}-12`);    // 12월로 고정

            // 제일 늦은 날짜가 Max, 이른 날짜가 Min
            const oDatePicker = this.byId("datePicker");
            oDatePicker.setMaxDate(dMaxDate);
            oDatePicker.setMinDate(dMinDate);

            // DatePicker 및 마감 버튼 활성화 여부 초기값 설정
            this.getView().setModel(new JSONModel({
                yearMonth: dMaxDate,    // 마감년월
                enableExecute: false,   // 마감 배치 실행
                enableConfirm: false,   // 마감 확정
                enableCancel: false,    // 마감 취소
            }), "searchModel");

            // 코드 관리 요일 목록
            const sDayOfWeekUrl = `/GetCodeItemView(category='day_of_week')/Set`;
            const oSorter = new Sorter("sort_order");   // sort_order 오름차순
            const aDayOfWeekData = await Modules.getBindListData(oModel, sDayOfWeekUrl, undefined, oSorter);

            this.getView().setModel(new JSONModel(aDayOfWeekData), "dayOfWeekModel");
        },

        /**
         * 테이블 새로고침 (현재월 -1 월로 고정)
         */
        onRefresh: function () {
            // DatePicker의 change 이벤트 이용
            const oDatePicker = this.byId("datePicker");
            const oDate = new Date();
            oDate.setDate(1); // 31일이 없는 달이 있으므로 안전하게 1일로 고정 후 -1 월
            oDate.setMonth(oDate.getMonth() - 1); // 현재월 -1 월로 설정
            oDatePicker.setDateValue(oDate);
            oDatePicker.fireChange({ value: oDate });
        },

        /**
         *  메인 테이블 row 선택 버튼 로직
         */
        onSelectTable: function (oEvent) {
            const oTable = this.byId("batchTable");
            const oUiModel = this.getView().getModel("uiModel");
            const isSelected = oTable.getSelectedIndices().length > 0;
            let bEnableButton = false; // 테이블 버튼의 enable 제어
            let bCreateButton = true;  // 테이블 생성버튼의 enable 제어
            let bDeleteButton = false; // 

            if (isSelected) {
                bEnableButton = true;
                bDeleteButton = true;
                // 1레벨이면 생성 가능 2레벨 이면 생성 막기
                const oRowData = oTable.getBinding('rows').getContexts()[oTable.getSelectedIndex()]?.getObject();
                if (!oRowData || oRowData.batch_detail === undefined) {
                    bCreateButton = false;
                    // bDeleteButton = false;
                }
            }
            oUiModel.setProperty("/tableCreateButton", bCreateButton);
            oUiModel.setProperty("/tableEnabledButton", bEnableButton);
            oUiModel.setProperty("/tableDeletedButton", bDeleteButton);
        },

        /**
         * 서버로 보낼 데이터 정제
         * @returns Array [oData (HANADB 저장할 데이터), oExecuteData(function 호출할 데이터)] 
         */
        _modifiedModel: function () {
            let dateTime;
            const oModel = this._p1LvDialog.getModel("batch1LvModel");
            const sDialogSelect = Fragment.createId("batchDialog", "dialogSelect");
            const sMontlySelect = Fragment.createId("batchDialog", "monthlySelect");
            const sWeeklySelect = Fragment.createId("batchDialog", "weeklySelect");
            const oSelect = this.byId(sDialogSelect);        // 실행 조건 Select
            const oMontlySelect = this.byId(sMontlySelect);  // 실행 조건 월간 선택 시 Select
            const oWeeklySelect = this.byId(sWeeklySelect);  // 실행 조건 주간 선택 시 Select

            const selectedPatternKey = oSelect.getSelectedKey(); //실행 조건 selectedKey (monthly, weekly, now, cron, time)

            const weekOfDay = oModel.getProperty('/date'); // 특정 시간 선택 시 DatePicker
            const time = oModel.getProperty("/time");      // 주간, 월간, 특정 시간 선택 시 timePicker
            const day = selectedPatternKey === 'monthly' ? oMontlySelect.getSelectedKey() : ''; // 월간 선택 시 일수 key값 (ex) 1,2,3....)

            const dayOfWeekKey = oWeeklySelect.getSelectedItem().getKey();  // action 으로 보낼 요일에 대한 key값(ex) fri, mon..) 
            const dayOfWeekText = oWeeklySelect.getSelectedItem().getText();  // 주간 선택 시 HANA DB 로 보낼 Text 값 ex) 월요일, 화요일,,,
            const dayOfMonthText = oMontlySelect.getSelectedItem().getText(); // 월간 선택 시 HABA DB 로 보낼 Text 값 ex) 1일, 2일,,말일
            // type 값 가져오기
            const oSelectOptionData = this.getView().getModel('executeSelectModel').getProperty('/aOptions');
            const oSelectedPatternData = oSelectOptionData.find(oItem => oItem.key === selectedPatternKey);

            // 실행조건
            // 월간, 주간 : recurring, 비주기 : one-time
            const bEdit = this.getView().getModel('uiModel').getProperty('/popupEdit');
            if (bEdit) {
                // Update 시 초기값 설정을 위한 분기 처리
                oModel.setProperty('/pattern', oModel.getData()['pattern']);
            }
            const oDateInstance = DateFormat.getDateInstance({ pattern: "HH:mm:ss" });
            const timestamp = oDateInstance.format(new Date(time));
            const every = selectedPatternKey === 'weekly' ? '매주' : '매월';
            // Create
            // 즉시 선택 시
            if (selectedPatternKey === 'now') {
                const sText = oSelect.getSelectedItem().getText();
                oModel.setProperty('/pattern', sText);
            } // 월간 선택 시
            else if (selectedPatternKey === 'monthly') {
                // 시:분:초 로 반환
                const sPattern = `${every} ${dayOfMonthText} ${timestamp}`; // '매월 1일 18:30:00'
                oModel.setProperty('/pattern', sPattern);
            } // 주간 선택 시
            else if (selectedPatternKey === 'weekly') {
                const sPattern = `${every} ${dayOfWeekText} ${timestamp}`; // '매주 금요일 18:30:00'
                oModel.setProperty('/pattern', sPattern);
            } // 특정 시간 선택 시
            else if (selectedPatternKey === 'time') {
                // 연-월-일로 반환
                const oDateInstance = DateFormat.getDateInstance({ pattern: "yyyy-MM-dd" });
                const oTimeInstance = DateFormat.getDateInstance({ pattern: "HH:mm:ss" });
                const sDay = oDateInstance.format(new Date(weekOfDay));
                const sTime = oTimeInstance.format(new Date(time));
                const sDateTime = sDay + ' ' + sTime;
                dateTime = new Date(sDateTime)
                oModel.setProperty('/pattern', sDateTime); // '2025-12-25 18:30:00'
            } // Cron 선택 시
            else if (selectedPatternKey === 'cron') {
                const sCron = oModel.getProperty('/cron');
                oModel.setProperty('/pattern', sCron);
            }

            // HANA DB 로 보낼 데이터 
            const oData = oModel.getData();
            // 백엔드 action 핸들러로 보낼 데이터 정제
            const oExecuteData = {
                job_id: oData.job_id,
                job_name: oData.job_name,
                description: oData.description,
                use_yn: oData.use_yn,
                pattern: selectedPatternKey,    // 실행 조건 key 값
                day: day,                       // ex) 1,2,3...
                dayOfWeek: dayOfWeekKey,        // ex) fri, sat, mon ...
                dateTimePicker: dateTime,       // ex) 특정시간 선택 시 date 객체
                time: time,                     // ex) 특정시간, 월간, 주간 선택 시 timePicker 객체
                type: oSelectedPatternData.type, // 실행 조건 별 type(recurring , one-time)
                cron: oData.cron || null
            }
            return [oData, oExecuteData]
        },

        /**
         *  1레벨 팝업 저장버튼 로직 분기 함수
         * @param {String} sFlag 'Level1', 'Level2'
         */
        handleSaveButton: function (oEvent, sFlag) {
            // 배치 스케줄명(job_name) editable === false 면 생성 true 면 수정
            const bEdit = this.getView().getModel('uiModel').getProperty('/popupJobName');
            bEdit ? this.onUpdate(oEvent, sFlag) : this.onSave(oEvent, sFlag);
        },

        /**
         * HANA DB 배치 데이터 저장
         * @param {String} sFlag 'Level1', 'Level2'
         * @returns 
         */
        onSave: async function (oEvent, sFlag) {
            let oData, oExecuteData;

            const oV4Model = this.getOwnerComponent().getModel('cm');
            const isConfirm = await Modules.messageBoxConfirm('information', `저장하시겠습니까? ${sFlag === 'Level1' ? '\n약 10초 정도 소요됩니다.' : ''}`, 'Batch 저장');
            if (!isConfirm) return;

            // 1레벨 저장 시
            if (sFlag === 'Level1') {
                [oData, oExecuteData] = this._modifiedModel();
                const oBinding = oV4Model.bindList("/Interface_schedule", undefined, undefined, undefined, {
                    $$updateGroupId: "Create"
                });

                const oBindingData = await Modules.getBindListData(oV4Model, "/Interface_schedule");
                oBinding.create({
                    job_name: oData.job_name,
                    job_info: oData.job_info,
                    description: oData.description,
                    period: oData.period,
                    due_date: parseInt(oData.due_date) || 0,
                    before_step_job_name: oData.before_step_job_name,
                    pattern: oData?.pattern,
                    use_yn: oData.use_yn || false,
                    sort_order: oBindingData.length + 1
                });
            }
            // 2레벨 저장 시
            if (sFlag === 'Level2') {

                this._p2LvDialog.setBusy(true);

                const oBinding = oV4Model.bindList("/interface_master", undefined, undefined, undefined, {
                    $$updateGroupId: "Create"
                });
                const sDialogSelect = Fragment.createId("batch2LvDialog", "typeSelect");
                const oData = this._p2LvDialog.getModel('batch2LvModel').getData();
                const sSelectedKey = this.byId(sDialogSelect).getSelectedKey();

                if (sSelectedKey === 'interface') {
                    //  RCV 저장 
                    oBinding.create({
                        job_name: oData.job_name,
                        batch_title: oData.batch_title,
                        batch_desc: oData.batch_desc,
                        if_step: oData.if_step,
                        source: oData.source,
                        table_name: oData.table_name,
                        procedure_name: oData.procedure_name,
                        description: oData.description,
                        sort_order: oData.sort_order,
                        use_yn: oData.use_yn,
                        is_yn: oData.is_yn
                    });
                    // TRSF 저장
                    oBinding.create({
                        job_name: oData.job_name,   // RCV 의 job_name
                        batch_title: oData.batch_title, // RCV 의 batch_title
                        batch_desc: oData.batch_desc, // RCV의 batch_desc
                        if_step: 'TRSF',
                        source: oData.table_name,      // RCV의 테이블 네임
                        table_name: oData.trsf_table_name,
                        procedure_name: oData.trsf_procedure_name,
                        description: oData.trsf_description,
                        sort_order: oData.sort_order + 1,
                    });
                } else if (sSelectedKey === 'code') {
                    oBinding.create({
                        job_name: oData.job_name,
                        batch_title: oData.batch_title,
                        batch_desc: oData.batch_desc,
                        source: oData.source,
                        api: oData.api,
                        api_parameter: oData.api_parameter,
                        description: oData.description,
                        if_step: 'CODE',
                        table_name: 'NONE',
                        sort_order: oData.sort_order,
                        use_yn: oData.use_yn,
                    });
                }
            }

            oV4Model.submitBatch('Create').then(async () => {
                const bChanges = oV4Model.hasPendingChanges("Create");
                if (!bChanges) {
                    // 핸들러 함수 실행
                    if (sFlag === 'Level1') { // 1레벨 생성 시 
                        await this._onCreateJob(oExecuteData);
                    } else { // 2레벨 생성 시
                        this._p2LvDialog.setBusy(false);
                        this._p2LvDialog.close();
                        this.onRefresh();   // 테이블 새로고침
                        MessageToast.show(`생성이 완료되었습니다.`);
                    }
                } else {
                    MessageToast.show("데이터 저장에 실패했습니다.");
                    this._p2LvDialog.setBusy(false);
                    oV4Model.resetChanges("Create");
                }
            })
        },

        /**
         * HANA DB 배치 데이터 수정
         * @param {String} sFlag 'Level1', 'Level2'
         * @returns 
         */
        onUpdate: async function (oEvent, sFlag) {
            const oV4Model = this.getOwnerComponent().getModel('cm');
            let oData, oExecuteData, bTypeFlag, sPath, changedFields, sTRSFPath;
            // 1레벨 수정 시
            if (sFlag === 'Level1') {
                // 이전 데이터 가져옴
                const oOldData = this._p1LvDialog.getModel('batch1LvOldModel').getData();
                const oTable = this.byId('batchTable')
                const iSelectedIdx = oTable.getSelectedIndex();
                const oSelectedData = oTable.getBinding('rows').getContexts()[iSelectedIdx].getObject();

                sPath = `/Interface_schedule(job_name='${oSelectedData['job_name']}')`;

                [oData, oExecuteData] = this._modifiedModel();
                //변경된 필드가 있는지 확인
                changedFields = Object.keys(oData).filter(key => {
                    if (key === 'batch_detail' || key === 'log_detail') return false
                    if (key === 'use_yn') { return oOldData[key] !== oData[key] } // use_yn Boolean 값이므로 따로 비교
                    if (oOldData[key] || oOldData[key] === "") { return oOldData[key] !== oData[key] }
                }
                )
                //  type이 변경되었으면 true (one-time <-> recurring)
                bTypeFlag = this.getView().getModel('executeSelectModel').getProperty('/typeChanged');
            }

            // 2레벨 수정 시
            if (sFlag === 'Level2') {
                const oOldData = this._p2LvDialog.getModel('batch2LvOldModel').getData();
                oData = this._p2LvDialog.getModel('batch2LvModel').getData();

                if (oData.if_step === 'CODE') {
                    sPath = `/interface_master(if_step='CODE',source='${oOldData.source}',table_name='NONE')`
                } else {
                    sPath = `/interface_master(if_step='${oOldData.if_step}',source='${oOldData.source}',table_name='${oOldData.table_name}')`
                    sTRSFPath = `/interface_master(if_step='TRSF',source='${oOldData.table_name}',table_name='${oOldData.trsf_table_name}')`
                }
                // Boolean값 중 null인 값을 false 값으로 변환하여 값 비교
                const nullConvertFalse = v => (v === null ? false : v);
                //변경된 필드가 있는지 확인
                changedFields = Object.keys(oData).filter(key => {
                    const alwaysCheckFields = ["use_yn", "is_yn", "job_name"];
                    const oldVal = nullConvertFalse(oOldData[key]);
                    const newVal = nullConvertFalse(oData[key]);
                    if (alwaysCheckFields.includes(key)) { return oldVal !== newVal }
                    if (oData[key] || oData[key] === "") { return oOldData[key] !== oData[key] }
                }
                )
            }

            // 변경된 데이터 없으면 return 
            if (changedFields.length === 0) {
                MessageToast.show('변경할 내용이 없습니다.')
                if (sFlag === 'Level2') { this._p2LvDialog.setBusy(false) }
                return
            }

            const isConfirm = await Modules.messageBoxConfirm('information', `수정하시겠습니까? ${sFlag === 'Level1' ? '\n약 10초 정도 소요됩니다.' : ''}`, 'Batch 수정');
            if (!isConfirm) return;

            if (oData.if_step === 'CODE') {
                const oCODEBinding = await oV4Model.bindContext(sPath, undefined, { $$updateGroupId: "Update" });
                changedFields.forEach((key) => {
                    oCODEBinding.getBoundContext().setProperty(key, oData[key]);
                })

            } else {
                // TRSF 변경 필드
                const aTRSFFields = ['table_name', 'batch_title', 'batch_desc', 'trsf_table_name', 'trsf_procedure_name', 'trsf_description', 'job_name'];
                // 변경한 필드 중 TRSF 필드와 맞는 값 추출
                const bMappingFields = aTRSFFields.some(sField => { return changedFields.includes(sField) })

                // TRSF 데이터 수정 되었을 시 HANA DB 수정
                if (bMappingFields) {
                    const oTRSFBinding = await oV4Model.bindContext(sTRSFPath, undefined, { $$updateGroupId: "Update" });
                    //바뀐 필드중 RCV와 1:1 대응 되는 필드 TRSF 분기 처리
                    changedFields.forEach((key) => {
                        if (key === 'trsf_table_name') {
                            oTRSFBinding.getBoundContext().setProperty('table_name', oData.trsf_table_name);
                            return;
                        }
                        if (key === 'trsf_procedure_name') {
                            oTRSFBinding.getBoundContext().setProperty('procedure_name', oData.trsf_procedure_name);
                            return;
                        }
                        if (key === 'trsf_description') {
                            oTRSFBinding.getBoundContext().setProperty('description', oData.trsf_description);
                            return;
                        }
                        oTRSFBinding.getBoundContext().setProperty(key, oData[key]);
                    })
                }
                // RCV 변경된 요소들 업데이트
                const oRCVBinding = await oV4Model.bindContext(sPath, undefined, { $$updateGroupId: "Update" });
                changedFields.forEach((key) => {
                    const aTRSFFields = ['trsf_table_name', 'trsf_description', 'trsf_procedure_name'];
                    if (aTRSFFields.includes(key)) return  // RCV로 보낼 업데이트 필드 중 TRSF 필드가 있을 경우 예외처리
                    oRCVBinding.getBoundContext().setProperty(key, oData[key]);
                })
            }

            oV4Model.submitBatch('Update').then(async () => {
                const bChanges = oV4Model.hasPendingChanges("Update");
                if (!bChanges) {
                    if (sFlag === 'Level1') {
                        // 핸들러 함수 실행
                        this._scheduleUpdateHandler(oExecuteData, bTypeFlag);
                    } else {
                        this._p2LvDialog.close();
                        this._p2LvDialog.setBusy(false)
                        MessageToast.show(`수정이 완료되었습니다.`);
                        this.onRefresh();   // 테이블 새로고침
                    }

                } else {
                    if (sFlag === 'Level2') { this._p2LvDialog.setBusy(false) }
                    MessageToast.show("데이터 저장에 실패했습니다.");
                    this.onRefresh();   // 테이블 새로고침
                }
            })
        },
        /**
         * 2레벨 생성 시 key값(table_name, source) 중복 확인을 위한 함수
        * @param {Object} element 현재 일어난 input 요소
         */
        onCheckDuplicatedKey: async function (element) {
            const sValue = element.getModel('batch2LvModel').getData();
            const oModel = this.getOwnerComponent().getModel('cm');
            const sType = this.getView().getModel('executeSelectModel').getProperty('/key');
            let sField, aFilters = [], aData;
            // 타입이 '코드 실행' 일 시
            if (sType === 'code') {
                if (sValue.source) {
                    sField = '호출 코드 경로'
                    aFilters.push(
                        new Filter("if_step", "EQ", 'CODE'),
                        new Filter("source", "EQ", sValue.source.toUpperCase()),
                        new Filter("table_name", "EQ", 'NONE')
                    )
                    // DB 조회
                    aData = await Modules.getBindListData(oModel, '/interface_master', undefined, undefined, aFilters);
                }
                // 타입이 '인터페이스 수행' 일 시
            } else {
                if (sValue.source && sValue.table_name) { // key값 (source, table_name)이 모두 들어오면 검사 시작
                    // 현재 입력한 input의 바인딩된 path값을 통해 field 추출
                    sField = element.getBindingInfo('value').parts[0].path === '/source' ? '데이터 출처' : '테이블명'
                    aFilters.push(
                        new Filter("if_step", "EQ", sValue.if_step.toUpperCase()),
                        new Filter("source", "EQ", sValue.source.toUpperCase()),
                        new Filter("table_name", "EQ", sValue.table_name.toUpperCase())
                    )
                    // DB 조회
                    aData = await Modules.getBindListData(oModel, '/interface_master', undefined, undefined, aFilters);
                }
            }
            if (aData?.length > 0) {
                element.setValueState(coreLib.ValueState.Error);
                element.setValueStateText(`중복된 ${sField} 값은 입력할 수 없습니다.`);
            } else {
                element.setValueState(coreLib.ValueState.None);
                element.setValueStateText('')
                this._setValueStateClear();
            }
            this._checkAllValidFields('Level2');
        },

        /**
         * HANA DB 배치 데이터 삭제
         */
        onDelete: async function () {
            // 순서변경 버튼이 활성화 되어있는지 확인
            const bSortButton = this.getView().getModel('uiModel').getProperty('/tableVisibleButton');
            if (bSortButton) return MessageToast.show('순서 변경을 취소한 뒤 \n 삭제 버튼을 눌러주세요.');

            const isConfirm = await Modules.messageBoxConfirm('warning', '선택한 Batch를 삭제하시겠습니까?', 'Batch 삭제');
            if (!isConfirm) return;
            let sPath, RCVPath, TRSFPath, CODEPath, deleteContexts = [];
            const oV4Model = this.getOwnerComponent().getModel('cm');
            const oTable = this.byId('batchTable')
            const iSelectedIdx = oTable.getSelectedIndex()
            const oSelectedData = oTable.getBinding('rows').getContexts()[iSelectedIdx].getObject();
            const bLevel1 = oSelectedData.batch_detail !== undefined;

            // 1레벨 삭제 시 하위 2레벨 까지 같이 삭제
            if (bLevel1) {
                // 1레벨 하위 자식이 있으면 삭제 요청
                if (oSelectedData.batch_detail.length > 0) {
                    oSelectedData.batch_detail.forEach(async (oItem) => {
                        if (oItem.if_step === 'CODE') {
                            CODEPath = `/interface_master(if_step='CODE',source='${oItem.source}',table_name='NONE')`
                            deleteContexts.push(CODEPath)
                        } else if (oItem.if_step === 'RCV') {
                            RCVPath = `/interface_master(if_step='${oItem.if_step}',source='${oItem.source}',table_name='${oItem.table_name}')`
                            TRSFPath = `/interface_master(if_step='TRSF',source='${oItem.table_name}',table_name='${oItem.trsf_table_name}')`
                            deleteContexts.push(RCVPath, TRSFPath)
                        }
                        requestUpdateV4Model(deleteContexts);
                        await oV4Model.submitBatch("Update");
                    })
                }
                sPath = `/Interface_schedule(job_name='${oSelectedData.job_name}')`
                requestDeleteV4Model(sPath)
            } else {
                // 2레벨 삭제 시 (if_step 에 따라 분기처리 )
                if (oSelectedData.if_step === 'CODE') {
                    CODEPath = `/interface_master(if_step='CODE',source='${oSelectedData.source}',table_name='NONE')`
                    deleteContexts.push(CODEPath)
                } else {
                    RCVPath = `/interface_master(if_step='${oSelectedData.if_step}',source='${oSelectedData.source}',table_name='${oSelectedData.table_name}')`
                    TRSFPath = `/interface_master(if_step='TRSF',source='${oSelectedData.table_name}',table_name='${oSelectedData.trsf_table_name}')`
                    deleteContexts.push(RCVPath, TRSFPath);
                }
                requestUpdateV4Model(deleteContexts);
                await oV4Model.submitBatch("Update");
            }

            // 서버에 삭제 요청 보내는 내장 함수
            async function requestDeleteV4Model(sPath) {
                const oContext = oV4Model.bindContext(sPath, undefined, {
                    $$updateGroupId: "Update"
                })
                await oContext.requestObject();
                const result = oContext.getBoundContext()
                result.delete();
            }

            // 2레벨 삭제시에는 DB (interface_master) job_name -> null로 업데이트
            function requestUpdateV4Model(UpdateContexts) {
                UpdateContexts.forEach(async (path) => {
                    if (path) {
                        const oContext = await oV4Model.bindContext(path, undefined, {
                            $$updateGroupId: "Update"
                        })
                        oContext.getBoundContext().setProperty('job_name', null)
                    }
                })
                deleteContexts = []; // 빈배열로 초기화
            }

            this.getView().setBusy(true);
            // action 실행
            await oV4Model.submitBatch("Delete").then(() => {
                const bChanges = oV4Model.hasPendingChanges("Delete");
                if (!bChanges) {
                    if (bLevel1) {
                        const sJobId = oSelectedData['job_id'];
                        if (sJobId) {
                            // job ID가 존재할 때만 삭제 핸들러 실행
                            this._onDeleteJob(sJobId);
                        }
                    } else {
                        // 테이블 새로고침
                        this.onRefresh();
                        this.getView().setBusy(false);
                        MessageToast.show("삭제가 완료되었습니다.");
                    }
                } else {
                    oV4Model.resetChanges("Delete");
                }
            })
        },

        /**
         * 카테고리에 따른 테이블 바인딩
         */
        _bindTable: async function () {
            // 선택한 마감년월
            const dYearMonth = this.getView().getModel("searchModel").getProperty("/yearMonth");
            const sYear = dYearMonth.getFullYear();
            const sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");

            const oSorter = new Sorter("sort_order", false) // asc
            const oModel = this.getOwnerComponent().getModel("cm");;
            const aData = await Modules.getBindListData(oModel, "/Interface_list_view", undefined, oSorter, undefined, {
                $expand: {
                    batch_detail: {
                        $expand: {
                            log_detail: {
                                $filter: `year eq '${sYear}' and month eq '${sMonth}'`
                            }
                        },
                        $orderby: 'sort_order asc' //오름차순 정렬
                    },
                    log_detail: {
                        $filter: `year eq '${sYear}' and month eq '${sMonth}'`
                    }
                }
            });

            // 테이블 버튼 초기화
            this.getView().getModel('uiModel').setProperty('/tableVisibleButton', false)
            this.getView().getModel('uiModel').setProperty('/tableEnabledButton', false)
            this.getView().getModel('uiModel').setProperty('/tableCreateButton', true)

            this.getView().getModel('uiModel').setProperty('/count', aData.length)
            //이전 데이터와 비교를 위한 모델 복사
            const clonedData = structuredClone(aData)
            const oOldData = structuredClone(aData);
            this.getView().setModel(new JSONModel(oOldData), 'tableOldModel');
            this.getView().setModel(new JSONModel(clonedData), 'tableModel');

            // 테이블 바인딩 시 마다 잡 리프레쉬 
            this._onJobRefresh(aData);
        },

        /**
         * refresh 자료형 별 분기처리 함수 
         * @param {Array | Object} data Refresh 할 단일 배치 데이터 또는 전체 배열 데이터 (interface_list_view)
         */
        _onJobRefresh: async function (data) {
            const oTable = this.byId('batchTable');
            // 모든(배열) Job 리프레시 할 경우
            if (Array.isArray(data)) {
                oTable.setBusy(true);
                // const a1LvData = data.filter(oData => oData.batch_detail);

                const aPromises = data.map(oData => {
                    // job_id 또는 schedule_id가 없을 시에는 null 리턴
                    if (!oData['job_id'] || !oData['schedule_id']) return Promise.resolve(null);
                    return this._executeRefreshAction(oData)
                })

                Promise.all(aPromises).then(aResults => {
                    const aError = aResults.filter(result => result && result.status === 'error');
                    if (aError.length > 0) {
                        const sMessages = aError.map(error => error.message).join('\n');
                        Modules.messageBox('warning', sMessages);
                    }
                })
            }

            // 단일(객체) Job 리프레시 할 경우
            if (!Array.isArray(data)) {
                // 클릭한 행의 jobName
                const sJobName = data['batch_detail'] ? data['job_info'] : data['batch_title'];
                // 1레벨 job만 새로고침
                if (!data.batch_detail) {
                    MessageToast.show('1레벨 Job만 \n 새로고침 할 수 있습니다.');
                    return;
                }
                if (!data["job_id"] || !data["schedule_id"]) {
                    Modules.messageBox('warning', "연결된 Job 정보가 없습니다.");
                    return;
                }
                if (data.job_id && data.schedule_id) {
                    // 사용자 확인
                    const isConfirm = await Modules.messageBoxConfirm('information', `${sJobName}을 새로고침하시겠습니까?`, 'Job 새로고침');
                    if (!isConfirm) return;
                    oTable.setBusy(true);
                    this._executeRefreshAction(data).then(result => {
                        if (result.status === 'error') {
                            Modules.messageBox('warning', result.message)
                        } else {
                            MessageToast.show('새로고침이 완료되었습니다.')
                            // 테이블 새로고침
                            this.onRefresh();
                        }
                    });
                }
            }
            oTable.setBusy(false);
        },

        /**
         * 배치 데이터 refresh 액션 호출 함수
         * @param {Object} oData refresh 할 배치 데이터 
         */
        _executeRefreshAction: async function (oData) {
            const oModel = this.getOwnerComponent().getModel("if");
            // v4 function 설정
            let oBatchContext = oModel.bindContext(`/refresh_job(...)`);
            oBatchContext.setParameter("jobId", oData["job_id"]);
            oBatchContext.setParameter("scheduleId", oData["schedule_id"]);
            return await oBatchContext.invoke().then(() => {
                // 실행 결과
                return oBatchContext.getBoundContext().getObject();
            }).catch((oError) => {
                this.onRefresh();
                MessageToast.show(oError.message || `Gateway Timeout`);
            });
        },

        /**
        * 1레벨, 2레벨 분기처리하여 프래그먼트 오픈
        * @param {String}  sFlag Create, Edit , Read
        */
        onOpenDialog: function (oEvent, sFlag) {

            if (sFlag === 'Read') {
                // 2레벨 링크 클릭해서 가져온 데이터
                const oPressedData = oEvent.getSource().getBindingContext('tableModel').getObject();
                this.onOpen2LvDialog(oEvent, sFlag, oPressedData); // 2레벨

            } else {
                // 순서변경 버튼이 활성화 되어있는지 확인
                const bSortButton = this.getView().getModel('uiModel').getProperty('/tableVisibleButton');
                if (bSortButton) return MessageToast.show(`순서 변경을 취소한 뒤 \n ${sFlag === 'Create' ? '생성' : '수정'} 버튼을 눌러주세요.`);

                const oTable = this.byId("batchTable");
                const iSelectedIdx = oTable.getSelectedIndex();
                const oSelectedData = oTable.getBinding('rows').getContexts()[iSelectedIdx]?.getObject();
                const isSelected = oTable.getSelectedIndices().length > 0;
                const isLevel1 = isSelected && oSelectedData.batch_detail !== undefined;
                const i2LvLength = oSelectedData?.batch_detail?.length;
                //1레벨 수정
                if (isLevel1 && sFlag === 'Edit') {
                    this.onOpen1LvDialog(oEvent, sFlag, oSelectedData); // 1레벨
                    return;
                }
                //2레벨 생성
                if (isLevel1 && sFlag === 'Create') {
                    this.onOpen2LvDialog(oEvent, sFlag, oSelectedData, i2LvLength); // 2레벨
                    return;
                }
                //아무것도 선택하지 않고 생성 (1레벨)
                if (!isSelected && sFlag === 'Create') {
                    this.onOpen1LvDialog(oEvent, sFlag, oSelectedData); // 1레벨
                    return;
                }
                // 2레벨 수정
                if (isSelected && oSelectedData.batch_detail === undefined && sFlag === 'Edit') {
                    this.onOpen2LvDialog(oEvent, sFlag, oSelectedData); // 2레벨
                    return;
                }
            }
        },

        /**
         * 1레벨 생성, 수정, 조회 프래그먼트 오픈
         * @param {Event} oEvent 
         * @param {String} sFlag Create, Edit
         */
        onOpen1LvDialog: async function (oEvent, sFlag) {
            if (!this._p1LvDialog) {
                const sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
                await this.loadFragment({
                    id: 'batchDialog',
                    name: `${sComponentName}.view.fragment.batch`,
                    controller: this,
                }).then(async (oDialog) => {
                    this._p1LvDialog = oDialog;
                });
            }
            const oV4Model = this.getOwnerComponent().getModel('cm');
            const sPreSelect = Fragment.createId("batchDialog", "preConditionSelect") // 선행조건 Select
            const sJobname = Fragment.createId("batchDialog", "jobNameInput")         // 배치코드 Input
            const sDueDate = Fragment.createId("batchDialog", "dueDate")              //마감일 Input
            // 배치코드 중복 검사를 위한 데이터 준비 
            const aScheduleData = await Modules.getBindListData(oV4Model, "/Interface_schedule");
            // 선행 조건 Select의 값을 바인딩하기위해 데이터 준비
            const sCodeUrl = "/GetCodeItemView(category=\'batch_pre_type\')/Set";
            const oCodeBinding = this.getOwnerComponent().getModel('cm').bindContext(sCodeUrl);
            const oCodeRequest = await oCodeBinding.requestObject();

            if (sFlag === "Create") {   // 생성
                this.getView().getModel('executeSelectModel').setProperty('/key', 'now') // 실행 조건 초기값 설정
                this.getView().getModel('uiModel').setProperty('/popupEdit', false);     // create 모드
                this.getView().getModel('uiModel').setProperty('/popupJobName', false);  // 수정 플래그
                this.getView().getModel('uiModel').setProperty("/hasPendingChanges", false);  // 저장버튼 enable false
                // 배치코드 중복 검사를 위해 현재 값과 비교할 데이터
                this._p1LvDialog.setModel(new JSONModel(aScheduleData), 'scheduleModel');

                // 초기 값 설정
                this._p1LvDialog.setModel(new JSONModel({
                    due_date: 0,
                    before_step_job_name: 'NA',
                    use_yn: false,
                    period: 'monthly',
                    monthly: 'monthly',
                    weekly: 'weekly',
                }), "batch1LvModel");

                aScheduleData.forEach(oData => {
                    oCodeRequest.value.push({
                        value: oData.job_name,
                        name: oData.job_info
                    });
                });
                // 선행 조건 List 모델 설정
                this.getView().setModel(new JSONModel(oCodeRequest.value), "preConditionSelectModel");

            } else if (sFlag === "Edit") {  // 수정
                this.getView().getModel('uiModel').setProperty('/popupEdit', true);
                this.getView().getModel('uiModel').setProperty("/hasPendingChanges", true);
                this.getView().getModel('uiModel').setProperty("/popupJobName", true);  // 수정 플래그 

                const oTable = this.byId('batchTable')
                const iSelectedIdx = oTable.getSelectedIndex()
                const oSelectedData = oTable.getBinding('rows').getContexts()[iSelectedIdx].getObject();

                // 제외조건 - Select된 자신 And Select된 자신을 선행조건 (before_step_job_name) 으로 가지고 있는 스케쥴의 JOB_NAME
                aScheduleData.filter(oData => oData.before_step_job_name !== oSelectedData.job_name
                    && oData.job_name !== oSelectedData.job_name
                ).forEach(oData => {
                    oCodeRequest.value.push({
                        value: oData.job_name,
                        name: oData.job_info
                    });
                });
                // 선행 조건 Select List 모델 설정
                this.getView().setModel(new JSONModel(oCodeRequest.value), "preConditionSelectModel");
                //이전 데이터와 비교를 위한 모델 복사
                const clonedData = structuredClone(oSelectedData);
                const oOldData = structuredClone(oSelectedData);  // 이전 데이터
                this._p1LvDialog.setModel(new JSONModel(oOldData), "batch1LvOldModel");
                this._p1LvDialog.setModel(new JSONModel(clonedData), "batch1LvModel");

                // Job Batch 별 수정을 위한 실행 조건에 따른 ui 제어 함수
                this._setUpdatePopupUI(clonedData);
            }
            const oPreSelect = this.byId(sPreSelect)
            oPreSelect.bindItems({
                path: 'preConditionSelectModel>/',
                template: new Item({
                    key: "{preConditionSelectModel>value}",
                    text: "{preConditionSelectModel>name}"
                })
            });

            this.byId(sJobname).setValueState('None');
            this.byId(sDueDate).setValueState('None');
            // 팝업 오픈
            this._p1LvDialog.open();
        },

        /**
         *  2레벨 생성, 조회, 수정 프래그먼트 오픈
         * @param {String}  sFlag Create, Edit 
         * @param {Number} i2LvLength 상위 1레벨의 하위 가장늦은 번호
         */
        onOpen2LvDialog: async function (oEvent, sFlag, oData, i2LvLength) {
            if (!this._p2LvDialog) {
                const sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
                await this.loadFragment({
                    id: 'batch2LvDialog',
                    name: `${sComponentName}.view.fragment.batch2Lv`,
                    controller: this,
                }).then(async (oDialog) => {
                    this._p2LvDialog = oDialog;
                });
            }
            const oSelectedData = oData;
            const oModel = this.getOwnerComponent().getModel("cm");;
            const oUiModel = this.getView().getModel('uiModel'); //ui 모델
            const oTypeSelect = this.getView().getModel('executeSelectModel'); // 2레벨 팝오버 '타입'(코드실행 , 인터페이스 수행)

            // 2레벨 생성 시
            if (sFlag === 'Create') {
                const aScheduleData = await Modules.getBindListData(oModel, "/Interface_schedule");
                this._p2LvDialog.setModel(new JSONModel(aScheduleData), 'scheduleModel');

                const oSelectData = aScheduleData.filter(oItem => oItem.job_name === oSelectedData.job_name);
                this._p2LvDialog.getModel('scheduleModel').setProperty('/job_name', oSelectData[0].job_name);

                oUiModel.setProperty('/popupEdit', false);     // create 모드
                oUiModel.setProperty("/popupCreate", true)
                oUiModel.setProperty("/popupRead", false);
                oUiModel.setProperty("/popupJobName", false);
                oUiModel.setProperty("/hasPendingChanges", false);  // 저장버튼 enable false
                oTypeSelect.setProperty('/key', 'interface');

                const aData = await Modules.getBindListData(oModel, "/interface_item_view", undefined, undefined, new Filter('job_name', FilterOperator.EQ, null));
                // 초기 값 설정
                aData.unshift({
                    batch_title: '신규',
                    batch_desc: '',
                    if_step: 'RCV',
                    sort_order: i2LvLength + 1,
                    job_name: oSelectedData.job_name
                });

                this._p2LvDialog.setModel(new JSONModel(aData), "interfaceItemModel");
                const clonedData = structuredClone(aData);
                clonedData[0].batch_title = ''
                this._p2LvDialog.setModel(new JSONModel(clonedData[0]), "batch2LvModel");

                // 2레벨 수정 시
            } else if (sFlag === 'Edit') {
                const oFilter = new Filter({
                    filters: [
                        new Filter('source', FilterOperator.EQ, oSelectedData.source),
                        new Filter('if_step', FilterOperator.EQ, oSelectedData.if_step),
                        new Filter('table_name', FilterOperator.EQ, oSelectedData.table_name),
                    ],
                    and: true
                })

                const aData = await Modules.getBindListData(oModel, "/interface_item_view", undefined, undefined, oFilter);
                aData[0].if_step === 'CODE'  // if_step 이 CODE 일때 타입 -> code 나머지 interface
                    ? oTypeSelect.setProperty('/key', 'code')
                    : oTypeSelect.setProperty('/key', 'interface');

                const aScheduleData = await Modules.getBindListData(oModel, "/Interface_schedule");
                this._p2LvDialog.setModel(new JSONModel(aScheduleData), 'scheduleModel');

                const oSchedule = aScheduleData.find(oItem => oItem.job_name === aData[0].job_name);
                this._p2LvDialog.getModel('scheduleModel').setProperty("/job_name", oSchedule.job_name);

                oUiModel.setProperty('/popupEdit', true);
                oUiModel.setProperty("/popupRead", false);
                oUiModel.setProperty("/popupCreate", false);
                oUiModel.setProperty("/hasPendingChanges", true);
                oUiModel.setProperty("/popupJobName", true);

                const clonedData = structuredClone(aData[0]);
                const oOldData = structuredClone(aData[0]);  // 수정 시 사용하기 위한 이전 데이터
                this._p2LvDialog.setModel(new JSONModel(oOldData), "batch2LvOldModel");
                this._p2LvDialog.setModel(new JSONModel(clonedData), "batch2LvModel");

                // 2레벨 조회시
            } else if (sFlag === 'Read') {
                const oFilter = new Filter({
                    filters: [
                        new Filter('source', FilterOperator.EQ, oSelectedData.source),
                        new Filter('if_step', FilterOperator.EQ, oSelectedData.if_step),
                        new Filter('table_name', FilterOperator.EQ, oSelectedData.table_name),
                    ],
                    and: true
                })
                const aData = await Modules.getBindListData(oModel, "/interface_item_view", undefined, undefined, oFilter);
                this._p2LvDialog.setModel(new JSONModel(aData[0]), "batch2LvModel");
                if (aData[0].if_step === 'CODE') {
                    this._p2LvDialog.getModel('batch2LvModel').setProperty('/type', '코드 실행');
                    oTypeSelect.setProperty('/key', 'code');
                } else {
                    this._p2LvDialog.getModel('batch2LvModel').setProperty('/type', '인터페이스 수행');
                    oTypeSelect.setProperty('/key', 'interface');
                }

                oUiModel.setProperty('/popupEdit', false);
                oUiModel.setProperty("/popupRead", true);
                oUiModel.setProperty("/popupCreate", false);
            }
            this._setValueStateClear(); //필수 입력 필드 valuestate 초기화 함수
            this._p2LvDialog.open();
        },

        /**
         * Popover 열기
         * @param {Event} oEvent 
         * @param {String} sPopover Log
         */
        onOpenPopover: async function (oEvent, sPopover) {
            if (sPopover === "Log") {   // 로그 상세
                // 실패한 경우에만 Fragment 오픈
                if (!this._oLogDialog) {
                    const sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
                    await this.loadFragment({
                        id: "logPopover",
                        name: `${sComponentName}.view.fragment.log`,
                        controller: this,
                    }).then((oDialog) => {
                        this._oLogDialog = oDialog;
                    });
                }
                const oButton = /** @type {Button} */ (oEvent.getSource());
                const oContext = oButton.getBindingContext("tableModel");
                const oData = oContext.getObject();
                this._oLogDialog.setModel(new JSONModel(oData['log_detail']), "logModel");
                this._oLogDialog.openBy(oButton);
            }
        },
        /**
         *  2레벨 생성시 배치 목록 select 선택 호출 함수
         */
        onInterfaceItemSelectChange: function (oEvent) {
            const oSelectedData = oEvent.getParameter('selectedItem').getBindingContext('interfaceItemModel').getObject();
            const oData = this._p2LvDialog.getModel('interfaceItemModel').getData();
            if (oSelectedData.batch_title === '신규') {
                this._p2LvDialog.setModel(new JSONModel({
                    if_step: 'RCV',
                    sort_order: oData[0].sort_order,
                    job_name: oData[0].job_name,
                }), "batch2LvModel");
                this.getView().getModel('uiModel').setProperty("/popupJobName", false);  //수정 플래그
            } else {
                const clonedData = structuredClone(oSelectedData);
                const oOldData = structuredClone(oSelectedData);  // 수정 시 사용하기 위한 이전 데이터
                this._p2LvDialog.setModel(new JSONModel(oOldData), "batch2LvOldModel");
                this._p2LvDialog.setModel(new JSONModel(clonedData), "batch2LvModel");
                // select로 선택된 배치 스케줄명 모델 set
                const sSelectedJobName = this._p2LvDialog.getModel('scheduleModel').getProperty('/job_name');
                this._p2LvDialog.getModel('batch2LvModel').setProperty('/job_name', sSelectedJobName);
                this.getView().getModel('uiModel').setProperty('/popupJobName', true); //수정 플래그
            }
            oSelectedData.if_step === 'CODE'  // if_step 이 CODE 일때 타입 -> code 나머지 interface
                ? this.getView().getModel('executeSelectModel').setProperty('/key', 'code')
                : this.getView().getModel('executeSelectModel').setProperty('/key', 'interface');

            this._checkAllValidFields('Level2')
        },

        /**
         * 마감 버튼 클릭 이벤트
         * @param {Event} oEvent 
         * @param {String} sFlag Execute, Confirm, Cancel
         */
        onClosing: async function (oEvent, sFlag) {
            // 선택한 마감년월의 월 반환
            const dSearchDate = this.getView().getModel("searchModel").getProperty("/yearMonth");
            const iMonth = dSearchDate.getMonth() + 1;
            const oModel = this.getOwnerComponent().getModel("if");

            let sFunctionName;
            if (sFlag === "Execute") {  // 마감 배치 실행
                const bCheck = await Modules.messageBoxConfirm('information', `${iMonth}월 마감 배치를 실행하시겠습니까?`, '마감 배치 실행');
                if (!bCheck) return;

                // 분기에 따른 action명
                sFunctionName = "execute_account_closing";
            } else if (sFlag === "Confirm") {   // 마감 확정
                const bCheck = await Modules.messageBoxConfirm('information', `${iMonth}월 마감을 확정하시겠습니까?`, '마감 확정');
                if (!bCheck) return;

                // 분기에 따른 action명
                sFunctionName = "execute_account_closing_confirm";
            } else if (sFlag === "Cancel") {    // 마감 취소
                const bCheck = await Modules.messageBoxConfirm('information', `${iMonth}월 마감을 취소하시겠습니까?`, '마감 취소');
                if (!bCheck) return;

                // 분기에 따른 action명
                sFunctionName = "execute_account_closing_cancel";
            }
            this.getView().setBusy(true);
            // action 실행
            let oBatchContext = oModel.bindContext(`/${sFunctionName}(...)`);
            await oBatchContext.invoke().then(() => {
                // action 결과 반환
                let oReturn = oBatchContext.getBoundContext().getObject();
                if (oReturn.status === 'error') {
                    Modules.messageBox('warning', oReturn.message);
                } else {
                    MessageToast.show(oReturn.message);
                }
                this.onRefresh();
            }).catch((oError) => {
                this.onRefresh();
                MessageToast.show(oError.message || `Gateway Timeout`);
            });
            this.getView().setBusy(false);
        },

        /**
         * 테이블 버튼 클릭 이벤트
         * @param {Event} oEvent 
         * @param {String} sFlag Direct(즉시 실행), Execute(새로고침)
         */
        onExecute: async function (oEvent, sFlag) {
            const oButton = /** @type {Button} */ (oEvent.getSource());
            const oContext = oButton.getBindingContext('tableModel');
            const oBindingObject = oContext?.getObject();

            if (sFlag === "MonthlyDirect") {   // 월간 즉시 실행
                // 사용자 확인
                if (oBindingObject['period'] === 'weekly') { // 주간 즉시 실행 시 팝오버 오픈 
                    if (!this._pExecuteDialog) {
                        const sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
                        await this.loadFragment({
                            id: 'executeDialog',
                            name: `${sComponentName}.view.fragment.execute`,
                            controller: this,
                        }).then(async (oDialog) => {
                            this._pExecuteDialog = oDialog;
                        });
                    }
                    const sInput = Fragment.createId("executeDialog", "executeInput");
                    const oInput = this.byId(sInput);
                    oInput.setValue('')
                    oInput.setValueState(coreLib.ValueState.None);
                    oInput.setValueStateText('')

                    this.getView().getModel('uiModel').setProperty('/popupExecute', false);

                    this._pExecuteDialog.setModel(new JSONModel(oBindingObject), 'executePopupModel'); // 팝오버의 현재 클릭한 배치 모델 세팅
                    this._pExecuteDialog.openBy(oButton);
                    return;
                }

                // 클릭한 행의 jobName
                const sJobName = oBindingObject['batch_detail'] ? oBindingObject['job_info'] : oBindingObject['batch_title'];
                const isConfirm = await Modules.messageBoxConfirm('information', `${sJobName} 월 마감을 실행하시겠습니까?`, '월 마감 즉시 실행');
                if (!isConfirm) return;

                //즉시 실행 핸들러 호출
                this._directExecuteBatch(oBindingObject);
            } else if (sFlag === "WeeklyDirect") {  // 주간 즉시 실행

                const oBindingObject = this._pExecuteDialog.getModel('executePopupModel').getData();
                const sJobName = oBindingObject['batch_detail'] ? oBindingObject['job_info'] : oBindingObject['batch_title'];

                const isConfirm = await Modules.messageBoxConfirm('information', `${sJobName} 주간 마감을 실행하시겠습니까?`, '주간 마감 즉시 실행');
                if (!isConfirm) return;

                //즉시 실행 핸들러 호출
                this._directExecuteBatch(oBindingObject);

            } else if (sFlag === "Refresh") {
                // 새로고침
                this._onJobRefresh(oBindingObject);
            }
        },
        /**
         * 즉시 실행 호출 함수
         * @param {*} oBindingObject 즉시실행할 스케쥴
         */
        _directExecuteBatch: async function (oBindingObject) {
            // 검색한 마감년월
            const dYearMonth = this.getView().getModel("searchModel").getProperty("/yearMonth");
            const sYear = String(dYearMonth.getFullYear());
            const sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");
            const oModel = this.getOwnerComponent().getModel("if");

            // v4 function 설정
            let oBatchContext = oModel.bindContext(`/direct_execute_batch(...)`);
            oBatchContext.setParameter("year", sYear);
            oBatchContext.setParameter("month", sMonth);
            oBatchContext.setParameter("job_name", oBindingObject["job_name"]);
            oBatchContext.setParameter("procedure_name", oBindingObject["procedure_name"] || "");

            const oExecuteInput = this.byId(Fragment.createId("executeDialog", "executeInput"));
            const oCustParam = { cust_param: oExecuteInput?.getValue() }
            oBatchContext.setParameter("weekly", oCustParam);

            // function 실행
            this.getView().setBusy(true);

            await oBatchContext.invoke().then(() => {
                // 실행 결과
                const oReturn = oBatchContext.getBoundContext().getObject();
                if (oReturn.status === 'error') {
                    Modules.messageBox('warning', oReturn.message);
                } else {
                    MessageToast.show(`마감이 완료되었습니다.`);
                }
                this.onRefresh();
            }).catch((oError) => {
                this.onRefresh();
                MessageToast.show(oError.message || `Gateway Timeout`);
            });
            this.getView().setBusy(false);
        },

        /**
         * 
         * @param {*} oData 
         * @param {*} bFlag true 이면 type 이 변경 됨 one-time <-> recurring
         */
        _scheduleUpdateHandler: async function (oData, bFlag) {
            // type이 변경되지 않았다면
            if (!bFlag) {
                this._onUpdateJob(oData, 'update');
                return
            }
            // type이 변경되었다면
            const [newScheduleId, oldScheduleId, bExistType] =
                await this._checkScheduleData(oData.job_id, oData.type);

            // 변경하려는 type의 스케쥴이 존재하는 지
            if (bExistType) {
                const oDataTrue = { ...oData, use_yn: true };
                const oDataFalse = { ...oData, use_yn: false };
                // Active 가 true 인 스케쥴이 있을 경우만
                if (oldScheduleId) {
                    // 이전 스케쥴은 refresh 하지않음
                    this._onUpdateJob(oDataFalse, 'update', false);
                }
                // 업데이트 스케쥴 refresh
                this._onUpdateJob(oDataTrue, 'update');
            } else {
                //존재하지 않으면 create
                this._onUpdateJob(oData, 'create');
            }
        },

        /**
         * create_job 핸들러 호출 
         */
        _onCreateJob: async function (oData) {
            const oBatchData = this._p1LvDialog.getModel("batch1LvModel").getData();
            this._p1LvDialog.setBusy(true);
            // 선택한 프로시저 정보
            const oJobParam = {
                name: oData.job_name,
                description: oData.description,
            };
            // 스케쥴 정보
            const oScheduleParam = {
                active: oData.use_yn,
                type: oData.type
            };

            // UTC Hour로 변환 (UTC-9)
            let iUTCDay, iUTCHour, sUTCDayOfWeek;
            if (oData.time) {
                iUTCDay = (oData.time.getHours() > 9) ? oData.day : ((oData.day > 1) ? (oData.day - 1) : -1);    // 1일 9시 이전은 -1로 변경
                iUTCHour = (oData.time.getHours() > 9)
                    ? (oData.time.getHours() - 9) : (oData.time.getHours() - 9) === 0
                        ? 0 : 24 + (oData.time.getHours() - 9);

                const sWeeklySelect = Fragment.createId("batchDialog", "weeklySelect")
                const oWeeklySelect = this.byId(sWeeklySelect);
                const iSelectWeekly = oWeeklySelect.getSelectedIndex();
                const iWeeklyItems = oWeeklySelect.getItems();
                const iUTCItems = [iWeeklyItems[iWeeklyItems.length - 1].getKey(), ...(iWeeklyItems.map(oItem => oItem.getKey()))];  //Sunday를 맨 앞에 추가
                sUTCDayOfWeek = (oData.time?.getHours() > 9) ? oData.dayOfWeek : iUTCItems[iSelectWeekly]; // UTC가 적용된 요일
            }

            // time, cron 변환
            if (oData?.pattern === "now") {
                // 마감일이 0보다 클 때 현재 시각에 마감일만큼을 더함
                if (oBatchData.due_date > 0) {
                    oScheduleParam['time'] = await this._addDueDate(oBatchData.due_date);
                } else {
                    oScheduleParam['time'] = "now";
                }
            } else if (oData?.pattern === "monthly") {   // 월간
                oScheduleParam['cron'] = "* * ";

                // 일 설정 (last일 때는 -1)
                if (oData.day === "last") {
                    const iUTCLastDay = (oData.time.getHours() > 9) ? -1 : -2;
                    oScheduleParam['cron'] += `${iUTCLastDay} * `;
                } else {
                    oScheduleParam['cron'] += `${iUTCDay} * `;
                }

                // 시, 분, 초 추가
                oScheduleParam['cron'] += `${iUTCHour} ${oData.time.getMinutes()} 0`;
            } else if (oData?.pattern === "weekly") { // 주간
                oScheduleParam['cron'] = `* * * ${sUTCDayOfWeek} ${iUTCHour} ${oData.time.getMinutes()} 0`; // 해당 요일 삽입
            } else if (oData?.pattern === "time") {  // 특정 시각
                oScheduleParam['time'] = new Date(oData.dateTimePicker).toISOString();
            } else if (oData?.pattern === "cron") {  // Cron
                oScheduleParam['cron'] = oData.cron;
            }

            // v4 function 설정
            let oModel = this.getOwnerComponent().getModel("if");
            let oBatchContext = oModel.bindContext(`/create_job(...)`);
            oBatchContext.setParameter("job", oJobParam);
            oBatchContext.setParameter("schedule", oScheduleParam);
            oBatchContext.setParameter("refresh", true);

            await oBatchContext.invoke().then(() => {
                this._p1LvDialog.setBusy(false);

                // action 실행 결과
                const oReturn = oBatchContext.getBoundContext().getObject();
                if (oReturn.status === 'error') {
                    Modules.messageBox('warning', oReturn.message);
                } else {
                    this._p1LvDialog.close();
                    // 테이블 새로고침
                    this.onRefresh();
                    MessageToast.show(`생성이 완료되었습니다.`);
                }
            }).catch((oError) => {
                this.onRefresh();
                MessageToast.show(oError.message || `Gateway Timeout`);
            });
            this._p1LvDialog.setBusy(false);
        },

        /**
         * 현재 시각에서 due_date만큼 더한 날짜를 반환
         * @param {Number} dayToAdd 더할 날짜
         * @returns {Promise<string>} UTC가 적용된 타임스탬프
         */
        _addDueDate: async function (dayToAdd) {
            const result = new Date();
            const oV4Model = this.getOwnerComponent().getModel('cm');
            // day가 0일 때, now로 고정
            if (!dayToAdd) {
                return "now";
            }

            let count = 0;
            while (count < dayToAdd) {
                result.setDate(result.getDate() + 1);   // 하루 추가

                const day = result.getDay();
                if (day !== 6 && day !== 0) {   // 토요일 및 일요일 제외
                    count++;
                }
            }

            // 시간은 코드 관리의 execution_hour, execution_minute으로 설정
            const aBatchTime = await Modules.getBindListData(oV4Model, "/GetCodeItemView(category='batch_time')/Set");
            const iExecutionHour = aBatchTime.find(oData => oData.value === "hour")?.name;
            const iExecutionMinute = aBatchTime.find(oData => oData.value === "minute")?.name;
            result.setHours(iExecutionHour, iExecutionMinute, 0, 0);  // hour는 UTC 기준
            return new Date(result).toISOString();
        },

        /**
         * update_job 핸들러 호출
         * @param {*} oData 
         * @param {*} sType 'update' 또는 'create'
         */
        _onUpdateJob: async function (oData, sType, bRefresh) {
            // job_id가 없는 경우 Return (Job Scheduler가 없음)
            if (!oData?.job_id) {
                this.onRefresh();
                this._p1LvDialog.close();
                return;
            };

            // 선택한 프로시저 정보
            const oJobParam = {
                jobId: oData.job_id,
                name: oData.job_name,
                description: oData.description,
                active: oData.use_yn
            };

            // v4 function 설정
            const oModel = this.getOwnerComponent().getModel("if");
            const oBatchContext = oModel.bindContext(`/update_job(...)`);
            oBatchContext.setParameter("job", oJobParam);

            // function 실행
            this._p1LvDialog.setBusy(true);
            await oBatchContext.invoke().then(() => {
                // action 실행 결과
                const oReturn = oBatchContext.getBoundContext().getObject();
                if (oReturn.status === 'error') {
                    Modules.messageBox('warning', oReturn.message);
                    this._p1LvDialog.close();
                    this.onRefresh();
                    this._p1LvDialog.setBusy(false);
                } else {
                    this._onExecuteJobSchedule(oData, bRefresh, sType);
                }
            }).catch((oError) => {
                this.onRefresh();
                MessageToast.show(oError.message || `Gateway Timeout`);
                this._p1LvDialog.setBusy(false);
            });
        },
        /** 
         * Create , Update JobShedule 액션 핸들러 호출 함수
         * @param {Object} oScheduleData 스케쥴 Data
         * @param {Boolean} bRefresh 액션 핸들러로 파라미터로 보낼 refresh
         * @param {String} sType    'update', 'create'   
         */
        _onExecuteJobSchedule: async function (oScheduleData, bRefresh = true, sType) {
            const oModel = this.getOwnerComponent().getModel("if");

            const oBatchData = this._p1LvDialog.getModel("batch1LvModel").getData();
            const oScheduleParam = {
                jobId: oScheduleData.job_id,
                active: oBatchData.use_yn,
            }

            // pattern을 기준으로 type 설정
            let aOptions = this.getView().getModel("executeSelectModel").getProperty("/aOptions");  // 실행 조건 목록
            let oOptionType = aOptions.find(oOption => oOption.key === oScheduleData?.pattern);
            oScheduleParam['type'] = oOptionType.type;  // 타입(one-time, recurring) 설정

            if (sType === 'update') {
                // 해당 job의 스케쥴 중 type이 같은 스케쥴의 schedule_id 반환
                const oModel = this.getOwnerComponent().getModel("if");
                const aScheduleList = await oModel.bindContext(`/get_job_schedule(jobId='${oScheduleData.job_id}')`).requestObject();
                oScheduleParam['scheduleId'] = aScheduleList.value.find(oSchedule => oSchedule.type === oScheduleParam['type'] && oSchedule.description === "closing")?.scheduleId;    // 변경할 schedule_id

                // 기존 스케쥴 active false로 변경
                const sBeforeScheduleId = aScheduleList.value.find(oSchedule => oSchedule.type !== oScheduleParam['type'] && oSchedule.description === "closing")?.scheduleId;    // 비활성화할 스케쥴
                if (sBeforeScheduleId) {    // 기존 스케쥴이 존재할 때만 비활성화로 변경
                    const oBeforeScheduleParam = {
                        jobId: oScheduleData.job_id,
                        scheduleId: sBeforeScheduleId,
                        active: false,
                    };
                    const oBatchContext = oModel.bindContext(`/update_job_schedule(...)`);
                    oBatchContext.setParameter("schedule", oBeforeScheduleParam);
                    await oBatchContext.invoke().then(() => {
                        // action 실행 결과
                        const oReturn = oBatchContext.getBoundContext().getObject();
                        if (oReturn.status === 'error') {   // 에러 발생 시
                            this._p1LvDialog.setBusy(false);
                            Modules.messageBox('warning', oReturn.message);
                        }
                    }).catch((oError) => {
                        this.onRefresh();
                        MessageToast.show(oError.message || `Gateway Timeout`);
                        this._p1LvDialog.setBusy(false);
                    });
                }
            } else if (sType === "create") {
                oScheduleParam['description'] = "closing";  // 이름은 closing으로 고정
            }

            // UTC Hour로 변환 (UTC-9)
            let iUTCDay, iUTCHour, sUTCDayOfWeek;
            if (oScheduleData.time) {
                iUTCDay = (oScheduleData.time.getHours() > 9) ? oScheduleData.day : ((oScheduleData.day > 1) ? (oScheduleData.day - 1) : -1);    // 1일 9시 이전은 -1로 변경
                iUTCHour = (oScheduleData.time.getHours() > 9)
                    ? (oScheduleData.time.getHours() - 9) : (oScheduleData.time.getHours() - 9) === 0
                        ? 0 : 24 + (oScheduleData.time.getHours() - 9);

                const sWeeklySelect = Fragment.createId("batchDialog", "weeklySelect")
                const oWeeklySelect = this.byId(sWeeklySelect);
                const iSelectWeekly = oWeeklySelect.getSelectedIndex();
                const iWeeklyItems = oWeeklySelect.getItems();
                const iUTCItems = [iWeeklyItems[iWeeklyItems.length - 1].getKey(), ...(iWeeklyItems.map(oItem => oItem.getKey()))];  //Sunday를 맨 앞에 추가
                sUTCDayOfWeek = (oScheduleData.time?.getHours() > 9) ? oScheduleData.dayOfWeek : iUTCItems[iSelectWeekly]; // UTC가 적용된 요일
            }
            // type이 recurring일 때 cron one-time일 때 타임스탬프
            if (oScheduleData?.pattern === "now") {
                // 마감일이 0보다 클 때 현재 시각에 마감일만큼을 더함
                if (oBatchData.due_date > 0) {
                    oScheduleParam['time'] = await this._addDueDate(oBatchData.due_date);
                } else {
                    oScheduleParam['time'] = "now";
                }
            }
            // 월간
            else if (oScheduleData?.pattern === "monthly") {
                oScheduleParam['cron'] = "* * ";
                // 일 설정 (last일 때는 -1)
                if (oScheduleData.day === "last") {
                    const iUTCLastDay = (oScheduleData.time.getHours() > 9) ? -1 : -2;
                    oScheduleParam['cron'] += `${iUTCLastDay} * `;
                } else {
                    oScheduleParam['cron'] += `${iUTCDay} * `;
                }

                // 시, 분, 초 추가
                oScheduleParam['cron'] += `${iUTCHour} ${oScheduleData.time.getMinutes()} 0`;
            } else if (oScheduleData?.pattern === "weekly") { // 주간
                oScheduleParam['cron'] = `* * * ${sUTCDayOfWeek} ${iUTCHour} ${oScheduleData.time.getMinutes()} 0`; // 해당 요일 삽입
            } else if (oScheduleData?.pattern === "time") {  // 특정 시각
                oScheduleParam['time'] = new Date(oScheduleData.dateTimePicker).toISOString();
            } else if (oScheduleData?.pattern === "cron") {  // Cron
                oScheduleParam['cron'] = oScheduleData.cron;
            }

            // v4 function 설정
            const oBatchContext = oModel.bindContext(`/${sType}_job_schedule(...)`);
            oBatchContext.setParameter("schedule", oScheduleParam);
            // 기존 active false 한 스케쥴에는 refresh를 하지않음
            if (bRefresh) {
                oBatchContext.setParameter("refresh", bRefresh);
            }
            // function 실행
            await oBatchContext.invoke().then(() => {
                // action 실행 결과
                const oReturn = oBatchContext.getBoundContext().getObject();
                if (oReturn.status === 'error') {
                    Modules.messageBox('warning', oReturn.message);
                    this._p1LvDialog.setBusy(false);
                } else {
                    // 테이블 새로고침
                    this.onRefresh();
                    MessageToast.show(`수정이 완료되었습니다.`);
                    this._p1LvDialog.close();
                    this._p1LvDialog.setBusy(false);
                }
            }).catch((oError) => {
                this.onRefresh();
                MessageToast.show(oError.message || `Gateway Timeout`);
                this._p1LvDialog.setBusy(false);
            });
        },
        /**
         * 액션 핸들러 delete 
         * @param {String} jobId 스케쥴 JOB_ID
         */
        _onDeleteJob: async function (jobId) {
            const oJobParam = {
                jobId: jobId
            }
            // v4 function 설정
            const oModel = this.getOwnerComponent().getModel("if");
            const oBatchContext = oModel.bindContext(`/delete_job(...)`);
            oBatchContext.setParameter("job", oJobParam);

            await oBatchContext.invoke().then(() => {
                // function 결과 받아오는 방법
                const oReturn = oBatchContext.getBoundContext().getObject();
                if (oReturn.status === 'error') {
                    Modules.messageBox('warning', oReturn.message);
                    this.getView().setBusy(false);
                } else {
                    MessageToast.show("삭제가 완료되었습니다.");
                    // 테이블 새로고침
                    this.onRefresh();
                    this.getView().setBusy(false);
                }
            }).catch((oError) => {
                this.onRefresh();
                MessageToast.show(oError.message || `Gateway Timeout`);
                this.getView().setBusy(false);
            });
        },

        /**
         * @param {String} sJobId 스케쥴 JOB_ID
         * @param {String} sType  'one-time', 'recurring'
         * @returns 이전 데이터 스케쥴ID, 새로운 데이터 스케쥴ID, 같은 타입의 스케쥴이 있는지
         * 기존의 스케쥴을 active false 로 설정 후 수정한 스케쥴을 active true 로 설정
         */
        _checkScheduleData: async function (sJobId, sType) {
            const oModel = this.getOwnerComponent().getModel("if");
            const oData = await oModel.bindContext(`/get_job_schedule(jobId='${sJobId}')`).requestObject();
            // 같은 타입의 스케쥴이 있는 지 확인
            const bExistType = oData.value.some(oData => oData.type === sType);
            // 같은 타입의 스케쥴 ID, Active False 할 스케쥴 ID
            let sameScheduleId, activeToFalseScheduleId

            oData.value.forEach(item => {
                // 같은 타입의 스케쥴 아이디
                if (item.type === sType) {
                    sameScheduleId = item.schedule_id
                }
                // 현재 Active가 true인 스케쥴 아이디
                if (item.active === true) {
                    activeToFalseScheduleId = item.schedule_id || null
                }
            })
            return [sameScheduleId, activeToFalseScheduleId, bExistType]
        },

        /**
         * 업데이트 시 팝업의 상세보기(Detail)를 위한 UI 데이터 가공
         * @param {Object} oData 스케쥴 상세정보 데이터
         */
        _setUpdatePopupUI: function (oData) {
            const sPattern = oData?.pattern; // 서버에서 가져온 패턴
            const batchModel = this._p1LvDialog.getModel('batch1LvModel')
            const oSelectModel = this.getView().getModel('executeSelectModel')
            const oDate = new Date(sPattern);
            //선행 조건
            batchModel.setProperty('/before_step_job_name', oData['before_step_job_name'])


            // 1. 즉시
            if (sPattern === "즉시") {
                oSelectModel.setProperty('/key', 'now')
                return;
            }
            // 2. 특정 날짜 + 시간
            if (sPattern?.match(/^\d{4}-\d{2}-\d{2}/)) {
                oSelectModel.setProperty('/key', 'time')
                batchModel.setProperty('/date', oDate)
                batchModel.setProperty('/time', oDate)
                return;
            }
            // 3. 매월, 매주
            const aParts = sPattern?.split(" "); // ["매월", "말일", "18:30:00"]
            if (aParts?.length === 3) {
                const sType = aParts[0]; // 매월 / 매주
                const sDay = aParts[1]; // 말일,1일,15일... / 금요일
                const sTime = aParts[2]; // HH:mm:ss

                // 매월 select 선택을 위한 key 값 함수
                function mapDayOfMonth(sDay) {
                    if (sDay === '말일') return 'last'
                    return String(parseInt(sDay, 10)) // 1~31
                }

                const sTimeDate = sPattern?.split(' ')[2];
                const [hh, mm, ss] = sTimeDate.split(":").map(Number);
                const oTimeDate = new Date();
                oTimeDate.setHours(hh, mm, ss)

                if (sType === "매월") {
                    oSelectModel.setProperty('/key', 'monthly');
                    const sDayKey = mapDayOfMonth(sDay)
                    batchModel.setProperty('/monthly', sDayKey);
                    batchModel.setProperty('/time', oTimeDate);

                } else if (sType === "매주") {
                    oSelectModel.setProperty('/key', 'weekly');
                    const oDayOfWeekData = this.getView().getModel("dayOfWeekModel").getData(); // 코드관리 요일 목록
                    const sDayKey = oDayOfWeekData.find(oData => oData.name === sDay)?.value;
                    batchModel.setProperty('/weekly', sDayKey);
                    batchModel.setProperty('/time', oTimeDate);
                }
                return;
            }
            // 4. cron
            oSelectModel.setProperty('/key', 'cron')
            batchModel.setProperty('/cron', sPattern)
            return;
        },

        /**
         * 1레벨 팝업의 '실행 조건' select 선택 시 호출 함수
         * @param {sap.m.Select$ChangeEvent} oEvent
         */
        on1LvSelectChange: function (oEvent, sFlag) {
            const oModel = this._p1LvDialog.getModel('batch1LvModel');
            const oUiModel = this.getView().getModel('uiModel');
            const bEdit = oUiModel.getProperty('/popupEdit');
            const sTimePicker = Fragment.createId("batchDialog", "timePicker");
            const oTimePicker = this.byId(sTimePicker);
            //수정 시 일때 type 변경 감지
            if (bEdit) {
                const sSelectedKey = oEvent.getParameter('selectedItem')?.getProperty('key')
                const sPreviousKey = oEvent.getParameter('previousSelectedItem')?.getProperty('key')
                const oData = this.getView().getModel('executeSelectModel').getProperty('/aOptions')
                const oSelectedOption = oData.find(oItem => oItem.key === sSelectedKey);
                const oPreviousOption = oData.find(oItem => oItem.key === sPreviousKey);
                const sSelectedType = oSelectedOption?.type;
                const sPreviousType = oPreviousOption?.type;
                // type (one-time <-> recurring) 이 변경 되면 true
                const isTypeChanged = sSelectedType !== sPreviousType
                this.getView().getModel('executeSelectModel').setProperty('/typeChanged', isTypeChanged)
            }
            oUiModel.setProperty('/dateState', "None");
            oUiModel.setProperty('/timeState', "None");
            oUiModel.setProperty('/dateText', '');
            oUiModel.setProperty('/timeText', '');
            // 모델 초기화
            oModel.setData({
                cron: '',
                input: '',
                due_date: 0,
                weekly: '',
                monthly: '',
                time: null,
                date: null
            }, true) // true 일 시 기존 데이터 merge

            oTimePicker.fireChangeEvent('')
            // 유효성 검사시 visible 처리된 요소들만 검사하기 위해 딜레이 후 검사
            setTimeout(() => { this._checkAllValidFields(sFlag) }, 200)
        },
        /**
         * 2레벨 생성 팝오버 타입 Select Change
         * @param {sap.m.Select$ChangeEvent} oEvent
         */
        on2LvSelectChange: function (oEvent) {
            const oModel = this._p2LvDialog.getModel('batch2LvModel');
            const oData = oModel.getData();
            const oUiModel = this.getView().getModel('uiModel');
            oUiModel.setProperty('/hasPendingChanges', false);
            oModel.setData({
                job_name: oData.job_name,
                sort_order: oData.sort_order
            })
            this._setValueStateClear();
        },

        /**
         * 1레벨 생성 , 수정 팝업 유효성 검사 LiveChange 이벤트함수
         * @param {Object} oEvent 이벤트 객체
         * @param {String} sFlag 'Level1', 'Level2'
         */
        onValidCheckLiveChange: async function (oEvent, sFlag) {
            const oElement = /** @type {Input} */ (oEvent.getSource());
            const sValue = oElement?.getValue();
            const sDateField = oElement.getBinding('dateValue')?.getPath();
            const sField = oElement.getBinding('value')?.getPath()
            // 숫자, 영문 , 언더바 허용 정규식
            const bOnlyNumbers = /^(?=.*[A-Za-z])[A-Za-z0-9_]+$/.test(sValue);

            // 배치 코드 중복 유효성 검사
            if (sField === '/job_name') {
                const aData = this._p1LvDialog.getModel('scheduleModel').getData();
                const bFlag = aData.some(oData => oData.job_name.toUpperCase() === sValue.toUpperCase())
                if (sValue && !bOnlyNumbers) {
                    oElement.setValueState(coreLib.ValueState.Error);
                    oElement.setValueStateText('영문 또는 영문+숫자 조합만 가능합니다. (언더바 포함)');
                }
                else if (bFlag) {
                    oElement.setValueState(coreLib.ValueState.Error);
                    oElement.setValueStateText('중복된 배치코드는 입력할 수 없습니다.');
                } else {
                    oElement.setValueState(coreLib.ValueState.None);
                }
            }
            // 마감일 유효성 검사
            if (sField === '/due_date') {
                // 정규식 정수 0~9로 시작 , 최대 2자리 숫자
                const oRegex = /^[0-9][0-9]{0,1}$/;
                if (sValue === "00") {
                    oElement.setValue('0')
                } else if (oRegex.test(sValue)) {
                    oElement.setValueStateText('');
                    oElement.setValueState(coreLib.ValueState.None);
                } else if (sValue.length > 2) {
                    oElement.setValue(sValue.slice(0, -1))
                } else if (sValue === '') { }
                else {
                    oElement.setValueState(coreLib.ValueState.Error);
                    oElement.setValueStateText('숫자만 입력가능합니다.');
                    oElement.setValue(sValue.slice(0, -1))
                }
            }
            // DatePicker 유효성 검사 (특정 시간 선택 시)
            if (sDateField === '/date') {
                const oPattern = /^\d{4}-\d{2}-\d{2}$/; //  ex ) '2025-10-25'
                const oUiModel = this.getView().getModel('uiModel')
                const oDate = new Date(sValue);
                const [year, month, day] = sValue.split('-').map(Number);
                const isValidDate = oDate.getFullYear() === year &&
                    oDate.getMonth() + 1 === month && oDate.getDate() === day;
                if (!oPattern.test(sValue) && sValue !== '') {
                    oUiModel.setProperty("/dateState", 'Error')
                    oUiModel.setProperty("/dateText", '형식에 맞지 않는 날짜입니다.')
                }
                else if (!isValidDate && sValue !== '') {
                    oUiModel.setProperty("/dateState", 'Error')
                    oUiModel.setProperty("/dateText", '존재하지 않는 날짜입니다.')
                } else {
                    oUiModel.setProperty("/dateState", 'None')
                    oUiModel.setProperty("/dateText", '')
                }
            }

            if (sDateField == '/time') {
                // 'HH:MM:ss' 형식 체크
                const sPattern = /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/;
                const oUiModel = this.getView().getModel('uiModel')
                if (!sPattern.test(sValue) && sValue) {
                    oUiModel.setProperty("/timeState", 'Error');
                } else {
                    oUiModel.setProperty("/timeState", 'None');
                }
            }
            // 2레벨 프래그먼트 유효성 검사를 위한 필드 선언
            const aFields = ['/source', '/procedure_name', '/table_name', '/trsf_table_name'
                , '/api', '/api_parameter', '/trsf_procedure_name'];
            const bField = aFields.some(sValue => sValue === sField); // field 값과 같은 value값이 있는 지 확인
            if (bField) {
                if (sValue && !bOnlyNumbers) {
                    oElement.setValueState(coreLib.ValueState.Error);
                    oElement.setValueStateText('영문 또는 영문+숫자 조합만 가능합니다. (언더바 포함)');
                } else if (sValue && (sField === '/source' || sField === '/table_name')) {
                    this._p2LvDialog.getModel('batch2LvModel').setProperty(sField, sValue);
                    this.onCheckDuplicatedKey(oElement);
                }
                else {
                    oElement.setValueState(coreLib.ValueState.None);
                }
            }
            //저장 버튼 활성화 함수 호출
            this._checkAllValidFields(sFlag);
        },

        /**
         * 주간 즉시 실행 팝오 Input change 메서드
         * @param {*} oEvent 
         */
        onChangeExecutePopover: function (oEvent) {
            const oElement = /** @type {Input} */ (oEvent.getSource());
            const sValue = oElement.getValue();
            const bFlag = !!sValue;  // 입력한 값이 있을 경우 실행 버튼 활성화
            this.getView().getModel('uiModel').setProperty('/popupExecute', bFlag);
        },

        /**
         * 팝업 view , FieldGroupId로 묶인 elements 유효성 검사 후 저장버튼 활성화
         * @param {String} sFlag 'Level1', 'Level2'
         */
        _checkAllValidFields: function (sFlag) {
            // type 이외에 엘리먼트 가져오는 것을 막기위한 배열 선언
            const aAllowedType = ['sap.m.DatePicker', 'sap.m.TimePicker', 'sap.m.Input']
            const aField = sFlag === 'Level1' ? this._p1LvDialog : this._p2LvDialog;   // 1레벨 ,2레벨 프래그먼트 분기처리
            const aFields = aField.getControlsByFieldGroupId('validCheck');
            const aVisibleData = aFields.filter(oData => aAllowedType.some(type => oData.isA(type)) && oData.getVisible() === true);
            // 'validCheck' 그룹ID로 묶인 컨트롤의 valueState, 값 여부 확인 
            const bAllFiled = aVisibleData.every(oControl => {
                let bHasValue = true;
                let bDateHasValue = true;
                let bNoError = true;
                if (oControl.getValue) {
                    bHasValue = !!oControl.getValue().trim();
                }
                if (oControl.getDateValue) {
                    bDateHasValue = !!oControl.getDateValue();
                }
                if (oControl.getValueState) {
                    bNoError = (oControl.getValueState() === "None");
                }
                return bHasValue && bNoError && bDateHasValue;
            })
            this.getView().getModel('uiModel').setProperty('/hasPendingChanges', bAllFiled);
        },
        /**
         *  2레벨 필수 입력 필드 valuestate 초기화 함수
         */
        _setValueStateClear: function () {
            const aFields = this._p2LvDialog.getControlsByFieldGroupId('validCheck');
            const aVisibleData = aFields.filter(oData => ['sap.m.Input'].some(type => oData.isA(type)) && oData.getVisible() === true);
            aVisibleData.forEach(oElement => {
                oElement.setValueState(coreLib.ValueState.None);
                oElement.setValueStateText('');
            })
        },

        /**
         * 팝오버 및 Fragment 닫기
         * @param {Event} oEvent 
         * @param {String} sPopover 
         */
        onPopoverClose: function (oEvent, sPopover) {
            const oV4Model = this.getOwnerComponent().getModel('cm');

            if (oV4Model.hasPendingChanges()) {
                oV4Model.resetChanges();
            }
            if (sPopover === 'Log') {   // 로그 상세
                this._oLogDialog.close();
            } else if (sPopover === 'Level1') { // 배치 생성
                this._p1LvDialog.close();
            } else if (sPopover === 'Level2') {
                this._p2LvDialog.close();
            } else if (sPopover === 'execute') {
                this._pExecuteDialog.close();
            }
        },

        /**
         * DatePicker 변경 이벤트
         * @param {Event} oEvent 
         */
        onChangeDate: async function (oEvent) {
            // 마감 버튼 텍스트 변경을 위한 month 값 저장
            const oSource = /** @type {DatePicker} */ (oEvent.getSource());
            const dValue = oSource.getDateValue();
            const iYear = dValue.getFullYear();
            const iMonth = dValue.getMonth() + 1;
            this.getView().getModel("searchModel").setProperty("/month", iMonth);
            // 테이블 바인딩
            await this._bindTable();
            //  마감 버튼 상태 변경
            try {
                // 올해 중 월이 같은 데이터 또는 작년(tag Y) 데이터
                const aSearchData = this.getView().getModel("searchModel");
                const aVersionData = this.getView().getModel("verModel").getData();
                const aSearchVersion = aVersionData.filter(oData => oData.year == iYear && (oData.month == iMonth || oData.year == (new Date().getFullYear() - 1)));

                // 마감 버튼 활성화 여부 제어 ( tag가 N만 있을 때 활성화 + 현재월이 N 이더라도 전월일 경우만 활성화) 
                aSearchData.setProperty("/enableExecute", (aSearchVersion.length === 1 && aSearchVersion[0]?.tag === "N" && aSearchVersion[0].month === String(iMonth - 1)));

                // 모든 월간 데이터의 success_yn이 true인 경우 활성화
                const aTableData = this.getView().getModel("tableModel").getData();
                const bExecuteFlag = aTableData.find(oData => oData.period === "monthly" && oData.log_detail?.success_yn !== true) ? false : true;
                aSearchData.setProperty("/enableConfirm", (aSearchVersion.find(oData => oData.tag === "P") && bExecuteFlag) ? true : false); // tag가 P일 때
                aSearchData.setProperty("/enableCancel", aSearchVersion.find(oData => oData.tag === "C") ? true : false);  // tag가 C일 때
            } catch (error) {
                console.error(error)
            }
        },

        /**
         * 드래그앤드롭 sort_order 순서 변경
         * @param {Event} oEvent 
         * @param {String} sFlag Edit, Save, Cancel// tag가 N만 있을 때 활성화
         * @returns 
         */
        onChangeSort: async function (oEvent, sFlag) {
            const oTable = this.byId("batchTable");
            const uiModel = this.getView().getModel('uiModel');
            if (sFlag === "Edit") { // 수정
                uiModel.setProperty('/tableVisibleButton', true);

                //테이블 드래그앤 드랍 객체 설정
                if (oTable) {
                    this.oDragDropConfig = new DragDropInfo({
                        sourceAggregation: "rows",
                        targetAggregation: "rows",
                        dragStart: this._dragStart.bind(this),
                        drop: this._dragEnd.bind(this),
                        dropPosition: "Between",
                    });
                    oTable.addDragDropConfig(this.oDragDropConfig);
                    oTable.clearSelection();
                    MessageToast.show('행을 드래그하여 \n 순서를 변경해주세요.');
                }
            } else if (sFlag === "Save") {  // 저장
                const isConfirm = await Modules.messageBoxConfirm('information', '정렬 순서를 변경하시겠습니까?', '정렬 순서 변경');
                if (!isConfirm) return;

                const oV4Model = this.getOwnerComponent().getModel('cm');
                oV4Model.submitBatch('UpdateSort').then(async () => {
                    const bChanges = oV4Model.hasPendingChanges("UpdateSort");
                    if (!bChanges) {
                        // 테이블 새로고침
                        this.onRefresh();
                        MessageToast.show('정렬 순서 저장에 성공했습니다.');
                    } else {
                        // PendingChanges 초기화
                        oV4Model.resetChanges("UpdateSort");
                        MessageToast.show('정렬 순서 저장에 실패했습니다.');
                    }
                })
                oTable.removeDragDropConfig(this.oDragDropConfig);
            } else if (sFlag === "Cancel") {    // 취소
                uiModel.setProperty('/tableVisibleButton', false);  // 순서정렬 관련 버튼 visible 제어
                uiModel.setProperty('/tableDeletedButton', false);  //삭제버튼 enable
                if (this.oDragDropConfig) {
                    oTable.removeDragDropConfig(this.oDragDropConfig);
                    this.oDragDropConfig.destroy();
                    this.oDragDropConfig = null;
                    // 테이블 새로고침
                    this.onRefresh();
                    MessageToast.show('순서 변경을 취소합니다.');
                }
            }
        },

        _dragStart: function (oEvent) {
            let oParentData;
            const oDraggedRow = oEvent.getParameter('dragSession').getDragControl();
            const oCtx = oDraggedRow.getBindingContext('tableModel');
            const oData = oCtx.getObject();
            if (!oData.batch_detail) {
                //2레벨 드래그앤드롭 시 1레벨의 데이터 필터
                const aTableModel = this.getView().getModel('tableModel').getData();
                const aData = aTableModel.filter(oCtx => { return oCtx.job_name === oData.job_name });
                oParentData = aData[0];
            }
            oEvent.getParameter('dragSession').setComplexData('draggedData', {
                level: oCtx.getPath().split('/').length - 2,
                ctxPath: oCtx.getPath(),
                data: oData,
                parent: oParentData || null,
            })
        },

        /**
         * 테이블 드래그앤 드롭 
         * @param {Event} oEvent -
         */
        _dragEnd: function (oEvent) {
            const oTable = this.byId("batchTable");
            // 드래그한 행 정보
            const oDragSession = oEvent.getParameters()['dragSession'];
            const oDraggedRow = oDragSession.getDragControl();
            const oDroppedRow = oDragSession.getDropControl();
            const oDraggedData = oEvent.getParameters()['dragSession'].getComplexData("draggedData")
            const sDropPosition = oEvent.getParameters()['dropPosition'];
            const sDraggedPath = oDraggedRow.getBindingContext('tableModel').getPath();
            const sDroppedPath = oDroppedRow.getBindingContext('tableModel').getPath();
            const oDroppedData = oDroppedRow.getBindingContext('tableModel').getObject();
            // drop한 path의 위치에 따른 아래 위 노드들의 정보 불러오는 함수
            const { sNextPath, sDropJobName, sDragJobName } = this._findInfoBetweenNodes(sDropPosition, sDroppedPath, sDraggedPath)
            // 드래그한 노드가 2레벨일때 부모가 다르면 return
            if (oDraggedData.level === 2) {
                if (sDropJobName !== sDragJobName) {
                    MessageToast.show('같은 그룹의 항목끼리만 \n 이동할 수 있습니다.');
                    return;
                }
                // 드래그한 노드가 1레벨일 때 2레벨로 들어가면 return
            } else {
                if (!oDroppedData.batch_detail) {
                    MessageToast.show('상위 배치 스케줄은 \n하위 배치로 이동할 수 없습니다.');
                    return;
                }
            }

            const oModel = this.getOwnerComponent().getModel('cm');
            // 1레벨 데이터  재정렬된 행 순으로 sort_order 재설정
            if (oDraggedData.level === 0) {
                // 드랍한 행 정보
                const iDroppedIndex = oDroppedRow.getIndex();
                // 행이 삽입될 index
                const iNewIndex = (sDropPosition === "After") ? iDroppedIndex + 1 : iDroppedIndex;
                // 삽입한 행의 sort_order 설정
                oDraggedRow.getBindingContext('tableModel').setProperty("sort_order", iNewIndex + 0.5);
                // sort_order 오름차순으로 재정렬
                const oSortColumn = oTable.getColumns().find(oColumn => oColumn.getSortProperty() === "sort_order");
                oTable.sort(oSortColumn);

                const aBindingContexts = oTable.getBinding("rows").getContexts();
                aBindingContexts.forEach((oContext, index) => {
                    const oBindingObject = oContext.getObject();
                    // // sort_order가 변경되었을 때만 수정 요청 생성
                    if (oBindingObject.sort_order !== index + 1) {
                        const oUpdateContext = oModel.bindContext(`/Interface_schedule('${oBindingObject.job_name}')`, null, { $$updateGroupId: "UpdateSort" });
                        oUpdateContext.getBoundContext().setProperty("sort_order", String(index + 1));
                        // 요청 생성 시 uiModel Update
                        this.getView().getModel("uiModel").setProperty("/hasPendingChanges", true);
                    }
                    // index 재설정
                    oContext.setProperty("sort_order", index + 1);
                })
            } else {
                // 2레벨 데이터 순서 정렬
                const oDraggedContext = oDraggedRow.getBindingContext('tableModel');
                const sParenthPath = sDraggedPath.substring(0, sNextPath.lastIndexOf("/"));

                const iDroppedChildIndex = parseInt(sNextPath.split('/').pop(), 10);
                const iDraggedChildIndex = parseInt(sDraggedPath.split('/').pop(), 10);

                const oTableModel = oDraggedContext.getModel('tableModel');

                const aChildGroup = oDraggedData.parent.batch_detail;
                const [movedItem] = aChildGroup.splice(iDraggedChildIndex, 1);
                aChildGroup.splice(iDroppedChildIndex, 0, movedItem);
                // treeTable에 바인딩된 tableModel 모델 구성
                oTableModel.setProperty(sParenthPath, aChildGroup);

                let sortCounter = 0;
                for (let i = 0; i < aChildGroup.length; i++) {
                    const child = aChildGroup[i];
                    const sPath = `/interface_master(if_step='${child.if_step}',source='${child.source}',table_name='${child.table_name}')`
                    const oChildCtx = oModel.bindContext(sPath, null, { $$updateGroupId: "UpdateSort" });
                    // RCV 데이터 sort_order 수정
                    if (child.if_step === 'RCV') {
                        sortCounter++;
                        oChildCtx.getBoundContext().setProperty('sort_order', sortCounter);
                        // TRSF 데이터 sort_order 수정 (RCV sort_order + 1 값)
                        const sTRSFPath = `/interface_master(if_step='TRSF',source='${child.table_name}',table_name='${child.trsf_table_name}')`
                        const oTRSFBinding = oModel.bindContext(sTRSFPath, null, { $$updateGroupId: "UpdateSort" });
                        oTRSFBinding.getBoundContext().setProperty('sort_order', sortCounter + 1);
                    } else if (child.if_step === 'CODE') {
                        sortCounter++
                        oChildCtx.getBoundContext().setProperty('sort_order', sortCounter);
                    }
                }
                this.getView().getModel("uiModel").setProperty("/hasPendingChanges", true);
            }
            this.getView().getModel('tableModel').refresh(true);

            setTimeout(function () {
                oTable.invalidate("rows");
            }, 1);
        },
        /**
         * 드롭한 위치에 놓인 아래, 위 노드 사이에 정보 추출
         * @param {String} position  "Before" || "After"
         * @param {String} sDroppedPath 드랍한 위치의 path
         * @param {String} sDraggedPath 드래그한 위치의 path
         * @returns 
         */
        _findInfoBetweenNodes: function (position, sDroppedPath, sDraggedPath) {
            const aTableData = this.byId('batchTable').getBinding('rows').getContexts();
            const iDropIdx = aTableData.findIndex(child => child.getPath() === sDroppedPath);
            const iDragIdx = aTableData.findIndex(child => child.getPath() === sDraggedPath);

            const iPrevIdx = position === "Before" ? iDropIdx - 1 : iDropIdx; // position (After, Before) 어느 값이든 drop한 index의 이전 index
            const iNextIdx = position === "Before" ? iDropIdx : iDropIdx + 1; // 이후 index
            const oPrevContext = aTableData[iPrevIdx] || null;
            const oNextContext = aTableData[iNextIdx] || null;
            const oDragContext = aTableData[iDragIdx] || null;
            const sPrevPath = oPrevContext?.getPath();
            const sNextPath = oNextContext?.getPath();
            const sDragPath = oDragContext?.getPath();

            const sDropJobName = this.getView().getModel('tableModel').getProperty(sPrevPath)?.job_name; // 드랍한 곳에 job_name (부모 key)
            const sDragJobName = this.getView().getModel('tableModel').getProperty(sDragPath)?.job_name; // 드래그한 곳에 job_name (부모 key)

            return {
                sPrevPath, sNextPath, sDropJobName, sDragJobName
            }
        },

        /**
        * View '상태' 값 <Link>, <Text> visible, text 제어 포매터
        * @param {Object} oBatchDetail 테이블의 바인딩되어 있는 Row의 batch_detail 값
        * @param {Object} oLogDetail  테이블의 바인딩되어 있는 Row의 log_detail 값
        * @param {String} mode  'linkVisible'(<Link visible>), 'text'(<Text text>), 'textVisible'(<Text visible>)
        * @returns 
        */
        handleVisibleForStatus: function (oBatchDetail, oLogDetail, mode) {
            const isTrue = v => v === true || v === "true";
            const isFalse = v => v === false || v === "false";

            // log_detail 이 빈값이 아니고 success_yn = false 일 때 -> text = 실패, <link> = visible = true
            // log_detail이 빈값이면 '예정' 
            const getSuccessValue = (detail) => {
                if (!detail) return null;
                return detail.log_detail?.success_yn ?? detail.success_yn ?? null;
            }

            const logVal = getSuccessValue(oLogDetail);
            const batchVal = getSuccessValue(oBatchDetail);
            const finalVal = logVal ?? batchVal;
            // view에서 넘겨주는 파라미터 별 분기처리 실행 함수 객체
            const handlers = {
                text: () => {  // <Text text=''>
                    if (finalVal === null) return '예정';
                    return isTrue(finalVal) ? '성공' : '실패'
                },
                linkVisible: () => {   // <Link visible=''>
                    if (finalVal === null) return false;
                    return isFalse(finalVal);
                },
                textVisible: () => { // <Text visible=''>
                    if (finalVal === null) return true;
                    return isTrue(finalVal);
                },
            }
            const handler = handlers[mode];
            return handler ? handler() : null;
        },

        /**
         * view '실행(예정) 시간' 포매터 (1레벨 -> log_detail 의 createAt 값 -> 없으면 next_run_at
         *                                2레벨 -> log_detail 의 createAt 값 ->  없으면 빈값)
         * @param {*} batchDetail 
         * @param {*} logDetail 
         * @param {*} nextRunAt 
         * @returns 
         */
        onFormatExecuteTime: function (batchDetail, logDetail, nextRunAt) {
            const oDateForamt = DateFormat.getDateTimeInstance({ pattern: 'yyyy-MM-dd HH:mm:ss' });
            const hasLog = logDetail && logDetail.createdAt;
            const createdAt = hasLog ? oDateForamt.format(new Date(logDetail.createdAt)) : '';

            // 로그가 존재할 때는 createdAt
            if (hasLog) {
                return createdAt;
            } else {
                // 선택된 마감연월과 next_run_at의 연월
                const dYearMonth = this.getView().getModel("searchModel").getProperty("/yearMonth");
                const iSearchYear = dYearMonth.getFullYear();
                const iSearchMonth = dYearMonth.getMonth() + 1;

                const dNextRunAt = new Date(nextRunAt);
                const iNextRunYear = dNextRunAt.getFullYear();
                const iNextRunMonth = dNextRunAt.getMonth() + 1;

                // batchDetail이 존재하고, 선택된 마감연월과 next_run_at의 연월이 같은 경우
                if (Array.isArray(batchDetail) && (iSearchYear === iNextRunYear && iSearchMonth === iNextRunMonth)) {
                    return nextRunAt;
                } else {
                    return "";
                };
            };
        }
    });
});