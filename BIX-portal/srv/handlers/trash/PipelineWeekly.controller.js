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

        return Controller.extend("bix.ai.list.controller.PipelineWeekly", {
            _oEventBus: EventBus.getInstance(),
            _iCardSubs: 0,
            _sCardSet: new Set(),
            _iCardCount: 0,
            _hashFlag: false,
            _isCardLoaded: false,
            _orgCache: new Map(),
            _isModelReady: false,

            onInit: function () {
                const myRoute = this.getOwnerComponent().getRouter().getRoute("PipelineWeekly");
                myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
                this._oEventBus.subscribe("CardWeekChannel", "CardWeekFullLoad", this._onCardReady, this);
                this._oEventBus.subscribe("aireport", "isWeekCardSubscribed", this._onCardSubscribed, this);
            },

            onMyRoutePatternMatched: async function (oEvent) {
                this.oArguments = oEvent.getParameters()["arguments"];

                // 첫 페이지로 초기화
                const oCarousel = this.byId("carousel");
                if (oCarousel) {
                    oCarousel.setActivePage(oCarousel.getPages()[0]);
                }
                
                this.byId("carouselPage")?.scrollTo(0);

                await this._loadOrgMasterData();
                await this._setTopOrgModel();
                await this._setSelectModel();

                const oSelectData = this.getView().getModel("selectModel");
                if (!oSelectData?.getData()?.length) {
                    return;
                }

                this._isModelReady = true;

                if (!this._hashFlag) {
                    this._setHash(this.oArguments);
                }
            },

            _loadOrgMasterData: async function() {
                try {
                    const oModel = this.getOwnerComponent().getModel();
                    const oBinding = oModel.bindList("/org_full_level");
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
                    console.error("조직 마스터 데이터 로드 실패:", error);
                }
            },

            _getOrgInfo: function(sOrgId) {
                return this._orgCache.get(sOrgId) || {
                    org_name: "알 수 없는 조직",
                    org_tp: "all",
                    org_level: "",
                    org_parent: null
                };
            },

            onBeforeRendering: function () {
                this._countViewContainCard();
            },

            _setHash: function (oArguments) {
                if (!this._isModelReady) return;

                const sCurrHash = HashChanger.getInstance().getHash();
                if (!sCurrHash.includes("PipelineWeekly")) return;

                const aDateData = this.getView().getModel("selectModel").getData();
                let oSelectedDate = aDateData.find(oWeek => {
                    const [year, month, weekPart] = oWeek.report_period.split("-");
                    const weekNo = weekPart.substr(1);
                    return year == oArguments.year && month == oArguments.month && weekNo == oArguments.weekNo;
                });

                if (!oSelectedDate) {
                    oSelectedDate = aDateData[0];
                    const [year, month, weekPart] = aDateData[0].report_period.split("-");
                    const weekNo = weekPart.substr(1);
                    
                    this.getOwnerComponent().getRouter().navTo("PipelineWeekly", {
                        year, month, weekNo
                    });
                    return;
                }

                const bCheckMonth = Number(oSelectedDate.report_period.split("-")[1]);
                const sFlag = (bCheckMonth <= 5) ? "상반기" : "하반기";
                
                this.getView().setModel(new JSONModel({
                    selectedKey: oSelectedDate.id,
                    halfYear: sFlag,
                    bPdfFlag: true,
                    weekName: this.onRePortPeriodToKor(oSelectedDate.report_period)
                }), "uiModel");

                const oSelect = this.byId("selectWeek");
                const oSelectedItem = oSelect?.getItems().find(oItem => {
                    const oBindingObject = oItem.getBindingContext("selectModel").getObject();
                    return oBindingObject.report_period === oSelectedDate.report_period;
                });

                if (oSelectedItem) {
                    oSelect.fireChange({ selectedItem: oSelectedItem });
                }
                this._hashFlag = false;
            },

            onChange: function (oEvent) {
                if (!oEvent?.getParameter("selectedItem")) return;

                const sSelectedKey = oEvent.getParameter("selectedItem").getKey();
                const aDateData = this.getView().getModel("selectModel").getData();
                const oSelectedItem = aDateData.find(oData => oData.id == sSelectedKey);

                if (!oSelectedItem) return;

                const oUiModel = this.getView().getModel("uiModel");
                if (oUiModel) {
                    oUiModel.setProperty("/selectedKey", sSelectedKey);
                    oUiModel.setProperty("/weekName", this.onRePortPeriodToKor(oSelectedItem.report_period));
                }

                // URL 동기화 체크
                const [year, month, weekPart] = oSelectedItem.report_period.split("-");
                const weekNo = weekPart.substr(1);
                const sCurrHash = HashChanger.getInstance().getHash().split("/");
                const [, currYear, currMonth, currWeekNo] = sCurrHash;

                if (year !== currYear || month !== currMonth || weekNo !== currWeekNo) {
                    this.getOwnerComponent().getRouter().navTo("PipelineWeekly", {
                        year, month, weekNo
                    });
                    return;
                }

                this._loadReportComponentData(oSelectedItem);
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
                    this._publishComponentDataToCards(aComponentData);
                } catch (error) {
                    console.error("보고서 컴포넌트 데이터 로드 실패:", error);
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

            _publishComponentDataToCards: function(aComponentData) {
                aComponentData.forEach(oComponent => {
                    const oResultData = typeof oComponent.result_data === 'string' 
                        ? JSON.parse(oComponent.result_data) 
                        : oComponent.result_data;
                        
                    this._oEventBus.publish("aiReport", oComponent.component_id, {
                        component_id: oComponent.component_id,
                        page_number: oComponent.page_number,
                        display_order: oComponent.display_order,
                        data: oResultData
                    });
                });
            },

            _setSessionItem: function (oSelectedItem) {
                const oDataModel = this.getView().getModel("topOrgModel").getData();
                const dateRange = this._getWeekDateRange(oSelectedItem.report_period);
                
                sessionStorage.setItem("aiWeekReport", JSON.stringify({
                    org_id: oDataModel.org_id,
                    start_date: dateRange.startDate,
                    end_date: dateRange.endDate,
                    selectedId: oSelectedItem.id
                }));
            },

            _getWeekDateRange: function(reportPeriod) {
                const [year, month, weekPart] = reportPeriod.split("-");
                const week = parseInt(weekPart.substr(1));
                
                const firstDay = new Date(parseInt(year), parseInt(month) - 1, 1);
                const firstMonday = new Date(firstDay);
                const dayOfWeek = firstDay.getDay();
                const daysToMonday = (dayOfWeek === 0 ? 6 : dayOfWeek - 1);
                firstMonday.setDate(firstDay.getDate() - daysToMonday);
                
                const mondayOfWeek = new Date(firstMonday);
                mondayOfWeek.setDate(firstMonday.getDate() + (week - 1) * 7);
                
                const sundayOfWeek = new Date(mondayOfWeek);
                sundayOfWeek.setDate(mondayOfWeek.getDate() + 6);
                
                return {
                    startDate: this._formatDate(mondayOfWeek),
                    endDate: this._formatDate(sundayOfWeek)
                };
            },

            _setTopOrgModel: async function () {
                const andFilter = new Filter([
                    new Filter("org_id", FilterOperator.NE, null),
                    new Filter([
                        new Filter("org_parent", FilterOperator.EQ, null),
                        new Filter("org_parent", FilterOperator.EQ, ''),
                    ], false)
                ], true);

                const oModel = this.getOwnerComponent().getModel();
                const oBinding = oModel.bindList("/org_full_level", undefined, undefined, andFilter);
                const aContext = await oBinding.requestContexts();
                const aData = aContext.map(ctx => ctx.getObject());
                this.getView().setModel(new JSONModel(aData[0]), "topOrgModel");
            },

            onRePortPeriodToKor: function (sValue) {
                if (!sValue) return "";
                const modifiedValue = sValue.match(/^(\d{4})-(\d{2})-W(\d)$/);
                if (modifiedValue) {
                    return parseInt(modifiedValue[2], 10) + "월 " + modifiedValue[3] + "주차";
                }
                return sValue;
            },

            _setSelectModel: async function () {
                try {
                    const oModel = new ODataModel({
                        serviceUrl: "../odata/v4/report/",
                        synchronizationMode: "None",
                        operationMode: "Server"
                    });
                    
                    const andFilter = new Filter([
                        new Filter("report_period", FilterOperator.NE, null),
                        new Filter("type", FilterOperator.EQ, "W")
                    ], true);
                    
                    const oBinding = oModel.bindList("/Execution", undefined, [new Sorter("report_period", true)], andFilter);
                    const aContext = await oBinding.requestContexts();
                    const aData = aContext.map(ctx => ctx.getObject());
                    this.getView().setModel(new JSONModel(aData), "selectModel");
                } catch (error) {
                    console.error("Select 모델 설정 실패:", error);
                }
            },

            _onCardSubscribed: function () {
                this._iCardSubs++;
                
                if (this._iCardSubs === this._iCardCount && !this._isCardLoaded && this._isModelReady) {
                    this._setHash(this.oArguments);
                    this._isCardLoaded = true;
                }
            },

            _onCardReady: function (sChannelId, sEventId, oData) {
                this._sCardSet.add(oData.cardId);
                
                if (this._sCardSet.size === this._iCardCount) {
                    this.getView().getModel("uiModel")?.setProperty("/bPdfFlag", true);
                    this._sCardSet.clear();
                    this._iCardCount = 0;
                }
            },

            _countViewContainCard: function () {
                const aCard = this.getView().findAggregatedObjects(true, oControl => 
                    oControl.isA("sap.ui.integration.widgets.Card")
                );
                this._iCardCount = aCard.length;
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
                            scale: 1.5, useCORS: true, allowTaint: true, logging: false
                        });
                        
                        const imgData = canvas.toDataURL("image/png");
                        const imgProps = pdf.getImageProperties(imgData);
                        const pdfWidth = pdf.internal.pageSize.getWidth();
                        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
                        
                        if (i > 0) pdf.addPage();
                        pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
                    }

                    const sWeekName = this.getView().getModel("uiModel").getProperty("/weekName") || "주간";
                    const sFileName = `${sWeekName}파이프라인 보고서.pdf`;

                    pdf.save(sFileName);
                    oCarousel.setActivePage(pageIds[activeIdx]);
                    MessageToast.show("PDF 다운로드 완료");
                } catch (error) {
                    console.error("PDF 생성 오류:", error);
                    MessageToast.show("PDF 생성 중 오류가 발생했습니다: " + error.message);
                } finally {
                    oCarousel?.setBusy(false);
                }
            },

            _formatDate: function (date) {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            },

            onPageChanged: function (oEvent) {
                const oSelect = this.byId("selectWeek");
                if (oSelect?.getSelectedItem()) {
                    const oData = this.getView().getModel("topOrgModel").getData();
                    const sSelectedKey = oSelect.getSelectedItem().getBindingContext("selectModel").getObject().id;
                    this._oEventBus.publish("aiReport", "dateLoadTable", { exId: sSelectedKey });
                }
            }
        });
    });