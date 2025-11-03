sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/EventBus",
    "bix/common/library/control/Modules",
    "bix/common/ai/util/InteractionUtils",
    "bix/common/ai/service/AgentService",
    "bix/common/library/customDialog/AIPopupManager",
    "sap/m/MessageToast",
], function (Controller, JSONModel, EventBus, Modules, InteractionUtils, AgentService, AIPopupManager,MessageToast) {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     */
    return Controller.extend("bix.card.planPipelineOrgDetailTableAiReport.controller.org", {
        _aTableLists: ["pipeDetailTable1", "pipeDetailTable2", "pipeDetailTable3"],
        _aBoxLists: ["pipeDetailBox1"],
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

            this.byId("pipeDetailTable1").attachCellClick(this.onCellClick, this);
            this.byId("pipeDetailTable1").attachCellContextmenu(this.onCellContextmenu, this);
            this.byId("pipeDetailTable2").attachCellClick(this.onCellClick, this);
            this.byId("pipeDetailTable2").attachCellContextmenu(this.onCellContextmenu, this);
            this.byId("pipeDetailTable3").attachCellClick(this.onCellClick, this);
            this.byId("pipeDetailTable3").attachCellContextmenu(this.onCellContextmenu, this);
        },

        /**
         * 테이블 바인딩
         * @param {String} sChannelId 
         * @param {String} sEventId 
         * @param {Object} oEventData 
         */
        _bindTable: async function (sChannelId, sEventId, oEventData) {
            // 조직 ID가 없는 경우 Return
            let oAiData = JSON.parse(sessionStorage.getItem("aiModel"));
            if (!oAiData.orgId) return;
            
            this.byId(oAiData.aiTableId).setVisible(true);

            this.getView().setBusy(true);

            // 선택한 마감년월
            let oStorageData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            let dYearMonth = new Date(oStorageData.yearMonth);
            let iYear = dYearMonth.getFullYear();
            let sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");

            const oPlModel = this.getOwnerComponent().getModel("pl");
            const sBindingPath = `/get_forecast_pl_pipeline_org_detail(year='${iYear}',month='${sMonth}',org_id='${oAiData.orgId}',ai_flag=true)`

            await oPlModel.bindContext(sBindingPath).requestObject()
                .then(async (oResult) => {
                    let oData = oResult.value[0]
                    let aOrg = oData.org
                    let aMonth = oData.month.filter(pl => pl.type === oAiData.type)
                    let aDeal = oData.deal.filter(pl => pl.type === oAiData.type)
                    let aRodr = oData.rodr.filter(pl => pl.type === oAiData.type)
                    this.getView().setModel(new JSONModel(oResult.value), "tableModel");
                    this.getView().setModel(new JSONModel(aOrg), 'selectModel');
                    this.getView().setModel(new JSONModel(aMonth), "oMonthTableModel");
                    this.getView().setModel(new JSONModel(aDeal), "oDealTableModel");
                    this.getView().setModel(new JSONModel(aRodr), "oRodrTableModel");
    
                    Modules.displayStatusForEmpty(this.byId("pipeDetailTable1"), aMonth, this.byId("pipeDetailBox1"));
                    Modules.displayStatusForEmpty(this.byId("pipeDetailTable2"), aDeal, this.byId("pipeDetailBox1"));
                    Modules.displayStatusForEmpty(this.byId("pipeDetailTable3"), aRodr, this.byId("pipeDetailBox1"));
    
                    this._dataLength = [aDeal.length, aMonth.length, aRodr.length];
    
    
                    this._monthVisibleSetting(oData.month);
                    this._setVisibleRowCount(oResult.value)
                }).catch(function (oError) {
                    console.log("데이터 로드 실패 ", oError);
                    MessageToast.show("데이터 호출에 실패하였습니다.")
                });

            this.getView().setBusy(false);
        },

        _monthVisibleSetting: function (aResults) {
            if (aResults.length <= 0) return;
            let aColumnsVisible = {};
            for (let i = 1; i < 13; i++) {
                let sFindColumn = "m_" + String(i).padStart(2, "0") + "_data"
                let bResult = aResults[0].hasOwnProperty(sFindColumn)
                aColumnsVisible[sFindColumn] = bResult
            }
            this.getView().setModel(new JSONModel(aColumnsVisible), "oColumnsVisibleModel")
        },

        /**
         * 
         * @param {Array} aData 
         */
        _setVisibleRowCount: function (aData) {
            let aTableLists = this._aTableLists
            for (let i = 0; i < aTableLists.length; i++) {
                // 테이블 아이디로 테이블 객체
                let oTable = this.byId(aTableLists[i])

                // 처음 화면 렌더링시 table의 visibleCountMode auto 와 <FlexItemData growFactor="1"/>상태에서
                // 화면에 꽉 찬 테이블의 row 갯수를 전역변수에 저장하기 위함

                if (this._iColumnCount === null) {
                    this._iColumnCount = oTable.getVisibleRowCount();
                }
                // 전역변수의 row 갯수 기준을 넘어가면 rowcountmode를 자동으로 하여 넘치는것을 방지
                // 전역변수의 row 갯수 기준 이하면 rowcountmode를 수동으로 하고, 각 데이터의 길이로 지정
                if (aData.length > this._iColumnCount) {

                    oTable.setVisibleRowCountMode("Auto")
                } else {
                    oTable.setVisibleRowCountMode("Fixed")
                    oTable.setVisibleRowCount(this._dataLength[i])
                }
            }
        },

        /**
         * 테이블 병합
         */
        _setTableMerge: async function () {
            Modules.setTableMergeWithAltColor(this.byId("pipeDetailTable1"), "oDealTableModel");
            Modules.setTableMergeWithAltColor(this.byId("pipeDetailTable2"), "oMonthTableModel");
            Modules.setTableMergeWithAltColor(this.byId("pipeDetailTable3"), "oRodrTableModel");
        },

        /**
         * 필드 Formatter
         * @param {String} iValue1 
         * @param {*} sType
         * @param {*} sTooltip
         */
        onFormatValue: function (iValue1, sType, sTooltip) {
            return Modules.valueFormat(sType, iValue1, '', sTooltip)
        },


        /**
         * 셀 클릭 이벤트 핸들러
         */
        onCellClick: function (oEvent) {
            const table_id = oEvent.getSource().getId();
            var result = InteractionUtils.processTableCellClick(this, oEvent, table_id);
            this._lastClickedCellInfo = result.cellInfo;

            // 선택된 행의 id 추출
            var oTable = this.byId(table_id);
            var iRowIndex = oEvent.getParameter("rowIndex");
            var oRowContext = oTable.getContextByIndex(iRowIndex);
            var oRowData = oRowContext ? oRowContext.getObject() : null;

            // id, name 저장 (fallback으로 세션 데이터 사용)
            var oSessionData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            this._selectedOrgId = oRowData && oRowData.id ? oRowData.id : oSessionData.id;
            this._selectedOrgName = oRowData && oRowData.name ? oRowData.name : oSessionData.name;


        },

        /**
         * 셀 우클릭 이벤트 핸들러 - AI 분석 실행
         */
        onCellContextmenu: function (oEvent) {
            oEvent.preventDefault();

            // 클릭 이벤트 로직으로 id 추출
            this.onCellClick(oEvent);

            // 분석 데이터 준비
            const oAnalysisData = this._prepareAnalysisData();

            //const table_id = oEvent.getSource().getId();

            let oAiData = JSON.parse(sessionStorage.getItem("aiModel"))

            //aireport에서 불러들일 값을 sessionStorage에 저장
            sessionStorage.setItem("aiModel",
                JSON.stringify({
                    orgId: this._selectedOrgId,
                    orgNm: this._selectedOrgName,
                    type: oAiData.type,
                    subTitle: oAiData.subTitle,
                    aiTableId: oAiData.aiTableId,
                    aiTableName: oAiData.aiTableName,
                    subKey:'org'
                })
            )

            // 팝업 표시 및 분석 ID 획득
            const sAnalysisId = this._aiPopupManager.showLoadingPopup(
                oAnalysisData.tokenData,
                "planPipelineOrgDetailTableAiReport",
                this
            );

            // AI 분석 시작
            this._startAnalysis(oEvent, oAnalysisData.params, sAnalysisId);
        },

        _prepareAnalysisData: function () {
            var oSessionData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            var dYearMonth = new Date(oSessionData.yearMonth);

            let oAiData = JSON.parse(sessionStorage.getItem("aiModel"))

            const params = {
                year: String(dYearMonth.getFullYear()),
                month: String(dYearMonth.getMonth() + 1).padStart(2, "0"),
                org_id: this._selectedOrgId || oSessionData.orgId,
                ai_flag: true
            };

            const tokenData = {
                yearMonth: dYearMonth,
                orgName: this._selectedOrgName,
                menuName: "부문 Pipeline 상세",
                type: oAiData.type,
                subTitle: oAiData.aiTableName
            };


            return { params, tokenData };
        },

        /**
         * AI 분석 시작
         * @private
         */
        _startAnalysis: function (oEvent, oParams, sAnalysisId) {
            const table_id = oEvent.getSource().getId();

            // 1단계: 인터랙션 처리
            InteractionUtils.handleTableInteraction(this, oEvent, table_id, {
                gridName: "부문 Pipeline 상세",
                viewName: "table",
                viewTitle: "부문 Pipeline 상세 테이블",
                storageType: "session",
                storageKey: "initSearchModel",
                selectedCell: this._lastClickedCellInfo,
                params: oParams,
                functionName: "get_forecast_pl_pipeline_org_detail"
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