sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/EventBus",
    "bix/common/library/control/Modules",
    "bix/common/ai/util/InteractionUtils",
    "bix/common/ai/service/AgentService",
    "bix/common/library/customDialog/AIPopupManager",
    "sap/ui/core/format/NumberFormat",
], function (Controller, JSONModel, EventBus, Modules, InteractionUtils, AgentService, AIPopupManager, NumberFormat) {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     */
    return Controller.extend("bix.card.sgaDetailTableAiReport.controller.org", {
        /**
         * @type {sap.ui.core.EventBus} 글로벌 이벤트버스
         */
        _oEventBus: EventBus.getInstance(),

        /**
         * @type {Number} 화면에 꽉 찬 테이블의 row 갯수
         */
        _iColumnCount: null,

        onInit: function () {
            // EventBus 한 번만 수신
            let sCardName = this.getOwnerComponent().getModel("uiModel").getProperty("/cardName");
            let sViewName = this.getView().getViewName().split(".").pop();
            this._oEventBus.subscribeOnce("pl", `${sCardName}_${sViewName}`, this._bindTable, this);

            this._aiPopupManager = new AIPopupManager();

            let aTypeData = [
                { "type_key": "LABOR", "type_text": "인건비" },
                { "type_key": "EXPENSE", "type_text": "경비" },
                { "type_key": "INVEST", "type_text": "투자비" }
            ]
            let oAiData = JSON.parse(sessionStorage.getItem("aiModel"))
            this.getView().setModel(new JSONModel(aTypeData), "typeModel")
            this.getView().setModel(new JSONModel({ type: oAiData.type }), "aiUiModel");;
            this.getView().setModel(new JSONModel({ visible: false, type: true }), "visibleModel");
        },

        /**
         * 테이블 바인딩
         * @param {String} sChannelId 
         * @param {String} sEventId 
         * @param {Object} oEventData 
         */
        _bindTable: async function (sChannelId, sEventId, oEventData) {
            // Table 없는 경우 Return
            let oTable = this.byId("table");
            if (!oTable) return;

            // 조직 ID가 없는 경우 Return
            let oAiData = JSON.parse(sessionStorage.getItem("aiModel"));
            if (!oAiData.orgId) return;

            this.getView().setBusy(true);

            // 이전 데이터 보이지 않게 비우기
            oTable.setModel(new JSONModel([]));

            // 선택한 마감년월
            let oStorageData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            let dYearMonth = new Date(oStorageData.yearMonth);
            let iYear = dYearMonth.getFullYear();
            let sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");

            const oSgaModel = this.getOwnerComponent().getModel("sga");
            const sBindingPath = `/get_actual_sga(year='${iYear}',month='${sMonth}',org_id='${oAiData.orgId}')`;

            await oSgaModel.bindContext(sBindingPath).requestObject()
                .then(async (oResult) => {
                    // type에 따른 데이터 필터링
                    oResult.value = oResult.value.filter(oData => oData.type === oAiData.type)
                    
                    // Empty 상태 설정 및 BindingPath를 테이블 변수 _sBindingPath로 설정
                    let oBox = oTable.getParent();
                    oResult.value = oResult.value.filter(item => item.type === oAiData.type)
                    // Empty 상태 설정
                    Modules.displayStatusForEmpty(oTable, oResult.value, oBox);

                    // _sBindingPath 설정
                    oTable._sBindingPath = sBindingPath;

                    // 모델 바인딩 (테이블 당 하나의 모델만 사용하므로 따로 view에 모델을 선언하지 않고 각 테이블에 JSONModel을 바인딩)
                    oTable.setModel(new JSONModel(oResult.value));

                    this._setVisibleRowCount(oResult.value);
                    Modules.setTableMergeWithAltColor(oTable);
                })
                .catch((oErr) => {
                    // 추후 호출 분리 필요
                    // let oBox = oTable.getParent();
                    // Modules.displayStatusForError(oTable, oErr, oBox);
                });

            this.getView().setBusy(false);
        },

        //행선택 이벤트
        onRowSelectionChange: function (oEvent) {


            if (!oEvent.getParameters()["rowContext"]) {
                return
            }
            let oData = oEvent.getParameters()["rowContext"].getObject();

            
            this.byId("subTableTitle").setText(oData.org_name)

            //기타 선택시 하단 테이블 이벤트 발생 막기
            if (this._excludeClick) {
                return
            }

            //부문선택의 경우
            if (this._seletedDivNm) {
                this._SettingDetailTable(oData['div_id'], "")
                let oTable = oEvent.getSource();
                Modules.setTableMergeWithAltColor(oTable, "sgaDetailTreeTableModel");
            } else {// 나머지 컬럼 선택의 경우 
                //type이 inv,exp이냐 에 따라서 하단에 테이블 visible처림
                if (oData['type'] !== "LABOR") {
                    this.getView().setModel(new JSONModel({ visible: true }), "visibleModel");
                    let sType = oData['type'] === "INVEST" ? "inv" : "exp";

                    //타입에 따른 디테일테이블 세팅
                    this._SettingDetailTable(oData['div_id'], sType)
                } else {
                    this.getView().setModel(new JSONModel({ visible: false }), "visibleModel");
                }
                let oTable = oEvent.getSource();


                // 테이블 로우 셋팅
                //this._setVisibleRowCount();

                //visible 처리로인해 테이블 다시 머지
                Modules.setTableMergeWithAltColor(oTable, "sgaDetailTreeTableModel");
            }
        },
        /**
         * Pl 대시보드 검색 이벤트
         * @param {String} sOrgId 
         */
        _SettingDetailTable: async function (sOrgId, sType) {
            this.getView().setBusy(true);

            // 기존 handler 호출 로직
            let oData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            // 파라미터
            let dYearMonth = new Date(oData.yearMonth);
            let iYear = dYearMonth.getFullYear();
            let sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");
            if (!sOrgId) {
                sOrgId = oData.orgId;
            }

            const oSgaModel = this.getOwnerComponent().getModel("sga");
            const sBindingPath = `/get_actual_sga_detail(year='${iYear}',month='${sMonth}',org_id='${sOrgId}',type='${sType}')`;
            const oBinding = oSgaModel.bindContext(sBindingPath);
            let aResults = await oBinding.requestObject();
            aResults = aResults.value;
            this.getView().setModel(new JSONModel(aResults), "sgaDetailTableModel");
            
            const oTable = this.byId("actualSgaDetailTable");
            
            oTable.setVisibleRowCountMode("Fixed")
            oTable.setVisibleRowCount(5)
            if(aResults.length<5){
                oTable.setVisibleRowCount(aResults.length)
            }

            
            this.getView().setBusy(false);
        },
        /**
         * 
         * @param {Array} oData 
         */
        _setVisibleRowCount: function (oData) {
            let oTable = this.byId("table");
            if (oTable && !oTable?.mEventRegistry?.cellContextmenu) {
                oTable.attachCellClick(this.onCellClick, this);
                oTable.attachCellContextmenu(this.onCellContextmenu, this);
            }

            if (this._iColumnCount === null) {
                this._iColumnCount = oTable.getVisibleRowCount();
            }
            // 전역변수의 row 갯수 기준을 넘어가면 rowcountmode를 자동으로 하여 넘치는것을 방지
            // 전역변수의 row 갯수 기준 이하면 rowcountmode를 수동으로 하고, 각 데이터의 길이로 지정
            if (oData.length > this._iColumnCount) {
                oTable.setVisibleRowCountMode("Auto")
            } else {
                oTable.setVisibleRowCountMode("Fixed")
                oTable.setVisibleRowCount(oData.length)
            }
        },

        /**
         * 테이블 병합
         */
        _setTableMerge: async function () {
            const oTable = this.byId("table");

            Modules.setTableMergeWithAltColor(oTable);
        },
        onTypeChange: function (oEvent) {
            oEvent.preventDefault();


            let oTypeSelect = this.byId("typeSelect");
            oTypeSelect.getSelectedKey();

            let oAiData = JSON.parse(sessionStorage.getItem("aiModel"))

            this.typeChangeFlag = true;

            // 분석 데이터 준비
            const oAnalysisData = this._prepareAnalysisData();

            //aireport에서 불러들일 값을 sessionStorage에 저장
            sessionStorage.setItem("aiModel",
                JSON.stringify({
                    orgId: oAiData.orgId,
                    orgNm: oAiData.orgNm,
                    type: oTypeSelect.getSelectedKey(),
                    subKey:'org'
                })
            )


            // 팝업 표시 및 분석 ID 획득
            const sAnalysisId = this._aiPopupManager.showLoadingPopup(
                oAnalysisData.tokenData,
                "sgaDetailTableAiReport",
                this
            );

            // AI 분석 시작
            this._startAnalysis(oEvent, oAnalysisData.params, sAnalysisId);
        },
        
        /**
         * 필드 Formatter
         * @param {*} iValue1 기본값
         * @param {*} iValue2 제할 값
         */
        onFormat: function (iValue1, iValue2, sType) {
            if (!iValue1) return;

            // iValue2가 있을 때 iValue2 - iValue1
            let iNewValue = (iValue2 && !isNaN(iValue2)) ? (iValue1 - iValue2) : iValue1;

            if (iNewValue < 1000000 && iNewValue > 0) {
                if (sType === "percent" || sType === "tooltip") { }
                else { iNewValue = 1000000 }
            }

            if (iNewValue > -1000000 && iNewValue < 0) {
                if (sType === "percent" || sType === "tooltip") { }
                else { iNewValue = -1000000 }
            }

            if (sType === "int") {
                // iNewValue = iNewValue >= 0 ? Math.floor(iNewValue / 100000000) : Math.ceil(iNewValue / 100000000);

                let oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                    decimals: 2
                });

                return oNumberFormat.format(iNewValue / 100000000)// + "억";
            } else if (sType === "percent") {
                let oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                    decimals: 0
                });

                return oNumberFormat.format(iNewValue) + "%";
            } else if (sType === "tooltip") {
                let oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                });

                return oNumberFormat.format(iNewValue);
            };
        },
        onFormatValue: function (iValue1, iValue2, sType, sTooltip) {
            return Modules.valueFormat(sType, iValue1, iValue2, sTooltip)
        },

        /**
         * InfoLabel Formatter
         * @param {*} iValue1 
         * @param {*} iValue2 
         * @param {*} sType 
         * @returns 
         */
        onFormatInfoLabel: function (iValue1, iValue2, sType) {
            return Modules.infoLabelFormat(iValue1, iValue2, sType);
        },

        /**
         * 셀 클릭 이벤트 핸들러
         */
        onCellClick: function (oEvent) {
            var result = InteractionUtils.processTableCellClick(this, oEvent, 'table');
            this._lastClickedCellInfo = result.cellInfo;



            //합계 행 선택 확인
            this._excludeTotalRows = false;
            //기타 좌우클릭 이벤트 제거             
            this._excludeClick = false;

            //initSearchModel에서 선택된 조직이 부문인 경우             
            this.singleRowAi = "";


            // 선택된 행의 org_id 추출
            var oTable = this.byId('table');
            var iRowIndex = oEvent.getParameter("rowIndex");
            var oRowContext = oTable.getContextByIndex(iRowIndex);
            var oRowData = oRowContext ? oRowContext.getObject() : null;
            // org_id, org_name 저장 (fallback으로 세션 데이터 사용)
            var oSessionData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            this._selectedOrgId = oRowData && oRowData.div_id ? oRowData.div_id : oSessionData.div_id;
            this._selectedOrgName = oRowData && oRowData.org_name ? oRowData.org_name : oSessionData.org_name;
            this._seletedType = oRowData.type;


            //합계 클릭 제거
            if (oRowData.org_name === "합계") {
                this._excludeTotalRows = true;
            }

            //기타 좌클릭 우클릭 이벤트 제거  
            if (oRowData.org_name === "기타") {
                this._excludeClick = true;
            }


            //선택된 부문 id 전체 합계 선택시 
            this._seletedDivId = oRowData.div_id;


        },

        /**
         * 셀 우클릭 이벤트 핸들러 - AI 분석 실행
         */
        onCellContextmenu: async function (oEvent) {
            oEvent.preventDefault();
            // 클릭 이벤트 로직으로 org_id 추출
            this.onCellClick(oEvent);

            this.typeChangeFlag = false;

            var oSessionData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            var oSessionAiData = JSON.parse(sessionStorage.getItem("aiModel"));

            //합계  ||기타 선택방지 
            if (this._excludeTotalRows || this._excludeClick) {
                return
            }

            //팀단위 접근 방지
            if (oSessionData.org_level === "lv1") {//전사
                if (oSessionAiData.orgTypeCode) {
                    if (oSessionAiData.singleRowAi) {
                        return
                    } else {
                        this.singleRowAi = this._selectedOrgId;
                    }
                }
            } else if (oSessionData.org_level === "div") {//부문
                this.singleRowAi = this._selectedOrgId;

            }

            // 분석 데이터 준비
            const oAnalysisData = await this._prepareAnalysisData();

            var orgTypeCode = false;

            //팀단위 접근 방지
            if (this._seletedDivId !== "5") {
                orgTypeCode = true
            }

            //aireport에서 불러들일 값을 sessionStorage에 저장
            sessionStorage.setItem("aiModel",
                JSON.stringify({
                    orgId: this._selectedOrgId,
                    type: this._seletedType,
                    orgTypeCode: orgTypeCode,
                    singleRowAi: oSessionAiData.orgId,
                    singleRowAi_Nm: oAnalysisData.tokenData.orgName,
                    subKey:'org'
                })
            )



            this._SettingDetailTable(this._selectedOrgId)

            Modules.setTableMergeWithAltColor(this.byId("table"), "sgaDetailTreeTableModel");

            // 팝업 표시 및 분석 ID 획득
            const sAnalysisId = this._aiPopupManager.showLoadingPopup(
                oAnalysisData.tokenData,
                "sgaDetailTableAiReport",
                this,
            );

            // AI 분석 시작
            this._startAnalysis(oEvent, oAnalysisData.params, sAnalysisId);
        },

        /**
         * 분석 데이터 준비
         * @private
         */
        _prepareAnalysisData: async function () {
            var oSessionData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            var dYearMonth = new Date(oSessionData.yearMonth);
            let oAiData = JSON.parse(sessionStorage.getItem("aiModel"));

            const params = {
                year: String(dYearMonth.getFullYear()),
                month: String(dYearMonth.getMonth() + 1).padStart(2, "0"),
                org_id: oAiData.orgId || oSessionData.orgId
            };

            //aireport인 경우 
            if (oAiData.orgId) {
                await this._bindTable();
            }

            var tokenType

            if (this._seletedType === "LABOR") {//인건비
                tokenType = "인건비"
            } else if (this._seletedType === "EXPENSE") {//경비
                tokenType = "경비"
            } else if (this._seletedType === "INVEST") {//투자비
                tokenType = "투자비"
            }


            var tokenData = {
                yearMonth: dYearMonth,
                orgName: this._selectedOrgName || oSessionData.orgNm,
                menuName: "SG&A 상세",
                type: tokenType
            };

            if (this.typeChangeFlag) {
                let oAiData = JSON.parse(sessionStorage.getItem("aiModel"))

                let oTypeSelect = this.byId("typeSelect");
                const sSelectedKey = oTypeSelect.getSelectedKey()
                const aItems = oTypeSelect.getItems();
                const oSelectedItem = aItems.find(item => item.getKey() === sSelectedKey);

                tokenData = {
                    yearMonth: dYearMonth,
                    orgName: oAiData.singleRowAi_Nm,
                    menuName: "SG&A 상세",
                    type: oSelectedItem.getText()
                };
            }

            return { params, tokenData };
        },

        /**
         * AI 분석 시작
         * @private
         */
        _startAnalysis: function (oEvent, oParams, sAnalysisId) {
            // 1단계: 인터랙션 처리
            InteractionUtils.handleTableInteraction(this, oEvent, 'table', {
                gridName: "SG&A 상세2",
                viewName: "table",
                viewTitle: "SG&A 상세 테이블",
                storageType: "session",
                storageKey: "initSearchModel",
                selectedCell: this._lastClickedCellInfo,
                params: oParams,
                functionName: "get_actual_sga"
            })
                .then((result) => {
                    if (!this._aiPopupManager.isValidAnalysis(sAnalysisId)) {
                        return; // 취소된 분석
                    }

                    if (result && result.success) {
                        this._executeAIAnalysis(result.interactionData, sAnalysisId);
                    }
                    else {
                        this._handleError(sAnalysisId, "데이터 처리 중 오류가 발생했습니다.");
                    }
                })
                .catch((error) => {
                    if (this._aiPopupManager.isValidAnalysis(sAnalysisId)) {
                        console.error("인터랙션 처리 오류:", error);
                        this._handleError(sAnalysisId, "데이터 처리 중 오류가 발생했습니다.");
                    }
                });
        },

        /**
         * AI 분석 실행
         * @private
         */
        _executeAIAnalysis: function (interactionData, sAnalysisId) {
            AgentService.processInteraction(interactionData, {
                showBusyDialog: false,
                showProgressPercentage: false,
                onProgress: (progress) => {
                    console.log("AI 분석 진행률:", progress + "%");
                    this._aiPopupManager.updateProgress(sAnalysisId, progress);
                }
            })
                .then((result) => {
                    if (this._aiPopupManager.isValidAnalysis(sAnalysisId)) {
                        this._handleSuccess(sAnalysisId, result);
                    }
                })
                .catch((error) => {
                    if (this._aiPopupManager.isValidAnalysis(sAnalysisId)) {
                        console.error("AI 분석 오류:", error);
                        this._handleError(sAnalysisId, "AI 분석 중 오류가 발생했습니다: " + (error.message || "알 수 없는 오류"));
                    }
                });
        },

        /**
         * 성공 결과 처리
         * @private
         */
        _handleSuccess: function (sAnalysisId, result) {
            try {
                const parsedResult = typeof result === 'string' ? JSON.parse(result) : result;

                if (parsedResult.agent_result) {
                    const agentResult = parsedResult.agent_result;
                    const masterResult = parsedResult.master_result;

                    // AgentInfo 객체 생성
                    const agentInfo = {
                        name: masterResult.agent_name,
                        description: masterResult.agent_description,
                        iconPath: masterResult.agent_icon_path
                    };

                    this._aiPopupManager.updateContent(sAnalysisId, {
                        agentInfo: agentInfo,
                        aiContent: agentResult.executive_summary || "분석이 완료되었습니다.",
                        isLoading: false
                    });
                } else {
                    // 기본값 처리
                    const defaultAgentInfo = {
                        name: "AI 에이전트",
                        description: "AI 에이전트 설명입니다.",
                        iconPath: "default-agent-icon"
                    };

                    this._aiPopupManager.updateContent(sAnalysisId, {
                        agentInfo: defaultAgentInfo,
                        aiContent: "요청하신 분석을 완료했습니다.",
                        isLoading: false
                    });
                }
            } catch (error) {
                console.error("결과 처리 오류:", error);
                this._handleError(sAnalysisId, "결과 처리 중 오류가 발생했습니다.");
            }
        },

        /**
         * 에러 처리
         * @private
         */
        _handleError: function (sAnalysisId, sErrorMessage) {
            this._aiPopupManager.updateContent(sAnalysisId, {
                aiAgentName: "처리 중 문제가 발생했습니다",
                aiContent: sErrorMessage,
                isLoading: false
            });
        },
    });
});