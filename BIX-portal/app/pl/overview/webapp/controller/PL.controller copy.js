sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/ui/core/EventBus",
    "bix/common/library/customDialog/OrgSingleSelect",
    'sap/m/Panel',
    "sap/ui/integration/widgets/Card",
    "bix/common/library/control/Modules",
    "sap/ui/core/library",
], function (Controller, MessageToast, EventBus, OrgSingleSelect, Panel, Card, Modules, coreLib) {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.DatePicker} DatePicker
     * @typedef {sap.m.Input} Input
     */
    return Controller.extend("bix.pl.overview.controller.PL", {
        /**
         * EventBus Instance
         */
        _oEventBus: EventBus.getInstance(),

        /**
         * 최초 라우팅 여부
         */
        _bInit: true,

        onInit: function () {
            const oRouteActual = this.getOwnerComponent().getRouter().getRoute("RouteActual");
            oRouteActual.attachPatternMatched(this.onMyRoutePatternMatched, this);

            const oRoutePlan = this.getOwnerComponent().getRouter().getRoute("RoutePlan");
            oRoutePlan.attachPatternMatched(this.onMyRoutePatternMatched, this);

            // 해시 모델을 기준으로 PL Card 설정
            this._oEventBus.subscribe("pl", "page", this._setCard, this);
            this._oEventBus.subscribe("pl", "selectMasterTable", this._setCard, this);
        },

        onMyRoutePatternMatched: async function () {

        },

        onAfterRendering: function () {
            let oSegmentedButton = this.byId("plTypeButton");
            let oSelectedButton = oSegmentedButton.getItems().find(oButton => oButton.getId() === oSegmentedButton.getSelectedItem());

            // 최초 구동시에만 처리 되도록
            if (this._bInit) {
                this._bInit = false;
                oSegmentedButton.fireSelectionChange({
                    item: oSelectedButton
                });
            }

            // DatePicker Change Event 강제 실행
            let oDatePicker = this.byId("datePicker");
            oDatePicker.fireChange({ init: true });
        },

        onExpandAI() {
            this._oEventBus.publish("splitter", "chatbot");
        },

        onExpandMemo() {
            this._oEventBus.publish("splitter", "memo");
        },

        /**
         * 차트 <-> 테이블 뷰 전환
         * @param {sap.ui.base.Event} oEvent 
         * @param {String} sFlag 구분자
         */
        onSwitchPL: function (oEvent, sFlag) {
            if (sFlag) {
                this.getOwnerComponent().getModel("hashModel").setProperty("/pageView", sFlag);
                this._oEventBus.publish("pl", "setHashModel", { system: true });
            }
        },

        /**
         * Actual <-> Plan PL SegmentedButton 버튼 변경 이벤트
         */
        onSelectionChange: function (oEvent) {
            let oParameters = oEvent.getParameters();
            let oItem = oParameters["item"];
            let sKey = oItem.getKey();

            // 변경된 plType을 모델에 저장
            let oHashModel = this.getOwnerComponent().getModel("hashModel");
            oHashModel.setProperty("/page", sKey);

            this._oEventBus.publish("pl", "page");

            // Shell Icon 변경 요청
            this._oEventBus.publish("mainApp", "topIcon", {
                key: sKey
            });
        },

        /**
         * PL 엑셀 다운로드
         */
        onExcelDownload: async function (oEvent) {
            // 검색 조건 반환
            // 새로운 검색 조건이 같은 경우 return
            let oData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            // let aKeys = Object.keys(oData);
            // let isDiff = aKeys.find(sKey => oData[sKey] !== this._oSearchData[sKey]);
            // if (!isDiff) return;

            // Select모델 다시 설정
            // await this._setModel();

            // detailSelect 해시에 따른 Select 선택
            // let oSelect = this.byId("detailSelect");
            // let aHash = Modules.getHashArray();
            // let sDetailKey = aHash?.[4];
            // if (sDetailKey) {   // 해시가 있는 경우 Select 설정
            //     oSelect.setSelectedKey(sDetailKey);
            // } else {    // 없는 경우 첫 번째 Select 항목 선택
            //     let oFirstDetailKey = this.getView().getModel("selectModel").getProperty("/0/sub_key");
            //     oSelect.setSelectedKey(oFirstDetailKey);
            // }

            // 새로운 검색 조건 저장
            // this._oSearchData = oData;

            // 검색 파라미터
            // this._setBusy(true);

            let dYearMonth = new Date(oData.yearMonth);
            let iYear = dYearMonth.getFullYear();
            let sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");

            const oBtn = oEvent.getSource();
            MessageToast.show("엑셀 다운로드 중 입니다!")
            oBtn?.setBusy(true);

            // 데이터 반환
            const oPlModel = this.getOwnerComponent().getModel("pl");
            const oPlBindingContext = oPlModel.bindContext(`/get_pl_excel(year='${iYear}',month='${sMonth}')`);

            // Excel Workbook 생성
            const workbook = new ExcelJS.Workbook();

            try {
                let oObject = await oPlBindingContext.requestObject()
                const sFileName = (window.location.hostname).includes('dev') || (window.location.hostname).includes('workspaces') ? 'DEV_BIX_raw_data.xlsx' : 'BIX_raw_data.xlsx'

                Modules.rowExcelDownload(oObject.value[0], sFileName);
                // await Promise.all([
                //     oPlBindingContext.requestObject()
                // ]).then(function (aResult) {
                //     //excel download 데이터 및 파일 네임 넘김.
                //     Modules.rowExcelDownload(aResult[0].value[0], `BIX_raw_data.xlsx`);
                // }.bind(this));

                MessageToast.show("엑셀 다운로드 완료 되었습니다")
                oBtn?.setBusy(false);
            } catch (error) {
                MessageToast.show("엑셀 다운로드에 실패하였습니다.");
                oBtn?.setBusy(false);
            }

            // this._setBusy(false);
        },

        /**
         * 검색 조건 변경 이벤트
         * @param {Event} oEvent 
         */
        onChangeDate: function (oEvent) {
            let oDatePicker = /** @type {DatePicker} */ (oEvent.getSource());

            // 값 유효성 검사
            let isValidValue = oDatePicker.isValidValue();
            let dDateValue = oDatePicker.getDateValue();

            // 값이 유효하지 않을 때
            if (!isValidValue || !dDateValue) {
                // 최소, 최대 날짜
                let dValue = new Date(oDatePicker.getValue());
                let dMinDate = /** @type {Date} */ (oDatePicker.getMinDate());
                let dMaxDate =  /** @type {Date} */ (oDatePicker.getMaxDate());

                if (dValue < dMinDate) {    // 입력한 날짜가 minDate보다 이전일 때
                    oDatePicker.setValueStateText(`가능한 최소 날짜는 ${dMinDate.getFullYear()}년 ${dMinDate.getMonth() + 1}월입니다.`);
                } else if (dValue > dMaxDate) { // 입력한 날짜가 maxDate보다 이후일 때
                    oDatePicker.setValueStateText(`가능한 최대 날짜는 ${dMaxDate.getFullYear()}년 ${dMaxDate.getMonth() + 1}월입니다.`);
                }

                oDatePicker.setValueState(coreLib.ValueState.Error);
                return;
            }

            // 날짜가 유효한 값일 때
            const oVerData = this.getOwnerComponent().getModel("verModel").getData();
            const oVerP = oVerData.find(oData => oData.tag === "P");
            const oVerC = oVerData.find(oData => oData.tag === "C");

            // DatePicker min, maxDate 설정
            if (!!oVerP) {
                oDatePicker.setMaxDate(new Date(oVerP.year, oVerP.month - 1));
            } else {
                oDatePicker.setMaxDate(new Date(oVerC.year, oVerC.month - 1));
            }
            // minDate는 C 기준 작년 12월
            oDatePicker.setMinDate(new Date(Number(oVerC.year - 1), 11));

            // P 버전이 C 버전보다 1개월 이후일 때 (사용자가 관리자일 때) DatePicker ValueState 설정
            if (new Date(oVerP?.year, oVerP?.month)?.getTime() === new Date(oVerC.year, Number(oVerC.month) + 1).getTime()) {
                oDatePicker.setValueState(coreLib.ValueState.Warning);

                const iMaxMonth = Number(oVerP.month);
                if (iMaxMonth === 1) {  // P인 데이터가 1월인 경우에만 연도를 추가로 표시
                    oDatePicker.setValueStateText(`${Number(oVerP.year)}년 ${iMaxMonth}월 신규 월마감 데이터 확인`);
                } else {
                    oDatePicker.setValueStateText(`${iMaxMonth}월 신규 월마감 데이터 확인`);
                }
                // ValueStateMessage 보이도록 설정
                oDatePicker.openValueStateMessage();
            }

            // 검색 조건 변경 EventBus Publish
            let oSearchData = this.getOwnerComponent().getModel("searchModel").getData();
            // let oEventData = {
            //     year: oSearchData.yearMonth.getFullYear(),
            //     month: String(oSearchData.yearMonth.getMonth() + 1).padStart(2, "0"),
            //     orgId: oSearchData.orgId,
            // }

            // 초기 차트 데이터용 세션 업데이트
            let oSessionData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            oSessionData.yearMonth = new Date(oSearchData.yearMonth);
            sessionStorage.setItem("initSearchModel", JSON.stringify(oSessionData));

            // 검색 이벤트버스 실행
            if (!oEvent.getParameter("init")) {
                this._oEventBus.publish("pl", "search");
            }
        },

        /**
         * 조직 선택 Suggestion 선택 시
         * @param {Event} oEvent 
         */
        onOrgSingleChange: function (oEvent) {
            let oSource = /** @type {Input} */ (oEvent.getSource());
            let sValue = oEvent.getParameters()["value"];
            let aItems = oSource.getSuggestionItems();
            let oSelectedItem = aItems.find(oItem => oItem.getText() === sValue);

            // 조직 데이터 중 입력한 조직 유효성 검사
            if (!oSelectedItem) {
                oSource.setValueState(coreLib.ValueState.Error);
            } else {
                oSource.setValueState(coreLib.ValueState.None);

                // 선택한 조직의 id
                let sOrgId = oSelectedItem.getKey();

                // 검색 EventBus Publish
                let oSearchData = this.getOwnerComponent().getModel("searchModel").getData();
                // let oEventData = {
                //     year: oSearchData.yearMonth.getFullYear(),
                //     month: String(oSearchData.yearMonth.getMonth() + 1).padStart(2, "0"),
                //     orgId: sOrgId,
                //     orgType: oSearchData.orgType,
                //     org_level: oSearchData.org_level
                // }

                // 초기 차트 데이터용 세션 업데이트
                sessionStorage.setItem("initSearchModel",
                    JSON.stringify({
                        yearMonth: new Date(oSearchData.yearMonth),
                        orgId: sOrgId,
                        org_tp: oSearchData.org_tp,
                        orgType: oSearchData.orgType,
                        org_level: oSearchData.org_level
                    })
                )

                // 해시모델 변경 및 해시 변경
                let oHashModel = this.getOwnerComponent().getModel("hashModel");
                oHashModel.setProperty("/orgId", sOrgId);
                this._oEventBus.publish("pl", "setHashModel", { org_id: oSearchData.sOrgId, system: true });

                // 검색 이벤트버스 실행
                this._oEventBus.publish("pl", "search");
            }
        },

        /**
         * 매출조직명 Dialog Open
         * @param {Event} oEvent yearMonth
         */
        onOrgSingleSelectDialogOpen: async function (oEvent) {
            let oSource = oEvent.getSource();

            this._oOrgSingleSelectDialog = new OrgSingleSelect({
                fragmentController: this,
                bindingSource: oSource,
                afterSave: function () {
                    let oSearchData = this.getOwnerComponent().getModel("searchModel").getData();
                    let oEventData = {
                        year: oSearchData.yearMonth.getFullYear(),
                        month: String(oSearchData.yearMonth.getMonth() + 1).padStart(2, "0"),
                        orgId: oSearchData.orgId,
                        org_level: oSearchData.org_level
                    }

                    // 초기 차트 데이터용 세션 업데이트
                    sessionStorage.setItem("initSearchModel",
                        JSON.stringify({
                            yearMonth: new Date(oSearchData.yearMonth),
                            orgId: oSearchData.orgId,
                            org_tp: oSearchData.org_tp,
                            orgType: oSearchData.orgType,
                            org_level: oSearchData.org_level
                        })
                    )

                    //sgaDetailTable ai관련 orgId 초기화
                    sessionStorage.setItem("aiModel",
                        JSON.stringify({
                            orgId: "",
                            type: "",
                            org_level: ""
                        })
                    )

                    // 해시모델의 조직ID 변경
                    let oHashModel = this.getOwnerComponent().getModel("hashModel");
                    oHashModel.setProperty("/orgId", oSearchData.orgId);

                    // 변경된 해시모델을 기준으로 해시 변경
                    this._oEventBus.publish("pl", "setHashModel", { org_id: oSearchData.orgId, system: true });

                    // EventBus Publish
                    this._oEventBus.publish("pl", "search");
                }.bind(this),
            });

            this._oOrgSingleSelectDialog.open();
        },

        /**
         * 카드 설정
         */
        _setCard: async function () {
            let oData = this.getOwnerComponent().getModel("hashModel").getData();
            let sUrl = `/pl_content_view(page_path='${oData.page}',position='master',grid_layout_info='${oData.pageView}',detail_path='${oData.page}',detail_info=null)/Set`;

            let oModel = this.getOwnerComponent().getModel('cm');

            const oBinding = oModel.bindContext(sUrl);
            let oRequest = await oBinding.requestObject();
            let aCardData = oRequest.value;

            if (aCardData.length < 1) {
                MessageToast.show("아직 구성되지 않은 \n메뉴입니다.");
                return;
            }

            this._cardSetting1(aCardData[0]);
            this._cardSetting2(aCardData[1]);
        },

        _cardSetting1: function (oData) {
            let oCard = this.byId("plCard");
            let sManifest = `../bix/card/${oData.card_info}/manifest.json`;

            // 카드객체에 main app oData 모델 주입
            oCard.attachManifestReady((card) => {
                card.getOwnerComponent().setModel(this.getOwnerComponent().getModel("pl"),"pl");
            });

            oCard.setManifest(sManifest);
        },

        _cardSetting2: function (oData) {
            let oCard = this.byId("oiCard");
            let sManifest = `../bix/card/${oData.card_info}/manifest.json`;

            // 카드객체에 main app oData 모델 주입
            oCard.attachManifestReady((card) => {
                card.getOwnerComponent().setModel(this.getOwnerComponent().getModel("pl"),"pl");
            });

            oCard.setManifest(sManifest);
        },

        _cardSetting: function (oData) {
            let oCard = new Card({
                manifest: `../bix/card/${oData.card_info}/manifest.json`,
                width: "100%",
                height: "100%"
            });

            oCard._oComponent = this.getOwnerComponent();

            // 카드객체에 main app oData 모델 주입
            oCard.attachManifestReady((oEvent) => {
                // oEvent.getSource().onAfterRendering(oEvent.getSource().getOwnerComponent().setModel(this.getOwnerComponent().getModel("pl"), "pl"))
            })

            let oPanel = new Panel({
                expandable: false,
                expanded: true,
                width: "100%",
                busy: true,
                content: oCard
            })

            oPanel.addStyleClass("custom-panel-border custom-panel-no-content-padding");
            // if (index !== aCardData.length - 1) {   // 마지막 카드가 아닐 때만 MarginBottom 적용
            oPanel.addStyleClass("sapUiSmallMarginTop");
            // }
            return oPanel
        }
    });
});
