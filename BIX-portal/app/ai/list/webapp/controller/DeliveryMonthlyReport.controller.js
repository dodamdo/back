sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/EventBus",
    "sap/ui/core/routing/HashChanger",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/ui/model/Sorter",
    "sap/m/MessageToast"
],
    function (
        Controller,
        JSONModel,
        EventBus,
        HashChanger,
        Filter,
        FilterOperator,
        ODataModel,
        Sorter,
        MessageToast
    ) {
        "use strict";

        return Controller.extend("bix.ai.list.controller.DeliveryMonthlyReport", {
            _oEventBus: EventBus.getInstance(),
            _iCardSubs: 0,
            _sCardSet: new Set(),
            _iCardCount: 0,
            _hashFlag: false,
            _isCardLoaded: false,
            _orgCache: new Map(),

            onInit: function () {
                const myRoute = this.getOwnerComponent().getRouter().getRoute("DeliveryMonthlyReport");
                myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
            },

            onMyRoutePatternMatched: async function (oEvent) {
                this.oArguments = oEvent.getParameters()["arguments"];

                await this._loadOrgMasterData();
                await this._setSelectModel();

                const oSelectData = this.getView().getModel("selectModel");
                if (!oSelectData?.getData()?.length) {
                    return;
                }

                if (!this._hashFlag) {
                    this._setHash(this.oArguments);
                }

                this._setupEventSubscriptions();
            },

            _getIsAll: function () {
                try {
                    const raw = sessionStorage.getItem("aiReportAuth");
                    return raw ? !!JSON.parse(raw).IsAll : false;
                } catch (e) {
                    return false;
                }
            },

            _loadOrgMasterData: async function() {
                try {
                    const oModel = this.getOwnerComponent().getModel();
                    const andFilter = new Filter([
                        new Filter("org_tag", FilterOperator.EQ, 'C'),
                        new Filter([
                            new Filter("org_level", FilterOperator.EQ, "div"),
                            new Filter("org_level", FilterOperator.EQ, "lv1")
                        ], false)
                    ], true);

                    const oBinding = oModel.bindList("/org_full_level", undefined, undefined, andFilter);
                    const aContext = await oBinding.requestContexts();
                    
                    aContext.forEach(ctx => {
                        const oOrgData = ctx.getObject();
                        this._orgCache.set(oOrgData.org_id, {
                            org_name: oOrgData.org_name,
                            org_tp: oOrgData.org_tp,
                            org_level: oOrgData.org_level,
                            org_parent: oOrgData.org_parent
                        });
                    });
                } catch (error) {
                    console.error("딜리버리 조직 데이터 로드 실패:", error);
                }
            },

            _getOrgInfo: function(sOrgId) {
                return this._orgCache.get(sOrgId) || {
                    org_name: "딜리버리 부문",
                    org_tp: "delivery",
                    org_level: "",
                    org_parent: null
                };
            },

            _setupEventSubscriptions: function() {
                const events = ["newMonthData", "deselMonthData", "negoMonthData", "comMonthData"];
                events.forEach(event => {
                    this._oEventBus.subscribe("aiReport", event, this._setChartHeaderModel, this);
                });
                this._oEventBus.subscribe("aireport", "isCardSubscribed", this._onCardSubscribed, this);
                this._oEventBus.subscribe("CardChannel", "CardFullLoad", this._onCardReady, this);
            },

            onBeforeRendering: function () {
                this._countViewContainCard();
            },

            _setSelectModel: async function () {
                try {
                    const oModel = new ODataModel({
                        serviceUrl: "../odata/v4/report/",
                        synchronizationMode: "None",
                        operationMode: "Server"
                    });

                    const bIsAll = this._getIsAll();
                    const sTargetOrgId = this.oArguments?.orgId;
                    
                    const aFilters = [
                        new Filter("report_id", FilterOperator.EQ, "delivery_monthly_report"),
                        new Filter("report_period", FilterOperator.NE, null),
                        new Filter("type", FilterOperator.EQ, "M")
                    ];

                    if (bIsAll) {
                        console.log("딜리버리 보고서: 전체 조직 데이터 조회 (전사 권한)");
                    }
                    else {
                        aFilters.push(new Filter("target_org_id", FilterOperator.EQ, sTargetOrgId));
                        console.log(`딜리버리 보고서: 조직 ${sTargetOrgId}로 필터링`);
                    }
                    
                    const andFilter = new Filter(aFilters, true);
                    const oBinding = oModel.bindList("/Execution", undefined, [new Sorter("report_period", true)], andFilter);
                    const aContext = await oBinding.requestContexts();
                    
                    const aData = aContext.map(ctx => {
                        const oData = ctx.getObject();
                        const [year, month] = oData.report_period?.split("-") || ["2025", "01"];
                        const oOrgInfo = this._getOrgInfo(oData.target_org_id);
                        
                        return {
                            ...oData,
                            org_tp_override: "delivery",
                            display_text: `${year}년 ${parseInt(month, 10)}월 - ${oOrgInfo.org_name}`,
                            org_info: oOrgInfo
                        };
                    });

                    this.getView().setModel(new JSONModel(aData), "selectModel");
                } catch (error) {
                    console.error("딜리버리 Select 모델 설정 실패:", error);
                }
            },

            _setHash: function (oArguments) {
                const sCurrHash = HashChanger.getInstance().getHash();
                if (!sCurrHash.includes("DeliveryMonthlyReport")) return;

                const aSelectData = this.getView().getModel("selectModel").getData();
                let oSelectedItem = aSelectData.find(oItem => {
                    const [year, month] = oItem.report_period.split("-");
                    return year == oArguments.year && 
                           month == oArguments.month && 
                           oItem.target_org_id == oArguments.orgId;
                });

                if (!oSelectedItem) {
                    oSelectedItem = aSelectData[0];
                    if (oSelectedItem) {
                        const [year, month] = oSelectedItem.report_period.split("-");
                        this.getOwnerComponent().getRouter().navTo("DeliveryMonthlyReport", {
                            year, month, orgId: oSelectedItem.target_org_id
                        });
                        return;
                    }
                }

                this.getView().setModel(new JSONModel({
                    selectedKey: oSelectedItem.id,
                    bPdfFlag: true
                }), "uiModel");

                const oSelect = this.byId("selectMonthlyReport");
                const oSelectedSelectItem = oSelect?.getItems().find(oItem => {
                    return oItem.getBindingContext("selectModel").getObject().id === oSelectedItem.id;
                });

                if (oSelectedSelectItem) {
                    oSelect.fireChange({ selectedItem: oSelectedSelectItem });
                }
                this._hashFlag = false;
            },

            onSelectChange: function (oEvent) {
                if (!oEvent?.getParameter("selectedItem")) return;

                const sSelectedKey = oEvent.getParameter("selectedItem").getProperty("key");
                const aSelectData = this.getView().getModel("selectModel").getData();
                const oSelectedItem = aSelectData.find(oItem => oItem.id === sSelectedKey);

                if (!oSelectedItem) return;

                this.getView().getModel("uiModel")?.setProperty("/selectedKey", sSelectedKey);

                // URL 동기화 체크
                const sCurrHash = HashChanger.getInstance().getHash();
                const aHashParts = sCurrHash.split("/");
                
                if (aHashParts.length >= 4) {
                    const [sYear, sMonth, sOrgId] = aHashParts.slice(-3);
                    const [selectedYear, selectedMonth] = oSelectedItem.report_period.split("-");

                    if (sYear !== selectedYear || sMonth !== selectedMonth || sOrgId !== oSelectedItem.target_org_id) {
                        this.getOwnerComponent().getRouter().navTo("DeliveryMonthlyReport", {
                            year: selectedYear,
                            month: selectedMonth,
                            orgId: oSelectedItem.target_org_id
                        });
                        return;
                    }
                }

                this._handleDataLoad(oSelectedItem);
            },

            _handleDataLoad: async function(oSelectedItem) {
                try {
                    // 1단계: DB 데이터 로드 및 세션 저장
                    await this._loadReportComponentData(oSelectedItem);
                    
                    // 2단계: 카드 구독 시간 확보 (DOM 렌더링 + 이벤트 구독)
                    await new Promise(resolve => setTimeout(resolve, 200));
                    
                    // 3단계: 데이터 발행
                    this._publishDataToCards();
                    
                    // 4단계: 세션 기반 처리 트리거
                    await new Promise(resolve => setTimeout(resolve, 50));
                    this._oEventBus.publish("aireport", "infoSet");
                    
                } catch (error) {
                    console.error("딜리버리 보고서 데이터 로드 실패:", error);
                }
            },

            _publishDataToCards: function() {
                const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
                
                Object.keys(oComponentData).forEach(sComponentId => {
                    this._oEventBus.publish("aiReport", sComponentId, {
                        component_id: sComponentId,
                        page_number: oComponentData[sComponentId].page_number,
                        display_order: oComponentData[sComponentId].display_order,
                        data: oComponentData[sComponentId].result_data
                    });
                });
            },

            _loadReportComponentData: async function(oSelectedItem) {
                try {
                    const oModel = new ODataModel({
                        serviceUrl: "../odata/v4/report/",
                        synchronizationMode: "None",
                        operationMode: "Server"
                    });

                    const oBinding = oModel.bindList("/Component_Result", undefined, [
                        new Sorter("page_number", false),
                        new Sorter("display_order", false)
                    ], new Filter("execution_id", FilterOperator.EQ, oSelectedItem.id));
                    
                    const aContext = await oBinding.requestContexts();
                    const aComponentData = aContext.map(ctx => ctx.getObject());
                    
                    this._saveComponentDataToSession(aComponentData, oSelectedItem);
                } catch (error) {
                    console.error("딜리버리 보고서 컴포넌트 데이터 로드 실패:", error);
                    throw error;
                }
            },

            _saveComponentDataToSession: function(aComponentData, oSelectedItem) {
                const oComponentSession = {};
                
                aComponentData.forEach(oComponent => {
                    const oResultData = typeof oComponent.result_data === 'string' 
                        ? JSON.parse(oComponent.result_data) 
                        : oComponent.result_data;
                        
                    oComponentSession[oComponent.component_id] = {
                        execution_id: oComponent.execution_id,
                        component_id: oComponent.component_id,
                        page_number: oComponent.page_number,
                        display_order: oComponent.display_order,
                        result_data: oResultData,
                        loaded_at: new Date().toISOString()
                    };
                });
                
                sessionStorage.setItem("aiReportComponents", JSON.stringify(oComponentSession));
                this._setSessionItem(oSelectedItem);
            },

            _setSessionItem: function (oSelectedItem) {
                const [year, month] = oSelectedItem.report_period?.split("-") || ["2025", "01"];
                const oOrgInfo = this._getOrgInfo(oSelectedItem.target_org_id);

                const oSessionData = {
                    orgId: oSelectedItem.target_org_id,
                    type: oSelectedItem.org_tp_override || "delivery",
                    title: oOrgInfo.org_name,
                    year,
                    month,
                    org_tp: oSelectedItem.org_tp_override || "delivery",
                    selectedId: oSelectedItem.id
                };

                sessionStorage.setItem("aiReport", JSON.stringify(oSessionData));
            },

            _setChartHeaderModel: function (sChannelId, sEventId, oData) {
                const modelMap = {
                    "newMonthData": "newData",
                    "deselMonthData": "deselData", 
                    "negoMonthData": "negoData",
                    "comMonthData": "comData"
                };
                
                if (modelMap[sEventId]) {
                    this.getView().setModel(new JSONModel(oData), modelMap[sEventId]);
                }
            },

            _onCardSubscribed: function () {
                this._iCardSubs++;
                
                if (this._iCardSubs === this._iCardCount && !this._isCardLoaded) {
                    const oSelect = this.byId("selectMonthlyReport");
                    if (oSelect?.getSelectedItem()) {
                        oSelect.fireChange({ selectedItem: oSelect.getSelectedItem() });
                    }
                    this._isCardLoaded = true;
                }
            },

            _onCardReady: function (sChannelId, sEventId, oData) {
                const cardName = oData.cardId.split(".").pop();
                this._sCardSet.add(cardName);
                
                if (this._sCardSet.size === this._iCardCount) {
                    this._oEventBus.unsubscribe("CardChannel", "CardFullLoad", this._onCardReady, this);
                    this._sCardSet.clear();
                    this._iCardCount = 0;
                }
            },

            _countViewContainCard: function () {
                const oCarousel = this.byId("carousel");
                if (oCarousel) {
                    this._iCardCount = oCarousel.findAggregatedObjects(true, oControl => 
                        oControl.isA("sap.ui.integration.widgets.Card")
                    ).length;
                }
            },

            onPDF: async function () {
                try {
                    const oCarousel = this.byId("carousel");
                    if (!oCarousel) {
                        MessageToast.show("캐러셀을 찾을 수 없습니다.");
                        return;
                    }

                    const aPages = oCarousel.getPages();
                    if (!aPages?.length) {
                        MessageToast.show("PDF로 변환할 페이지가 없습니다.");
                        return;
                    }

                    if (typeof html2canvas === 'undefined' || typeof window.jspdf === 'undefined') {
                        throw new Error("PDF 생성에 필요한 라이브러리가 로드되지 않았습니다.");
                    }

                    MessageToast.show("PDF 생성 시작");
                    oCarousel.setBusy(true);

                    const pageIds = aPages.map(page => page.getId());
                    const currentPageId = oCarousel.getActivePage();
                    const activeIdx = Math.max(0, pageIds.indexOf(currentPageId));

                    const pdf = new window.jspdf.jsPDF({
                        orientation: "portrait",
                        unit: "mm",
                        format: "a4"
                    });

                    for (let i = 0; i < pageIds.length; i++) {
                        oCarousel.setActivePage(pageIds[i]);
                        await new Promise(res => setTimeout(res, 500));

                        const currPageDom = sap.ui.getCore().byId(pageIds[i])?.getDomRef();
                        if (!currPageDom) continue;

                        const canvas = await html2canvas(currPageDom, { 
                            scale: 1, useCORS: true, allowTaint: true, logging: false
                        });
                        
                        const imgData = canvas.toDataURL("image/png");
                        const imgProps = pdf.getImageProperties(imgData);
                        const pdfWidth = pdf.internal.pageSize.getWidth();
                        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
                        
                        if (i > 0) pdf.addPage();
                        pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
                    }

                    // 파일명 생성
                    const oSelectData = this.getView().getModel("selectModel").getData();
                    const sSelectedKey = this.getView().getModel("uiModel").getProperty("/selectedKey");
                    const oSelectedItem = oSelectData.find(item => item.id === sSelectedKey);
                    
                    if (oSelectedItem) {
                        const [year, month] = oSelectedItem.report_period.split("-");
                        const oOrgInfo = this._getOrgInfo(oSelectedItem.target_org_id);
                        const sFileName = `${year}년 ${month}월 ${oOrgInfo.org_name} AI 보고서.pdf`;
                        pdf.save(sFileName);
                    }
                    else {
                        pdf.save("Delivery 월마감 보고서.pdf");
                    }

                    oCarousel.setActivePage(pageIds[activeIdx]);
                    MessageToast.show("PDF 다운로드 완료");
                } catch (error) {
                    console.error("PDF 생성 오류:", error);
                    MessageToast.show("PDF 생성 중 오류가 발생했습니다: " + error.message);
                } finally {
                    const oCarousel = this.byId("carousel");
                    if (oCarousel) {
                        oCarousel.setBusy(false);
                    }
                }
            },

            onPageChanged: function (oEvent) {
                if (String(oEvent.getParameter("activePages")) === "3") {
                    const oSessionData = JSON.parse(sessionStorage.getItem("aiReport"));
                    this._oEventBus.publish("aireportTable", "qualified", oSessionData);
                }
            },

            onCancel: function () {
                this.getOwnerComponent().getRouter().navTo("RouteMain");
            }
        });
    });