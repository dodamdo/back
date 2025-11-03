sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/EventBus",
    "bix/common/library/control/Modules",
    "bix/common/ai/util/InteractionUtils",
    "bix/common/ai/service/AgentService",
    "bix/common/library/customDialog/AIPopupManager",
], function (Controller, JSONModel, EventBus, Modules, InteractionUtils, AgentService, AIPopupManager) {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     */
    return Controller.extend("bix.card.planPipelineOrgDetailTable.controller.org", {
        _aTableLists: ["pipeDetailTable1", "pipeDetailTable2", "pipeDetailTable3"],
        _aBoxLists: ["pipeDetailBox1", "pipeDetailBox2", "pipeDetailBox3"],
        /**
         * @type {sap.ui.core.EventBus} 글로벌 이벤트버스
         */
        _oEventBus: EventBus.getInstance(),

        /**
         * @type {Number} 화면에 꽉 찬 테이블의 row 갯수
         */
        _iColumnCount: null,

        /**
         * @type {Object} 마지막 검색 조건 저장
         */
        _oSearchData: {},

        onInit: function () {
            // EventBus 수신
            let sCardName = this.getOwnerComponent().getModel("uiModel").getProperty("/cardName");
            let sViewName = this.getView().getViewName().split(".").pop();
            this._oEventBus.subscribe("pl", `${sCardName}_${sViewName}`, this._bindTable, this);

            this._aiPopupManager = new AIPopupManager();


            // this.byId("pipeDetailTable1").attachCellClick(this.onCellClick, this);
            // this.byId("pipeDetailTable1").attachCellContextmenu(this.onCellContextmenu, this);
            // this.byId("pipeDetailTable2").attachCellClick(this.onCellClick, this);
            // this.byId("pipeDetailTable2").attachCellContextmenu(this.onCellContextmenu, this);
            // this.byId("pipeDetailTable3").attachCellClick(this.onCellClick, this);
            // this.byId("pipeDetailTable3").attachCellContextmenu(this.onCellContextmenu, this);

        },

        onAfterRendering: function () {
            this._setTableMerge();
        },

        /**
         * 테이블 바인딩
         * @param {String} sChannelId 
         * @param {String} sEventId 
         * @param {Object} oEventData 
         */
        _bindTable: async function (sChannelId, sEventId, oEventData) {
            // Table 없는 경우 Return
            // let oTable = this.byId("table");
            // if (!oTable) return;

            // 새로운 검색 조건이 같은 경우 return
            let oStorageData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            let aKeys = ['orgId', 'yearMonth'];
            let isDiff = aKeys.find(sKey => oStorageData[sKey] !== this._oSearchData?.[sKey]);
            if (!isDiff) return;

            // 새로운 검색 조건 저장
            this._oSearchData = oStorageData;

            this.getView().setBusy(true);

            // 이전 데이터 보이지 않게 비우기
            // oTable.setModel(new JSONModel([]));

            // 선택한 마감년월
            let dYearMonth = new Date(oStorageData.yearMonth);
            let iYear = dYearMonth.getFullYear();
            let sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");

            const oPlModel = this.getOwnerComponent().getModel("pl");
            const sBindingPath = `/get_forecast_pl_pipeline_org_detail(year='${iYear}',month='${sMonth}',org_id='${oStorageData.orgId}')`;

            await oPlModel.bindContext(sBindingPath).requestObject()
                .then(async (oResult) => {
                    // Empty 상태 설정 및 BindingPath를 테이블 변수 _sBindingPath로 설정
                    // let oBox = oTable.getParent();

                    // Empty 상태 설정
                    let oData = oResult.value[0]
                    let aOrg = oData.org;
                    let aMonth = oData.month.filter(pl => pl.id === aOrg[0].id)
                    let aDeal = oData.deal.filter(pl => pl.id === aOrg[0].id)
                    let aRodr = oData.rodr.filter(pl => pl.id === aOrg[0].id)

                    Modules.displayStatusForEmpty(this.byId(this._aTableLists[0]), aDeal, this.byId(this._aBoxLists[0]));
                    Modules.displayStatusForEmpty(this.byId(this._aTableLists[1]), aMonth, this.byId(this._aBoxLists[1]));
                    Modules.displayStatusForEmpty(this.byId(this._aTableLists[2]), aRodr, this.byId(this._aBoxLists[2]));

                    this.getView().setModel(new JSONModel({ id: aOrg[0].id }), "orgModel");
                    this.getView().setModel(new JSONModel(oResult.value), "tableModel");
                    this.getView().setModel(new JSONModel(aOrg), 'selectModel');
                    this.getView().setModel(new JSONModel(aMonth), "oMonthTableModel");
                    this.getView().setModel(new JSONModel(aDeal), "oDealTableModel");
                    this.getView().setModel(new JSONModel(aRodr), "oRodrTableModel");
    
                    this._monthVisibleSetting(oData.month);

                    // 하위 조직이 1개보다 클 때만 Select를 visible true로 설정
                    this.byId("detailSelect").setVisible(aOrg.length > 1);

                    // 테이블 로우 셋팅
                    this._setVisibleRowCount(oResult.value);
                })
                .catch((oErr) => {
                    for (let i = 0; i < this._aTableLists.length; i++) {
                        Modules.displayStatusForError(this.byId(this._aTableLists[i]), oErr, this.byId(this._aBoxLists[i]));
                    }
                })

            this.getView().setBusy(false);
        },
        /**
         * Select 변경 이벤트
         * @param {Event} oEvent 
         */
        onUiChange: async function (oEvent) {
            // 선택한 key로 화면에 보여줄 테이블을 결정
            let sKey = /** @type {Select} */ (oEvent.getSource()).getSelectedKey();
            let oUiModel = this.getView().getModel("orgModel");
            oUiModel.setProperty("/id", sKey);

            let oData = this.getView().getModel("tableModel").getData();

            let aMonth = oData[0].month.filter(pl => pl.id === sKey)
            let aDeal = oData[0].deal.filter(pl => pl.id === sKey)
            let aRodr = oData[0].rodr.filter(pl => pl.id === sKey)

            Modules.displayStatusForEmpty(this.byId(this._aTableLists[0]), aDeal, this.byId(this._aBoxLists[0]));
            Modules.displayStatusForEmpty(this.byId(this._aTableLists[1]), aMonth, this.byId(this._aBoxLists[1]));
            Modules.displayStatusForEmpty(this.byId(this._aTableLists[2]), aRodr, this.byId(this._aBoxLists[2]));

            this.byId(this._aTableLists[0]).clearSelection()
            this.byId(this._aTableLists[1]).clearSelection()
            this.byId(this._aTableLists[2]).clearSelection()


            this.getView().setModel(new JSONModel(aMonth), "oMonthTableModel")
            this.getView().setModel(new JSONModel(aDeal), "oDealTableModel")
            this.getView().setModel(new JSONModel(aRodr), "oRodrTableModel")

            // 테이블 병합
            await this._setTableMerge();
        },

        /**
         * 
         * @param {Array} aResults 
         */
        _setVisibleRowCount: function (aResults) {
            //테이블 리스트
            let aTableLists = this._aTableLists
            let monthArray = aResults[0]?.month || [];
            for (let i = 0; i < aTableLists.length; i++) {

                let oTable = this.byId(aTableLists[i])   
                oTable.attachCellClick(this.onCellClick, this);
                oTable.attachCellContextmenu(this.onCellContextmenu, this);             

                if(monthArray.length > 1){
                   oTable.setVisibleRowCount(3);
                }else{
                   oTable.setVisibleRowCount(1);
                }
            }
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
         * 테이블 병합
         */
        _setTableMerge: async function () {
            Modules.setTableMergeWithAltColor(this.byId("pipeDetailTable1"), "oDealTableModel");
            Modules.setTableMergeWithAltColor(this.byId("pipeDetailTable2"), "oMonthTableModel");
            Modules.setTableMergeWithAltColor(this.byId("pipeDetailTable3"), "oRodrTableModel");
        },

        /**
         * 테이블 첫 번째 행 변경 이벤트
         * @param {Event} oEvent 
         */
        onRowsUpdated: function (oEvent) {
            // 테이블 필드 병합
            this._setTableMerge();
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


            this._excludeClick = false;

            // 선택된 행의 id 추출
            var oTable = this.byId(table_id);
            var iRowIndex = oEvent.getParameter("rowIndex");
            var oRowContext = oTable.getContextByIndex(iRowIndex);
            var oRowData = oRowContext ? oRowContext.getObject() : null;

            // id, name 저장 (fallback으로 세션 데이터 사용)
            var oSessionData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            this._selectedOrgId = oRowData && oRowData.id ? oRowData.id : oSessionData.id;
            this._selectedOrgName = oRowData && oRowData.name ? oRowData.name : oSessionData.name;
            this._selectedType = oRowData.type;

            
            this._excludeClick = !Modules.checkAiPopupDisplay(oRowData,["div_id","div_name","display_order","item_order","type"],true);

            //첫번째 열 클릭 금지
            if (result.cellInfo && result.cellInfo.columnIndex === 0) {
                this._excludeClick = true;
            }
        },

        /**
         * 셀 우클릭 이벤트 핸들러 - AI 분석 실행
         */
        onCellContextmenu: function (oEvent) {
            oEvent.preventDefault();

            const global_table_id = oEvent.getSource().getId();
            const table_id = global_table_id.replace(this.getView().getId() + "--", "");

            this._selectedTableId = table_id;
            if (this._selectedTableId === "pipeDetailTable1") {
                this._selectedTableName = "Deal Stage 별"
            } else if (this._selectedTableId === "pipeDetailTable2") {
                this._selectedTableName = "월별"
            } else if (this._selectedTableId === "pipeDetailTable3") {
                this._selectedTableName = "수주 금액 기준"
            }


            // 클릭 이벤트 로직으로 org_id 추출
            this.onCellClick(oEvent);

            //우클릭 예외사항 체크
            if (this._excludeClick) {
                return
            }

            // 분석 데이터 준비
            const oAnalysisData = this._prepareAnalysisData();



            //aireport에서 불러들일 값을 sessionStorage에 저장
            sessionStorage.setItem("aiModel",
                JSON.stringify({
                    orgId: this._selectedOrgId,
                    orgNm: this._selectedOrgName,
                    type: this._selectedType,
                    subTitle: this._selectedSubTitle,
                    aiTableId: this._selectedTableId,
                    aiTableName: this._selectedTableName,
                    subKey: 'org'
                })
            )

            // AI Report 에 전역 모델 전달
            this._aiPopupManager._setModel(this.getOwnerComponent().getModel("pl"), "pl")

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

            let oSelect = this.byId("detailSelect");
            const sSelectedKey = oSelect.getSelectedKey()
            const aItems = oSelect.getItems();
            const oSelectedItem = aItems.find(item => item.getKey() === sSelectedKey);
            this._selectedSubTitle = oSelectedItem.getText();

            let type = "";
            if (this._selectedTableId === "pipeDetailTable1") {
                type = "deal"
            } else if (this._selectedTableId === "pipeDetailTable2") {
                type = "month"
            } else if (this._selectedTableId === "pipeDetailTable3") {
                type = "rodr"
            }

            const params = {
                year: String(dYearMonth.getFullYear()),
                month: String(dYearMonth.getMonth() + 1).padStart(2, "0"),
                org_id: this._selectedOrgId || oSessionData.orgId,
                type: type
            };

            const tokenData = {
                yearMonth: dYearMonth,
                orgName: oSelectedItem.getText(),
                menuName: "부문 Pipeline 상세",
                type: this._selectedType,
                subTitle: this._selectedTableName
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