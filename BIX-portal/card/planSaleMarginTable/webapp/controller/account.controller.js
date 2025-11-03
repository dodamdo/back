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
    return Controller.extend("bix.card.planSaleMarginTable.controller.account", {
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
        },

        /**
         * 테이블 바인딩
         * @param {String} sChannelId 
         * @param {String} sEventId 
         * @param {Object} oEventData 
         */
        _bindTable: async function (sChannelId, sEventId, oEventData) {
            // plan_sale 없는 경우 Return
            let oTable = this.byId("plan_sale");
            if (!oTable) return;

            // 새로운 검색 조건이 같은 경우 return
            let oStorageData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            let aKeys = ['orgId', 'yearMonth'];
            let isDiff = aKeys.find(sKey => oStorageData[sKey] !== this._oSearchData?.[sKey]);
            if (!isDiff) return;

            // 새로운 검색 조건 저장
            this._oSearchData = oStorageData;

            this.byId("plan_sale").setBusy(true);

            // 이전 데이터 보이지 않게 비우기
            oTable.setModel(new JSONModel([]));

            // 선택한 마감년월
            let dYearMonth = new Date(oStorageData.yearMonth);
            let iYear = dYearMonth.getFullYear();
            let sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");

            const oPlModel = this.getOwnerComponent().getModel("pl");
            const sBindingPath = `/get_forecast_pl_sale_margin_account_detail(year='${iYear}',month='${sMonth}',org_id='${oEventData.orgId}')`;

            await oPlModel.bindContext(sBindingPath).requestObject()
                .then(async (oResult) => {
                    // Empty 상태 설정 및 BindingPath를 테이블 변수 _sBindingPath로 설정
                    let oBox = oTable.getParent();

                    // Empty 상태 설정
                    Modules.displayStatusForEmpty(oTable, oResult.value, oBox);

                    // 계획비 레벨별 설정
                    // this._setPlanRatio(oEventData);
                    this._setPlanRatio(oEventData, true);

                    // _sBindingPath 설정
                    oTable._sBindingPath = sBindingPath;

                    // 모델 바인딩 (테이블 당 하나의 모델만 사용하므로 따로 view에 모델을 선언하지 않고 각 테이블에 JSONModel을 바인딩)
                    oTable.setModel(new JSONModel(oResult.value));

                    // 테이블 로우 셋팅
                    this._setVisibleRowCount(oResult.value);

                    // 테이블 셀 병합
                    await this._setTableMerge();
                })
                .catch((oErr) => {
                    // 추후 호출 분리 필요
                    let oBox = oTable.getParent();
                    Modules.displayStatusForError(oTable, oErr, oBox);
                });

            this.byId("plan_sale")?.setBusy(false);
        },

        /**
         * 
         * @param {Array} aData 
         */
        _setVisibleRowCount: function (aData) {
            let oTable = this.byId("plan_sale");

            // 처음 화면 렌더링시 table의 visibleCountMode auto 와 <FlexItemData growFactor="1"/>상태에서
            // 화면에 꽉 찬 테이블의 row 갯수를 전역변수에 저장하기 위함
            if (oTable && !oTable?.mEventRegistry?.cellContextmenu) {
                oTable.attachCellClick(this.onCellClick, this);
                oTable.attachCellContextmenu(this.onCellContextmenu, this);
            }

            if (this._iColumnCount === null) {
                this._iColumnCount = oTable.getVisibleRowCount();
            }

            // 전역변수의 row 갯수 기준을 넘어가면 rowcountmode를 자동으로 하여 넘치는것을 방지
            // 전역변수의 row 갯수 기준 이하면 rowcountmode를 수동으로 하고, 각 데이터의 길이로 지정
            if (aData.length > this._iColumnCount) {
                oTable.setVisibleRowCountMode("Auto");
            } else {
                oTable.setVisibleRowCountMode("Fixed");
                oTable.setVisibleRowCount(aData.length);
            }
        },

        /**
         * 테이블 병합
         */
        _setTableMerge: async function () {
            const oTable = this.byId("plan_sale");

            Modules.setTableMergeWithAltColor(oTable);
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
         * 계획비 레벨별 설정(Column Visible 처리)
         * @param {Object} oEventData 
         */
        _setPlanRatio: function (oEventData, bSet) {
            //let bVisible = ["lv1","lv2"].some((sLevel) => sLevel === oEventData.org_level)
            let bVisible = ["lv1"].some((sLevel) => sLevel === oEventData.org_level)
            this.getView().setModel(new JSONModel({ratio: !bSet || bVisible}),"planModel");
        },

        /**
         * 필드 Formatter
         * @param {*} iValue 기본값
         * @param {*} sType 
         * @param {String} sTooltip 
         * @returns 
         */
        onFormatValue: function (iValue, sType, sTooltip) {
            return Modules.valueFormat(sType, iValue, '', sTooltip)
        },
        onFormatInfoLabel: function (iValue1, sType) {
            return Modules.infoLabelFormat(iValue1, '', sType);
        },
        /**
         * 셀 클릭 이벤트 핸들러
         */
        onCellClick: function (oEvent) {
            const table_id = oEvent.getSource().getId();
            var result = InteractionUtils.processTableCellClick(this, oEvent, table_id);
            this._lastClickedCellInfo = result.cellInfo;

            this._excludeClick = false;

            // 선택된 행의 org_id 추출
            var oTable = this.byId(table_id);
            var iRowIndex = oEvent.getParameter("rowIndex");
            var oRowContext = oTable.getContextByIndex(iRowIndex);
            var oRowData = oRowContext ? oRowContext.getObject() : null;

            // org_id, org_name 저장 (fallback으로 세션 데이터 사용)
            var oSessionData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            this._selectedOrgId = oRowData && oRowData.org_id ? oRowData.org_id : oSessionData.orgId;
            this._selectedOrgName = oRowData && oRowData.org_name ? oRowData.org_name : oSessionData.orgNm;
            this._selectedType = oRowData.type;

            // Account일 때
            this._selectedAccountCd = oRowData.account_cd
            this._selectedAccountNm = oRowData.account_nm

            // 합계 클릭 금지 
            if (oRowData.org_name === "합계" || oRowData.account_nm === "합계" || oRowData.org_name === "기타" || oRowData.account_nm === "기타") {
                this._excludeClick = true;
            }

            // 첫번째 열 클릭 금지
            if (result.cellInfo && result.cellInfo.columnIndex === 0) {
                this._excludeClick = true;
            }

            // true가 아닐 때만 마지막으로 유효성 검사
            if (!this._excludeClick) {
                this._excludeClick = !Modules.checkAiPopupDisplay(oRowData, ["forecast_value", "secured_value", "not_secured_value"]);
            }
        },

        /**
         * 셀 우클릭 이벤트 핸들러 - AI 분석 실행
         */
        onCellContextmenu: function (oEvent) {
            oEvent.preventDefault();

            // 클릭 이벤트 로직으로 org_id 추출
            this.onCellClick(oEvent);

            if (this._excludeClick) {
                return
            }

            // 현재 선택된 sub_key, sub_text 반환
            this._sSelectedKey = this.getOwnerComponent().getModel("uiModel").getProperty("/sub_key");
            this._selectedSubTitle = this.getOwnerComponent().getModel("selectModel").getData().find(oData => oData.sub_key === this._sSelectedKey)?.sub_text;

            // 분석 데이터 준비
            const oAnalysisData = this._prepareAnalysisData();

            //aireport에서 불러들일 값을 sessionStorage에 저장
            sessionStorage.setItem("aiModel",
                JSON.stringify({
                    orgId: this._selectedOrgId,
                    orgNm: this._selectedOrgName,
                    type: this._selectedType,
                    subTitle: this._selectedSubTitle,
                    subKey: this._sSelectedKey,
                    accountCd: this._selectedAccountCd,
                    accountNm: this._selectedAccountNm,
                })
            )

            // AI Report 에 전역 모델 전달
            this._aiPopupManager._setModel(this.getOwnerComponent().getModel("pl"), "pl")

            // 팝업 표시 및 분석 ID 획득
            const sAnalysisId = this._aiPopupManager.showLoadingPopup(
                oAnalysisData.tokenData,
                "planSaleMarginTableAiReport",
                this
            );

            // AI 분석 시작
            this._startAnalysis(oEvent, oAnalysisData.params, sAnalysisId);
        },

        _prepareAnalysisData: function () {
            var oSessionData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            var dYearMonth = new Date(oSessionData.yearMonth);

            var params = {
                year: String(dYearMonth.getFullYear()),
                month: String(dYearMonth.getMonth() + 1).padStart(2, "0"),
                org_id: this._selectedOrgId || oSessionData.orgId
            };

            var tokenData = {
                yearMonth: dYearMonth,
                orgName: this._selectedOrgName || oSessionData.orgNm,
                menuName: "매출/마진 상세",
                type: this._selectedType,
                subTitle: this._selectedSubTitle
            };

            if (this._sSelectedKey === "org_delivery") {  // Service 조직
                params = {
                    year: String(dYearMonth.getFullYear()),
                    month: String(dYearMonth.getMonth() + 1).padStart(2, "0"),
                    org_id: this._selectedOrgId || oSessionData.orgId,
                    org_tp: 'delivery'
                };
            }

            else if (this._sSelectedKey === "org_account") {   // Biz 조직
                params = {
                    year: String(dYearMonth.getFullYear()),
                    month: String(dYearMonth.getMonth() + 1).padStart(2, "0"),
                    org_id: this._selectedOrgId || oSessionData.orgId,
                    org_tp: 'account'
                };
            }

            else if (this._sSelectedKey === "account") { // Account 고객
                params = {
                    year: String(dYearMonth.getFullYear()),
                    month: String(dYearMonth.getMonth() + 1).padStart(2, "0"),
                    org_id: oSessionData.orgId,
                    account_cd: this._selectedAccountCd
                };

                tokenData = {
                    yearMonth: dYearMonth,
                    orgName: this._selectedAccountNm,
                    menuName: "매출/마진 상세",
                    type: this._selectedType,
                    subTitle: this._selectedSubTitle,
                };
            }

            return { params, tokenData };
        },

        /**
         * AI 분석 시작
         * @private
         */
        _startAnalysis: function (oEvent, oParams, sAnalysisId) {
            // 테이블에 바인딩된 _sBindingPath를 기반으로 함수명 반환
            const oTable = oEvent.getSource();
            let sBindingPath = oTable._sBindingPath;
            let func_nm = sBindingPath.split("/")[1].split("(")[0];

            // sub_key가 account인 경우
            if (this._sSelectedKey === "account") {
                func_nm = "get_plan_cstco_by_biz_account_dt"
            }

            // 1단계: 인터랙션 처리
            InteractionUtils.handleTableInteraction(this, oEvent, oTable.getId(), {
                gridName: "매출/마진 상세",
                viewName: "plan_sale",
                viewTitle: "매출/마진 상세 테이블",
                storageType: "session",
                storageKey: "initSearchModel",
                selectedCell: this._lastClickedCellInfo,
                params: oParams,
                functionName: func_nm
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