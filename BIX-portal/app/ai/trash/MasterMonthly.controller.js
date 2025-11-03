sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/EventBus",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/core/routing/HashChanger",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/ui/model/Sorter",
    "sap/m/MessageToast"
],
    function (
        Controller,
        JSONModel,
        EventBus,
        Filter,
        FilterOperator,
        HashChanger,
        ODataModel,
        Sorter,
        MessageToast
    ) {
        "use strict";

        return Controller.extend("bix.ai.list.controller.MasterMonthly", {
            /**
             * eventBus 전역 객체 
             */
            _oEventBus: EventBus.getInstance(),

            /**
             * eventBus subscribed 된 이후 publish 위한 카드 subscribe 카운트 변수
             */
            _iCardSubs: 0,

            /**
             * 보고서에 사용되는 카드 개수
             */
            _iCardCount: undefined,
            _sCardSet: new Set(),

            /**
             * 해시 설정 플래그
             */
            _hashFlag: false,

            /**
             * 카드 로딩 플래그
             */
            _isCardLoaded: false,

            /**
             * 구독 플래그
             */
            _isSubscribed: false,

            /**
             * 조직 정보 캐시
             */
            _orgCache: new Map(),

            /**
             * 현재 활성화된 페이지 ID
             */
            _currentPageId: "all",

            onInit: function () {
                const myRoute = this.getOwnerComponent().getRouter().getRoute("MasterMonthly");
                myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
            },

            onMyRoutePatternMatched: async function (oEvent) {
                this.oArguments = oEvent.getParameters()["arguments"];

                // 조직 정보를 먼저 로드
                await this._loadOrgMasterData();

                // 모델 설정
                await this._setSelectModel();

                // selectModel 데이터가 있는지 확인
                const oSelectData = this.getView().getModel("selectModel");
                if (!oSelectData || !oSelectData.getData() || oSelectData.getData().length === 0) {
                    console.warn("SelectModel 데이터가 없습니다.");
                    return;
                }

                // URL 해시 설정
                if (!this._hashFlag) {
                    this._setHash(this.oArguments);
                }

                // 이벤트 구독 설정
                this._setupEventSubscriptions();
            },

            /**
             * 조직 마스터 데이터 로드
             */
            _loadOrgMasterData: async function() {
                try {
                    const oModel = this.getOwnerComponent().getModel();
                    
                    const orFilter = new Filter([
                        new Filter("org_level", FilterOperator.EQ, "div"),
                        new Filter("org_level", FilterOperator.EQ, "lv1")
                    ], false);
                    
                    const oBinding = oModel.bindList("/org_full_level", undefined, undefined, orFilter);
                    
                    await oBinding.requestContexts().then((aContext) => {
                        aContext.forEach(ctx => {
                            const oOrgData = ctx.getObject();
                            this._orgCache.set(oOrgData.org_id, {
                                org_name: oOrgData.org_name,
                                org_tp: oOrgData.org_tp,
                                org_level: oOrgData.org_level,
                                org_parent: oOrgData.org_parent
                            });
                        });
                    });

                    console.log("조직 마스터 데이터 로드 완료:", this._orgCache.size, "개 조직");
                } catch (error) {
                    console.error("조직 마스터 데이터 로드 실패:", error);
                }
            },

            /**
             * 조직 정보 조회
             */
            _getOrgInfo: function(sOrgId) {
                const oOrgInfo = this._orgCache.get(sOrgId);
                if (oOrgInfo) {
                    return oOrgInfo;
                }
                
                return {
                    org_name: "알 수 없는 조직",
                    org_tp: "all",
                    org_level: "",
                    org_parent: null
                };
            },

            /**
             * 이벤트 구독 설정
             */
            _setupEventSubscriptions: function() {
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
                let sCurrHash = HashChanger.getInstance().getHash();
                if (!sCurrHash.includes("MasterMonthly")) return;

                let oSelectData = this.getView().getModel("selectModel").getData();
                
                let oSelectedItem = oSelectData.find(oItem => {
                    let year = oItem.report_period.split("-")[0];
                    let month = oItem.report_period.split("-")[1];
                    return year == oArguments.year && 
                           month == oArguments.month && 
                           oItem.target_org_id == oArguments.orgId;
                });

                if (!oSelectedItem) {
                    oSelectedItem = oSelectData[0];
                    let year = oSelectData[0].report_period.split("-")[0];
                    let month = oSelectData[0].report_period.split("-")[1];
                    let orgId = oSelectData[0].target_org_id;
                    
                    this.getOwnerComponent().getRouter().navTo("MasterMonthly", {
                        year: year,
                        month: month,
                        orgId: orgId,
                    });
                    return;
                }

                // PDF 다운로드만 활성화
                this.getView().setModel(new JSONModel({
                    selectedKey: oSelectedItem["id"],
                    bPdfFlag: true // 처음부터 PDF 다운로드 활성화
                }), "uiModel");

                // 선택된 selectModel 항목으로 Select Change 이벤트 실행
                let oSelect = this.byId("selectMonthlyReport");
                if (oSelect) {
                    let oSelectedSelectItem = oSelect.getItems().find(oItem => {
                        let oBindingObject = oItem.getBindingContext("selectModel").getObject();
                        return oBindingObject.id === oSelectedItem.id;
                    });

                    if (oSelectedSelectItem) {
                        oSelect.fireChange({ selectedItem: oSelectedSelectItem });
                    }
                }
                this._hashFlag = false;
            },

            /**
             * Select 변경 이벤트 - 통합된 콤보박스 처리
             */
            onSelectChange: function (oEvent) {
                if (!oEvent || !oEvent.getParameter("selectedItem")) {
                    return;
                }

                const sSelectedKey = oEvent.getParameter("selectedItem").getProperty("key");
                const aSelectData = this.getView().getModel("selectModel").getData();
                const oSelectedItem = aSelectData.find(oItem => oItem.id === sSelectedKey);

                if (!oSelectedItem) return;

                // uiModel 업데이트
                const oUiModel = this.getView().getModel("uiModel");
                if (oUiModel) {
                    oUiModel.setProperty("/selectedKey", sSelectedKey);
                }

                // 현재 URL 해시와 선택한 항목이 다른 경우 라우팅
                let sCurrHash = HashChanger.getInstance().getHash();
                let aHashParts = sCurrHash.split("/");
                
                if (aHashParts.length >= 4) {
                    let sYear = aHashParts[aHashParts.length - 3];
                    let sMonth = aHashParts[aHashParts.length - 2];
                    let sOrgId = aHashParts[aHashParts.length - 1];

                    let selectedYear = oSelectedItem.report_period.split("-")[0];
                    let selectedMonth = oSelectedItem.report_period.split("-")[1];
                    let selectedOrgId = oSelectedItem.target_org_id;

                    if (sYear !== selectedYear || sMonth !== selectedMonth || sOrgId !== selectedOrgId) {
                        this.getOwnerComponent().getRouter().navTo("MasterMonthly", {
                            year: selectedYear,
                            month: selectedMonth,
                            orgId: selectedOrgId,
                        });
                        return;
                    }
                }

                this._handleSelectChange(oSelectedItem);
            },

            /**
             * DB에서 보고서 컴포넌트 데이터 로드
             */
            _loadReportComponentData: async function(oSelectedItem) {
                try {
                    const oModel = new ODataModel({
                        serviceUrl: "../odata/v4/report/",
                        synchronizationMode: "None",
                        operationMode: "Server"
                    });

                    const andFilter = new Filter([
                        new Filter("execution_id", FilterOperator.EQ, oSelectedItem.id)
                    ], true);

                    const oSorter = [
                        new Sorter("page_number", false),
                        new Sorter("display_order", false)
                    ];

                    const oBinding = oModel.bindList("/Component_Result", undefined, oSorter, andFilter);
                    
                    await oBinding.requestContexts().then((aContext) => {
                        const aComponentData = aContext.map(ctx => ctx.getObject());
                        
                        console.log("로드된 컴포넌트 데이터:", aComponentData);
                        
                        this._saveComponentDataToSession(aComponentData, oSelectedItem);
                        this._publishComponentDataToCards(aComponentData);
                    });
                    
                    return Promise.resolve();
                } catch (error) {
                    console.error("보고서 컴포넌트 데이터 로드 실패:", error);
                    return Promise.reject(error);
                }
            },

            /**
             * 컴포넌트 데이터를 세션에 저장
             */
            _saveComponentDataToSession: function(aComponentData, oSelectedItem) {
                const oComponentSession = {};
                
                aComponentData.forEach(oComponent => {
                    const sComponentId = oComponent.component_id;
                    const oResultData = typeof oComponent.result_data === 'string' 
                        ? JSON.parse(oComponent.result_data) 
                        : oComponent.result_data;
                        
                    oComponentSession[sComponentId] = {
                        execution_id: oComponent.execution_id,
                        component_id: sComponentId,
                        page_number: oComponent.page_number,
                        display_order: oComponent.display_order,
                        result_data: oResultData,
                        loaded_at: new Date().toISOString()
                    };
                });
                
                sessionStorage.setItem("aiReportComponents", JSON.stringify(oComponentSession));
                console.log("컴포넌트 데이터 세션 저장 완료:", Object.keys(oComponentSession));
            },

            /**
             * 각 카드에 컴포넌트 데이터 전송
             */
            _publishComponentDataToCards: function(aComponentData) {
                console.log("=== 데이터 발행 시작 ===");
                const oGroupedData = {};
                
                aComponentData.forEach(oComponent => {
                    const sComponentId = oComponent.component_id;
                    const oResultData = typeof oComponent.result_data === 'string' 
                        ? JSON.parse(oComponent.result_data) 
                        : oComponent.result_data;
                        
                    oGroupedData[sComponentId] = {
                        component_id: sComponentId,
                        page_number: oComponent.page_number,
                        display_order: oComponent.display_order,
                        data: oResultData
                    };
                });
                
                // 즉시 발행 (타이밍 지연 제거)
                Object.keys(oGroupedData).forEach(sComponentId => {
                    const oComponentData = oGroupedData[sComponentId];
                    console.log(`발행: ${sComponentId}`, oComponentData);
                    this._oEventBus.publish("aiReport", sComponentId, oComponentData);
                });
                console.log("=== 모든 데이터 발행 완료 ===");
            },

            /**
             * Select 변경 처리
             */
            _handleSelectChange: function(oSelectedItem) {
                const sPageId = this._extractViewId(oSelectedItem.target_org_id, oSelectedItem);
                this._currentPageId = sPageId; // 현재 페이지 ID 저장

                const sSelectedView = this.byId(sPageId);
                if (sSelectedView) {
                    const oCarousel = sSelectedView.byId("carousel");
                    if (oCarousel) {
                        const sFirstPageId = oCarousel.getPages()[0].getId();
                        oCarousel.setActivePage(sFirstPageId);
                    }
                }

                const navCon = this.byId("navCon");
                let oPage = this.byId(sPageId);
                if (oPage && navCon) {
                    oPage.setVisible(true);
                    navCon.to(oPage);
                }

                this._setSessionItem(oSelectedItem);

                this._loadReportComponentData(oSelectedItem)
                    .then(() => {
                        console.log("보고서 컴포넌트 데이터 로드 완료");
                        this._oEventBus.publish("aiReport", "dataLoadComplete", {
                            selectedId: oSelectedItem.id,
                            orgInfo: this._getOrgInfo(oSelectedItem.target_org_id)
                        });
                    })
                    .catch((error) => {
                        console.error("보고서 컴포넌트 데이터 로드 실패:", error);
                        this._oEventBus.publish("aiReport", "dataLoadError", {
                            error: error,
                            selectedId: oSelectedItem.id
                        });
                    });
            },
            
            /**
             * Select 모델 설정 - DB에서 월마감 보고서 데이터 가져오기
             */
            _setSelectModel: async function () {
                try {
                    const oModel = new ODataModel({
                        serviceUrl: "../odata/v4/report/",
                        synchronizationMode: "None",
                        operationMode: "Server"
                    });

                    const andFilter = new Filter([
                        new Filter("report_period", FilterOperator.NE, null),
                        new Filter("type", FilterOperator.EQ, "M")
                    ], true);

                    const oSorter = [new Sorter("report_period", true)];

                    const oBinding = oModel.bindList("/Execution", undefined, oSorter, andFilter);
                    await oBinding.requestContexts().then((aContext) => {
                        const aData = aContext.map(ctx => {
                            const oData = ctx.getObject();
                            const year = oData.report_period ? oData.report_period.split("-")[0] : "2025";
                            const month = oData.report_period ? oData.report_period.split("-")[1] : "01";
                            
                            const oOrgInfo = this._getOrgInfo(oData.target_org_id);
                            
                            // org_id가 5인 경우 type을 'all'로 변경
                            if (oData.target_org_id === "5") {
                                oData.type = "all";
                                oData.org_tp_override = "all";
                            }
                            
                            oData.display_text = `${year}년 ${parseInt(month, 10)}월 - ${oOrgInfo.org_name}`;
                            oData.org_info = oOrgInfo;
                            
                            return oData;
                        });
                        
                        this.getView().setModel(new JSONModel(aData), "selectModel");
                    });
                } catch (error) {
                    console.error("Select 모델 설정 실패:", error);
                }
            },

            /**
             * ViewId 추출
             */
            _extractViewId: function (sTargetOrgId, oSelectedItem) {
                if (sTargetOrgId === "5") {
                    return "all";
                }
                
                if (oSelectedItem && oSelectedItem.org_tp_override) {
                    switch (oSelectedItem.org_tp_override) {
                        case "all":
                            return "all";
                        case "delivery":
                            return "delivery";
                        case "account":
                            return "account";
                        default:
                            return "all";
                    }
                }
                
                const oOrgInfo = this._getOrgInfo(sTargetOrgId);
                
                switch (oOrgInfo.org_tp) {
                    case "delivery":
                        return "delivery";
                    case "account":
                        return "account";
                    case "all":
                    default:
                        if (!oOrgInfo.org_parent) {
                            return "all";
                        }
                        return "all";
                }
            },

            /**
             * 세션 아이템 설정
             */
            _setSessionItem: function (oSelectedItem) {
                const year = oSelectedItem.report_period ? oSelectedItem.report_period.split("-")[0] : "2025";
                const month = oSelectedItem.report_period ? oSelectedItem.report_period.split("-")[1] : "01";
                const oOrgInfo = this._getOrgInfo(oSelectedItem.target_org_id);
                
                let orgTp = oOrgInfo.org_tp;
                let orgType = oSelectedItem.type || orgTp;
                
                if (oSelectedItem.target_org_id === "5") {
                    orgTp = "all";
                    orgType = "all";
                }
                else if (oSelectedItem.org_tp_override) {
                    orgTp = oSelectedItem.org_tp_override;
                    orgType = oSelectedItem.org_tp_override;
                }

                sessionStorage.setItem("aiReport", JSON.stringify({
                    orgId: oSelectedItem.target_org_id,
                    type: orgType,
                    title: oOrgInfo.org_name,
                    year: year,
                    month: month,
                    org_tp: orgTp,
                    selectedId: oSelectedItem.id
                }));

                this._oEventBus.publish("aireport", "infoSet");
            },

            /**
             * 카드 구독 완료 처리 (단순화)
             */
            _onCardSubscribed: function (sChannelId, sEventId, oData) {
                this._iCardSubs++;
                console.log(`카드 구독: ${this._iCardSubs}/${this._iCardCount}`);
                
                if (this._iCardSubs === this._iCardCount && !this._isCardLoaded) {
                    const oSelect = this.byId("selectMonthlyReport");
                    if (oSelect && oSelect.getSelectedItem()) {
                        oSelect.fireChange({
                            selectedItem: oSelect.getSelectedItem()
                        });
                    }
                    this._isCardLoaded = true;
                }
            },

            /**
             * 카드 로딩 완료 처리 (단순화)
             */
            _onCardReady: async function (s, i, oData) {
                const cardIdParts = oData.cardId.split(".");
                const pusblishNCardName = cardIdParts[cardIdParts.length - 1];
                this._sCardSet.add(pusblishNCardName);
                
                console.log(`카드 로딩 완료: ${pusblishNCardName} (${this._sCardSet.size}/${this._iCardCount})`);
                
                if (this._sCardSet.size === this._iCardCount) {
                    console.log("모든 카드 로딩 완료");
                    this._oEventBus.unsubscribe("CardChannel", "CardFullLoad", this._onCardReady, this);
                    this._sCardSet.clear();
                    this._iCardCount = 0;
                }
            },

            /**
             * 뷰 내 카드 개수 계산
             */
            _countViewContainCard: function (sPageId) {
                const viewId = sPageId || "all";
                const oCurrView = this.byId(viewId);
                if (oCurrView) {
                    const oCarousel = oCurrView.byId("carousel");
                    if (oCarousel) {
                        const aCard = oCarousel.findAggregatedObjects(true, function (oControl) {
                            return oControl.isA("sap.ui.integration.widgets.Card");
                        });
                        this._iCardCount = aCard.length;
                        console.log(`카드 개수 계산: ${viewId} - ${this._iCardCount}개`);
                    }
                }
            },

            /**
             * 차트 헤더 모델 설정
             */
            _setChartHeaderModel: async function (sChannelId, sEventId, oData) {
                switch (sEventId) {
                    case "newMonthData": 
                        this.getView().setModel(new JSONModel(oData), "newData");
                        break;
                    case "deselMonthData": 
                        this.getView().setModel(new JSONModel(oData), "deselData");
                        break;
                    case "negoMonthData": 
                        this.getView().setModel(new JSONModel(oData), "negoData");
                        break;
                    case "comMonthData": 
                        this.getView().setModel(new JSONModel(oData), "comData");
                        break;
                }
            },

            /**
             * 수정된 PDF 다운로드
             */
            onPDF: async function () {
                try {
                    const oUiModel = this.getView().getModel("uiModel");
                    if (!oUiModel) {
                        MessageToast.show("UI 모델을 찾을 수 없습니다.");
                        return;
                    }

                    const sSelectedKey = oUiModel.getProperty("/selectedKey");
                    if (!sSelectedKey) {
                        MessageToast.show("선택된 보고서가 없습니다.");
                        return;
                    }

                    const aSelectData = this.getView().getModel("selectModel").getData();
                    const oSelectedItem = aSelectData.find(oItem => oItem.id === sSelectedKey);
                    
                    if (!oSelectedItem) {
                        MessageToast.show("선택된 보고서 정보를 찾을 수 없습니다.");
                        return;
                    }

                    // 현재 활성화된 페이지 ID 사용
                    const sViewId = this._currentPageId || this._extractViewId(oSelectedItem.target_org_id, oSelectedItem);
                    const sSelectedView = this.byId(sViewId);
                    
                    if (!sSelectedView) {
                        MessageToast.show(`뷰를 찾을 수 없습니다: ${sViewId}`);
                        return;
                    }

                    const oCarousel = sSelectedView.byId("carousel");
                    if (!oCarousel) {
                        MessageToast.show("캐러셀을 찾을 수 없습니다.");
                        return;
                    }

                    const aPages = oCarousel.getPages();
                    if (!aPages || aPages.length === 0) {
                        MessageToast.show("PDF로 변환할 페이지가 없습니다.");
                        return;
                    }

                    const pageId = aPages.map(page => page.getId());
                    const currentPageId = oCarousel.getActivePage();
                    
                    // PDF 생성 시작 알림
                    MessageToast.show("PDF 생성을 시작합니다...");
                    oCarousel.setBusy(true);

                    // html2canvas와 jsPDF가 로드되어 있는지 확인
                    if (typeof html2canvas === 'undefined' || typeof window.jspdf === 'undefined') {
                        throw new Error("PDF 생성에 필요한 라이브러리가 로드되지 않았습니다.");
                    }

                    const pdf = new window.jspdf.jsPDF({
                        orientation: "portrait",
                        unit: "mm",
                        format: "a4"
                    });

                    for (let i = 0; i < pageId.length; i++) {
                        console.log(`PDF 페이지 생성 중: ${i + 1}/${pageId.length}`);
                        
                        oCarousel.setActivePage(pageId[i]);
                        await new Promise(res => setTimeout(res, 500)); // 렌더링 대기 시간 증가

                        const currPageDom = sap.ui.getCore().byId(pageId[i]).getDomRef();
                        if (!currPageDom) {
                            console.warn(`페이지 DOM을 찾을 수 없습니다: ${pageId[i]}`);
                            continue;
                        }

                        const canvas = await html2canvas(currPageDom, { 
                            scale: 1,
                            useCORS: true,
                            allowTaint: true,
                            logging: false
                        });
                        
                        const imgData = canvas.toDataURL("image/png");
                        const imgProps = pdf.getImageProperties(imgData);
                        const pdfWidth = pdf.internal.pageSize.getWidth();
                        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
                        
                        if (i > 0) pdf.addPage();
                        pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
                    }

                    // 파일명 생성
                    const year = oSelectedItem.report_period ? oSelectedItem.report_period.split("-")[0] : "2025";
                    const month = oSelectedItem.report_period ? oSelectedItem.report_period.split("-")[1] : "01";
                    const oOrgInfo = this._getOrgInfo(oSelectedItem.target_org_id);
                    
                    const pdfFileName = `${year}년 ${month}월 ${oOrgInfo.org_name} AI 리포트.pdf`;
                    
                    // PDF 저장
                    pdf.save(pdfFileName);
                    
                    // 원래 페이지로 복원
                    let activeIdx = pageId.indexOf(currentPageId);
                    if (activeIdx === -1) activeIdx = 0;
                    oCarousel.setActivePage(pageId[activeIdx]);
                    
                    MessageToast.show("PDF 다운로드가 완료되었습니다.");
                    
                } catch (error) {
                    console.error("PDF 생성 오류:", error);
                    MessageToast.show("PDF 생성 중 오류가 발생했습니다: " + error.message);
                } finally {
                    // 항상 busy 상태 해제
                    const sViewId = this._currentPageId || "all";
                    const sSelectedView = this.byId(sViewId);
                    if (sSelectedView) {
                        const oCarousel = sSelectedView.byId("carousel");
                        if (oCarousel) {
                            oCarousel.setBusy(false);
                        }
                    }
                }
            },

           /**
            * 네비게이션 완료 처리
            */
           onNavFinished: function() {
               // 네비게이션 완료 후 처리할 로직
           }
       });
   });