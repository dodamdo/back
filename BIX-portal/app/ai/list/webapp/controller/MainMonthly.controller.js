sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/EventBus",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/core/routing/HashChanger",
],
    function (
        Controller,
        JSONModel,
        EventBus,
        Filter,
        FilterOperator,
        HashChanger,
    ) {
        "use strict";
        /**
         * @param {typeof sap.ui.core.mvc.Controller} Controller
         * @typedef {sap.ui.base.Event} Event
         * @typedef {sap.m.DatePicker} DatePicker
         */
        return Controller.extend("bix.ai.list.controller.MainMonthly", {
            /**
             *  eventBus 전역 객체 
             */
            _oEventBus: EventBus.getInstance(),

            /**
             *  select 선택시 pdf (busy,enable) ui 제어 flag 변수
             */
            _bPdfLoaded: true,

            /**
             *  eventBus subscribed 된 이후 publish 위한 카드 subscribe 카운트 변수
             */
            _iCardSubs: 0,

            /**
             * 보고서에 사용되는 카드 개수
             */
            _iCardCount: undefined,
            _sCardSet: new Set(),

            onInit: function () {
                const myRoute = this.getOwnerComponent().getRouter().getRoute("MainMonthly");
                myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
            },

            onMyRoutePatternMatched: async function (oEvent) {
                // 해시 설정
                let oArguments = oEvent.getParameters()["arguments"];

                // 모델 설정
                await this._setModel();

                // URL 해시 설정
                this._setHash(oArguments);

                // 첫번째 페이지 고정
                const oCarousel = this.byId("carousel");
                if (oCarousel) {
                    oCarousel.setActivePage(oCarousel.getPages()[0]);
                }

                this._oEventBus.subscribe("aiReport", "newMonthData", this._setChartHeaderModel, this);
                this._oEventBus.subscribe("aiReport", "deselMonthData", this._setChartHeaderModel, this);
                this._oEventBus.subscribe("aiReport", "negoMonthData", this._setChartHeaderModel, this);
                this._oEventBus.subscribe("aiReport", "comMonthData", this._setChartHeaderModel, this);

                this._oEventBus.subscribe("aireport", "isCardSubscribed", this._onCardSubscribed, this);
            },

            onBeforeRendering: function () {
                this._countViewContainCard();
            },

            onAfterRendering: function () {
                if (!this._isSubscribed) {
                    this._oEventBus.subscribe("CardChannel", "CardFullLoad", this._onCardReady, this);
                    this._isSubscribed = true;
                }
            },

            /**
             * 연, 월, 조직ID 해시 설정
             */
            _setHash: function (oArguments) {
                let aOrgData = this.getView().getModel("selectModel").getData();

                // 해시 파라미터
                let sYear = oArguments.year;
                let sMonth = oArguments.month;
                let sOrgId = oArguments.orgId;

                // 파라미터 유효성 검사 (연)
                let dToday = new Date();
                if (!oArguments.year) {  // 해시에 없을 때
                    sYear = dToday.getFullYear();
                } else if (isNaN(new Date(oArguments.year).getFullYear())) {    // 올바른 연도가 아닐 때
                    sYear = dToday.getFullYear();
                } else if (oArguments.year > new Date().getFullYear()) {    // 올해 이후 연도일 때
                    sYear = dToday.getFullYear();
                }

                // 파라미터 유효성 검사 (월)
                if (!oArguments.month) {    // 해시에 없을 때
                    sMonth = dToday.getMonth();
                } else if (!Number.isInteger(Number(oArguments.month))) {    // 정수가 아닐 때
                    sMonth = dToday.getMonth();
                } else if (Number(oArguments.month) < 1 || Number(oArguments.month) > 12) { // 1~12 범위의 수가 아닐 때
                    sMonth = dToday.getMonth();
                } else if (new Date(`${sYear}-${sMonth}`) > new Date()) {  // 연/월이 현재 이후인지 확인
                    sMonth = dToday.getMonth();
                }

                // 파라미터 유효성 검사 (조직ID)
                if (!aOrgData.find(oData => oData.org_id === oArguments.orgId)) {
                    sOrgId = aOrgData.find(oData => !oData.org_parent).org_id;
                }

                // History 덮어쓰기 여부
                let oLastSearchData = JSON.parse(sessionStorage.getItem("aiReport"))
                let bReplace =  // 검색 정보가 변경되거나 해시가 하나라도 없을 때
                    (
                        oArguments.year != oLastSearchData?.year
                        || oArguments.month != oLastSearchData?.month
                        || oArguments.orgId != oLastSearchData?.orgId
                        || !oArguments.year
                        || !oArguments.month
                        || !oArguments.orgId
                    )

                // 선택된 정보로 해시 이동
                if (bReplace) {
                    this.getOwnerComponent().getRouter().navTo("MainMonthly", {
                        year: sYear,
                        month: sMonth,
                        orgId: sOrgId,
                    }, bReplace);

                    // 세션 아이템 설정
                    const oSelectedOrgData = aOrgData.find(oData => oData.org_id === sOrgId);
                    this._setSessionItem(oSelectedOrgData, sYear, sMonth);
                }

                // 처음 또는 선택된 연월이 변경되었을 때만 실행
                let isChanged = false;
                if (!oLastSearchData?.year || new Date(`${oLastSearchData?.year}-${oLastSearchData?.month}`) !== new Date(`${oArguments?.year}-${oArguments?.month}`)) {
                    // uiModel에 연월 설정
                    this.getView().getModel("uiModel").setProperty("/year", sYear);
                    this.getView().getModel("uiModel").setProperty("/month", sMonth);
                    this.getView().getModel("uiModel").setProperty("/date", new Date(`${sYear}-${sMonth}`));

                    isChanged = true;
                }

                // 처음 또는 선택된 조직이 변경되었을 때만 실행
                if (!oLastSearchData?.orgId || (oLastSearchData?.orgId && (oLastSearchData?.orgId != oArguments.orgId))) {
                    // uiModel에 orgId 설정
                    this.getView().getModel("uiModel").setProperty("/orgId", sOrgId);

                    // 선택한 조직으로 Select 설정
                    const oSelect = this.byId("selectOrg");
                    oSelect.setSelectedKey(sOrgId);
                    // let oSelectedItem = oSelect.getItems().find(oItem => oItem.getBindingContext("selectModel").getObject("org_id") === sOrgId);
                    // oSelect.fireChange({
                    //     selectedItem: oSelectedItem
                    // })

                    isChanged = true;
                }

                if (isChanged) {
                    const aSelectData = this.getView().getModel("selectModel").getData();
                    const sPageId = this._extractViewId(sOrgId);
                    this._allSelectUiChange(sPageId);
                    this._oEventBus.publish("aireport", "setBusy");

                    const oSelectData = aSelectData.filter(oData => oData.org_id === sOrgId);

                    const sSelectedView = this.byId(sPageId);
                    const oCarousel = sSelectedView.byId("carousel");
                    const sFirstPageId = oCarousel.getPages()[0].getId()
                    const navCon = this.byId("navCon");

                    // select 선택 시 첫페이지로 이동
                    oCarousel.setActivePage(sFirstPageId);
                    let oPage = this.byId(sPageId);
                    oPage.setVisible(true);
                    navCon.to(oPage);

                    if (oPage) {
                        switch (sPageId) {
                            case "all":
                                {
                                    const { first, second, third } = this._changeApiPath(oSelectData[0], sYear, sMonth);
                                    this._requestData(first, second, third)
                                    this._setSessionItem(oSelectData[0], sYear, sMonth);
                                    break;
                                }
                            case "account":
                                {
                                    const { first, second, third } = this._changeApiPath(oSelectData[0], sYear, sMonth);
                                    this._requestData(first, second, third)
                                    this._setSessionItem(oSelectData[0], sYear, sMonth);
                                    this._oEventBus.publish("aireport", "uiModel", oSelectData[0])
                                    break;
                                }
                            case "delivery":
                                {
                                    const { first, second } = this._changeApiPath(oSelectData[0], sYear, sMonth);
                                    this._requestData(first, second)
                                    this._setSessionItem(oSelectData[0], sYear, sMonth);
                                    this._oEventBus.publish("aireport", "uiModel", oSelectData[0])
                                    break;
                                }
                        }
                    }
                }
            },

            _onCardSubscribed: function (sChannelId, sEventId, oData) {
                this._iCardSubs++;
                if (this._iCardSubs === this.iCardCount && !this._isCardLoaded) {
                    /**
                     *  안전하게 카드가 로딩된 후 (subscribed 후) publish 날릴 수 있게 설정 
                     */
                    const oSelect = this.byId("selectOrg");
                    oSelect.fireChange({
                        selectedItem: oSelect.getSelectedItem()
                    })
                    this._isCardLoaded = true;


                    return;
                }
            },

            _onCardReady: async function (s, i, oData) {
                const pusblishNCardName = oData.cardId.split(".")[2]; // 카드 publish 로 받아온 ID , ex) 'deliveryMonthlyContent2_3'
                this._sCardSet.add(pusblishNCardName); // 중복 제거
                if (this._sCardSet.size === this._iCardCount) {
                    this.getView().getModel("uiModel").setProperty("/bPdfFlag", true)
                    this.getView().getModel("uiModel").setProperty("/busyFlag", false)
                    this._oEventBus.unsubscribe("CardChannel", "CardFullLoad", this._onCardReady, this);
                    this._bPdfLoaded = false;
                    this._sCardSet.clear(); // publish Set 객체 초기화
                    this._iCardCount = 0;  // card 이름 배열 초기화
                }
            },

            /**
             *  select 를 통해서 view를 불러올 때마다 카드 개수 확인하여 카운트
             */
            _countViewContainCard: function (sPageId) {
                let iCardCount = 0;
                const viewId = sPageId || "all";
                const oCurrView = this.byId(viewId).byId("carousel");
                const aCard = oCurrView.findAggregatedObjects(true, function (oControl) {
                    return oControl.isA("sap.ui.integration.widgets.Card");
                });

                this._iCardCount = aCard.length;
            },

            /**
             * 그룹별 나눠서 api 데이터 순차 요청
             * @param {*} firstData 
             * @param {*} secondData 
             * @param {*} ThirdData 
             */
            _requestData: async function (firstData, secondData, ThirdData) {
                const aFirstResult = await this._callApiGroup(firstData);
                this._eventBusToCard(aFirstResult);

                const aSecondResult = await this._callApiGroup(secondData);
                this._eventBusToCard(aSecondResult);

                if (ThirdData) {   // 각 페이지별 api 요청 분기 처리
                    const aThirdResult = await this._callApiGroup(ThirdData);
                    this._eventBusToCard(aThirdResult);
                }
            },

            /**
             * 그룹으로 넘어온 api Path 값 promise all 로 한번에 return
             * @param {*} aApi 
             * @returns 
             */
            _callApiGroup: async function (aApi) {
                const sSelectedOrgId = this.getView().getModel("uiModel").getProperty("/orgId");
                const org_tp = this._extractViewId(sSelectedOrgId);

                const aPromises = aApi.map((obj) => {
                    const skey = Object.keys(obj)[0];
                    const sPath = obj[skey]
                    return this._callApi(sPath).then((oResult => {
                        return {
                            eventId: skey,
                            data: oResult,
                            org_tp: org_tp,
                        }
                    }))
                })
                return Promise.all(aPromises);
            },
            // _callApiGroup: async function (aApi) {
            //     const sSelectedOrgId = this.getView().getModel("uiModel").getProperty("/orgId");
            //     const org_tp = this._extractViewId(sSelectedOrgId);

            //     const aPromises = aApi.map((obj) => {
            //         const skey = Object.keys(obj)[0];
            //         const sPath = obj[skey]
            //         return this._callApi(sPath).then((oResult => {
            //             return {
            //                 eventId: skey,
            //                 data: oResult,
            //                 org_tp: org_tp,
            //             }
            //         }))
            //     })
            //     const result = await Promise.allSettled(aPromises);
            //     const finalResults = [];
            //     const failIdxArr = [];

            //     result.forEach((val, idx) => {
            //         if (val.status === 'fulfilled') {
            //             finalResults.push(val.value)
            //         } else {
            //             failIdxArr.push(idx)
            //         }
            //     })

            //     if (failIdxArr.length > 0) {
            //         const retryPromises = failIdxArr.map((idx) => {
            //             const obj = aApi[idx];
            //             const sKey = Object.keys(obj)[0];
            //             const sPath = obj[sKey]
            //             return this._callApi(sPath).then((oResult => {
            //                 return {
            //                     eventId: sKey,
            //                     data: oResult,
            //                     org_tp: org_tp,
            //                 }
            //             })).catch((oError) => console.error(oError))
            //         })
            //         const retryResults = await Promise.allSettled(retryPromises);
            //         retryResults.forEach((val) => {
            //             if (val.status === 'fulfilled' && val.value) {
            //                 finalResults.push(val.value)
            //             }
            //         })
            //     }
            //     return finalResults;
            // },

            /**
             * 각 그룹 path 값 데이터 요청
             * @param {*} sPath 
             * @returns 
             */
            _callApi: async function (sPath) {
                try {
                    const oPlModel = this.getOwnerComponent().getModel("pl");
                    const oData = await oPlModel.bindContext(sPath).requestObject();
                    return oData.value;
                } catch (oError) {
                    console.error("데이터 로드 실패", sPath, oError);
                    return
                }
            },

            /** 선택된 조직 별 api 요청 path값 가공 함수
             * @param {Object} oData 
             * @param {String} year 
             * @param {String} month 
             * @returns 
             */
            _changeApiPath: function (oData, year, month) {
                function mappingPath(path, extra = '') {
                    month = String(month).padStart(2, '0');
                    let param = `year='${year}',month='${month}',org_id='${oData.org_id}',org_tp='${oData.org_tp}'`
                    if (extra) param += `,${extra}`
                    return `${path}(${param})`
                }

                // 첫번째 페이지 api path
                const aFirstPagePaths = [
                    { deliContent1_2: mappingPath("/get_actual_m_pl_oi") },
                    { deliContent1_3: mappingPath("/get_actual_m_rate_gap_pl_oi") }
                ]

                // 나머지 페이지 api path
                const aRestPagePaths = [
                    { allContent2_1: mappingPath("/get_actual_m_account_sale_pl") },
                    { allContent2_2: mappingPath("/get_actual_m_sale_org_pl") },
                    { allContent3_4: mappingPath("/get_ai_forecast_deal_pipeline") },
                    { allContent3_5: mappingPath("/get_ai_forecast_rodr_pipeline") },
                    { deliContent2_1: mappingPath("/get_actual_m_sale_org_pl") },
                    { deliContent2_2: mappingPath("/get_actual_m_br_org_detail") },
                    { deliContent2_3: mappingPath("/get_actual_m_rohc_org_oi") },
                    { deliContent2_4: mappingPath("/get_actual_m_sga") },
                    { deliContent3_1: mappingPath("/get_ai_forecast_pl") },
                    { deliContent3_3: mappingPath("/get_ai_forecast_m_pl") },
                    { accountContent2_2: mappingPath("/get_actual_m_sale_rodr_org_pl") },
                ]

                // 네 번째 페이지 표 형태 카드 api path
                const aTablePagePath = [
                    { nego: mappingPath("/get_ai_forecast_deal_type_pl", "deal_stage_cd='nego'") },
                    { lost: mappingPath("/get_ai_forecast_deal_type_pl", "deal_stage_cd='lost'") },
                    { new: mappingPath("/get_ai_forecast_deal_type_pl", "deal_stage_cd='new'") },
                    { qualified: mappingPath("/get_ai_forecast_deal_type_pl", "deal_stage_cd='qualified'") },
                    { contract: mappingPath("/get_ai_forecast_deal_type_pl", "deal_stage_cd='contract'") }
                ]

                // Account, 전사 페이지에서만 사용하는 표 형태 카드 분기처리
                const oTopOrgData = this.getView().getModel("selectModel").getData().find(oData => !oData.org_parent);
                if (oData.org_tp === 'account' || (oData.org_tp === 'delivery' && oData.org_id === oTopOrgData.org_id)) {
                    return { first: aFirstPagePaths, second: aRestPagePaths, third: aTablePagePath }
                } else {
                    return { first: aFirstPagePaths, second: aRestPagePaths }
                }
            },

            /**
             * @param {*} oEvent 
             */
            onSelectOrg: function (oEvent) {
                // 선택한 조직 ID
                const oUiData = this.getView().getModel("uiModel").getData();
                const sSelectedKey = oEvent.getParameter("selectedItem").getProperty("key");

                // 현재 URL 해시와 선택한 조직 ID가 다른 경우 라우팅
                let sCurrHash = HashChanger.getInstance().getHash();
                let sOrgId = sCurrHash.split("/")[sCurrHash.split("/").length - 1];
                if (sSelectedKey !== sOrgId) {
                    this.getOwnerComponent().getRouter().navTo("MainMonthly", {
                        year: oUiData.year,
                        month: oUiData.month,
                        orgId: oUiData.orgId,
                    });
                }
            },

            /**
              * DatePicker , Change 이벤트
              * @param {Event} oEvent 
              */
            onDateChange: function (oEvent) {
                let oSource = /** @type {DatePicker} */ (oEvent.getSource());
                const dSelectedValue = oSource.getDateValue();
                const oUiData = this.getView().getModel("uiModel").getData();

                // 현재 URL 해시와 선택한 연/월이 다른 경우 라우팅
                let sCurrHash = HashChanger.getInstance().getHash();
                let sYear = sCurrHash.split("/")[sCurrHash.split("/").length - 3];
                let sMonth = sCurrHash.split("/")[sCurrHash.split("/").length - 2];

                // 마지막 검색 연월과 새로운 검색 연월이 다를 때
                if (sYear !== dSelectedValue.getFullYear() || sMonth !== dSelectedValue.getMonth() + 1) {
                    // uiModel 업데이트
                    this.getView().getModel("uiModel").setProperty("/year", oUiData.date.getFullYear());
                    this.getView().getModel("uiModel").setProperty("/month", oUiData.date.getMonth() + 1);

                    // 라우팅
                    this.getOwnerComponent().getRouter().navTo("MainMonthly", {
                        year: dSelectedValue.getFullYear(),
                        month: dSelectedValue.getMonth() + 1,
                        orgId: oUiData.orgId,
                    });
                }
            },

            /**
             *  각 select, datePicker ui 제어 모듈함수
             */
            _allSelectUiChange: function (sPageId) {
                // 조직 재 선택했을 시 pdf 버튼 ui 제어
                if (!this._bPdfLoaded) {
                    this.getView().getModel("uiModel").setProperty("/bPdfFlag", false)
                    this.getView().getModel("uiModel").setProperty("/busyFlag", true)
                }

                // 조직 재 선택했을 시 해당 view 카드 카운트
                if (this._isCardLoaded) {
                    this._countViewContainCard(sPageId);
                    this._oEventBus.subscribe("CardChannel", "CardFullLoad", this._onCardReady, this);
                }
            },

            /**
             * @param {*} oData  조직 데이터
             * @param {*} year 
             * @param {*} month 
             */
            _setSessionItem: function (oData, year, month) {
                const oSelectModel = this.getView().getModel("selectModel").getData();
                const oTopOrg = oSelectModel.find(oData => !oData.org_parent);

                if (oData.org_id === oTopOrg.org_id) {
                    oData.type = 'all'
                }
                sessionStorage.setItem("aiReport", JSON.stringify({
                    orgId: oData.org_id,
                    type: oData.org_tp,
                    title: oData.org_name,
                    year: year,
                    month: month,
                    org_tp: oData.type || oData.org_tp
                }));

                this._oEventBus.publish("aireport", "infoSet");
            },

            /**
             *  초기 Model 설정
             */
            _setModel: async function () {
                // 세션스토리지 초기화
                sessionStorage.setItem("aiReport", JSON.stringify({}));

                // 저번 달로 MaxDate 설정
                const oToday = new Date();
                const oLastMonth = new Date(oToday.getFullYear(), oToday.getMonth() - 1, 1)
                this.byId("datePicker").setMaxDate(oLastMonth);

                // 날짜, AI리포트 타입 선택 모델
                this.getView().setModel(new JSONModel({
                    bFlag: false,     // 셀렉트 선택 (조직부문)
                    busyFlag: true,  // pdf 버튼 busy flag
                    bPdfFlag: false //, pdf버튼 enable
                }), "uiModel");

                // 보고서 조직 목록
                const filter = new Filter([
                    new Filter("org_parent", FilterOperator.EQ, null),
                    new Filter("org_tag", FilterOperator.EQ, 'C'),
                    new Filter([
                        new Filter([
                            new Filter("org_tp", FilterOperator.EQ, "delivery"),
                            new Filter("org_tp", FilterOperator.EQ, "account")
                        ], false),
                        new Filter("org_level", FilterOperator.EQ, "div")
                    ], true)
                ], false)

                const oModel = this.getOwnerComponent().getModel();
                const oBinding = oModel.bindList("/org_full_level", undefined, undefined, filter)
                await oBinding.requestContexts().then((aContext) => {
                    const aData = aContext.map(ctx => ctx.getObject());
                    this.getView().setModel(new JSONModel(aData), "selectModel");
                })
            },

            _extractViewId: function (sKey) {
                const oSelectModel = this.getView().getModel("selectModel").getData();
                const sTopOrgId = oSelectModel.find(oData => !oData.org_parent)?.['org_id'];

                let viewId;
                const aSelectedData = oSelectModel.filter((data) => data.org_id === sKey);
                const bFlag = aSelectedData.some((data) => data.org_id === sTopOrgId);
                if (bFlag) {
                    viewId = "all"
                } else {
                    if (aSelectedData[0].org_tp === 'account') {
                        viewId = 'account'
                    } else if (aSelectedData[0].org_tp === 'delivery') {
                        viewId = 'delivery'
                    }
                }
                return viewId;
            },

            /**
             *  PDF 다운로드
             */
            onPDF: async function () {
                const sSelectedOrgId = this.getView().getModel("uiModel").getProperty("/orgId");
                const sViewId = this._extractViewId(sSelectedOrgId);
                const sSelectedView = this.byId(sViewId);
                const oCarousel = sSelectedView.byId("carousel");

                const pageId = oCarousel.getPages().map(page => page.getId());
                const currentPageId = oCarousel.getActivePage();
                this.byId(sViewId).byId("carousel").setBusy(true);

                try {
                    const pdf = new window.jspdf.jsPDF({
                        orientation: "portrait",
                        unit: "mm",
                        format: "a4"
                    })

                    for (let i = 0; i < pageId.length; i++) {
                        oCarousel.setActivePage(pageId[i]);

                        await new Promise(res => setTimeout(res, 1000));

                        const currPageDom = sap.ui.getCore().byId(pageId[i]).getDomRef();
                        const canvas = await html2canvas(currPageDom, { scale: 1, useCORS: true })
                        const imgData = canvas.toDataURL("image/png");
                        const imgProps = pdf.getImageProperties(imgData);
                        const pdfWidth = pdf.internal.pageSize.getWidth();
                        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
                        if (i > 0) pdf.addPage();
                        pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
                    }

                    const oSessionData = JSON.parse(sessionStorage.getItem("aiReport"))
                    const sTitle = oSessionData.title;
                    const iYear = oSessionData.year;
                    const sMonth = oSessionData.month;

                    const pdfFileName = iYear + "년" + "\n" + sMonth + "월" + "\n" + sTitle + "\n" + "AI 리포트.pdf"
                    pdf.save(pdfFileName);

                    let activeIdx = pageId.indexOf(currentPageId);
                    if (activeIdx === -1) activeIdx = 0;
                    oCarousel.setActivePage(pageId[activeIdx])
                } catch (e) {
                    console.error("PDF 생성 오류", e)
                }
                this.byId(sViewId).byId("carousel").setBusy(false);
            },

            /**
             * 표 형식 카드 (4페이지) 카드의 헤더 데이터를 구성하기 위한 model
             */
            _setChartHeaderModel: async function (sChannelId, sEventId, oData) {
                switch (sEventId) {
                    case "newMonthData": this.getView().setModel(new JSONModel(oData), "newData")
                        break;
                    case "deselMonthData": this.getView().setModel(new JSONModel(oData), "deselData")
                        break;
                    case "negoMonthData": this.getView().setModel(new JSONModel(oData), "negoData")
                        break;
                    case "comMonthData": this.getView().setModel(new JSONModel(oData), "comData")
                        break;
                }
            },

            /**
             * @param {Array} aData  각 카드로 보낼 데이터를 모은 배열
             */
            _eventBusToCard: function (aData) {
                aData.forEach((oResult) => {
                    this._oEventBus.publish("aireport", oResult.eventId, oResult);
                })
            },
        });
    });
