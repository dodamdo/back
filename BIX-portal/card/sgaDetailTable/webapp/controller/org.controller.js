sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/EventBus",
    "bix/common/ai/util/InteractionUtils",
    "bix/common/ai/service/AgentService",
    "bix/common/library/customDialog/AIPopupManager"
], function (Controller, JSONModel, Modules, EventBus, InteractionUtils, AgentService, AIPopupManager) {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.Select} Select
     */
    return Controller.extend("bix.card.sgaDetailTable.controller.org", {

        /**
         * @type {sap.ui.core.EventBus} 글로벌 이벤트버스
         */
        _oEventBus: EventBus.getInstance(),

        /**
         * @type {Number} 화면에 꽉 찬 테이블의 row 갯수
         */
        _iColumnCount: null,


        /**
         * @type {Object} 검색 조건 저장
         */
        _oSearchData: {},

        /**
         * @type {Array} View의 모든 테이블 배열
         */
        _aTableLists: [],

        onInit: function () {
            this._asyncInit();

            this._oEventBus.subscribe("pl", "search", this._bindTable, this);


            // //카드가 aireport에 로드된 경우 안의 값을 저장
            // var oSessionData = JSON.parse(sessionStorage.getItem("aiModel"));
            // this.type = oSessionData.type;
            // this.getView().setModel(new JSONModel({ type: this.type }), "setType");

            // if(oSessionData.type){
            //     this.getView().getModel("visibleModel").setProperty("/type",false);
            // }


            // AI 팝업 매니저 초기화
            this._aiPopupManager = new AIPopupManager();


        },
        _asyncInit: async function () {
            // 초기 JSON 모델 설정
            await this._setModel().then(() => {
                this._bindTable();
            });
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
         * JSON 모델 설정
         */
        _setModel: async function () {
            // 검색 조건
            let oSearchData = JSON.parse(sessionStorage.getItem("initSearchModel"));

            // 현재 해시를 기준으로 DB에서 Select에 들어갈 카드 정보를 불러옴
            let oHashData = this.getOwnerComponent().oCard.getModel("hashModel").getData();

            let sSelectPath = `/pl_content_view(page_path='${oHashData.page}',position='detail',grid_layout_info=null,detail_path='${oHashData.detail}',detail_info='${oHashData.detailType}')/Set`;

            // 로직에 따라서 조직 필터링
            const oListBinding = this.getOwnerComponent().getModel("cm").bindList(sSelectPath, null, null, null, {
                $filter: `length(sub_key) gt 0`
            });

            let aSelectContexts = await oListBinding.requestContexts();
            let aSelectData = aSelectContexts.map(oContext => oContext.getObject());

            this.getView().setModel(new JSONModel({ visible: false, type: true }), "visibleModel");

            // 카드 정보를 selectModel로 설정 (sub_key, sub_text)
            this.getView().setModel(new JSONModel(aSelectData), "selectModel");

            // 기본적으로 해시의 detailSelect를, 유효하지 않으면 첫 번째 항목의 테이블을 보여줌
            let sDetailSelect = oHashData["detailSelect"];
            if (aSelectData.find(oData => oData.sub_key === sDetailSelect)) {
                this.getOwnerComponent()?.setModel(new JSONModel({ tableKind: sDetailSelect }), "uiModel");
            } else {
                this.getOwnerComponent().setModel(new JSONModel({ tableKind: aSelectData[0]?.sub_key }), "uiModel");
            }
        },
        /**
         * Select 변경 이벤트
         * @param {Event} oEvent 
         */
        onUiChange: async function (oEvent) {
            // 선택한 key로 화면에 보여줄 테이블을 결정
            let oSelect = /** @type {Select} */ (oEvent.getSource());
            let sKey = (oSelect).getSelectedKey();
            let oUiModel = this.getOwnerComponent().getModel("uiModel");
            oUiModel.setProperty("/tableKind", sKey);

            // detailCard Component 반환
            let oCard = this.getOwnerComponent().oCard;
            let oCardComponent = oCard._oComponent;

            // PL 실적 hashModel에 detailSelect 업데이트
            let oHashModel = oCardComponent.getModel("hashModel");
            oHashModel.setProperty("/detailSelect", sKey);

            // PL 실적 Manifest Routing
            let oHashData = oHashModel.getData();
            let sRoute = (oHashData["page"] === "actual" ? "RouteActual" : "RoutePlan");
            oCardComponent.getRouter().navTo(sRoute, {
                pageView: oHashData["pageView"],
                detail: oHashData["detail"],
                detailType: oHashData["detailType"],
                orgId: oHashData["orgId"],
                detailSelect: oHashData["detailSelect"],
            });

            await this._setTableMerge();
        },

        /**
         * 셀 클릭 이벤트 핸들러
         */
        onCellClick: function (oEvent) {
            const table_id = oEvent.getSource().getId();
            var result = InteractionUtils.processTableCellClick(this, oEvent, table_id);
            this._lastClickedCellInfo = result.cellInfo;


            //부문이 선택된건지 확인
            this._seletedDivNm = false;

            //합계 행 선택 확인
            this._excludeTotalRows = false;
            //기타 좌우클릭 이벤트 제거             
            this._excludeClick = false;

            //initSearchModel에서 선택된 조직이 부문인 경우             
            this.singleRowAi = "";


            // 선택된 행의 org_id 추출
            var oTable = this.byId(table_id);
            var iRowIndex = oEvent.getParameter("rowIndex");
            var oRowContext = oTable.getContextByIndex(iRowIndex);
            var oRowData = oRowContext ? oRowContext.getObject() : null;
            // org_id, org_name 저장 (fallback으로 세션 데이터 사용)
            var oSessionData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            this._selectedOrgId = oRowData && oRowData.div_id ? oRowData.div_id : oSessionData.div_id;
            this._selectedOrgName = oRowData && oRowData.org_name ? oRowData.org_name : oSessionData.org_name;
            this._seletedType = oRowData.type;


            this._excludeClick = !Modules.checkAiPopupDisplay(oRowData, ["actual_curr_ym_value", "actual_last_ym_value"]);


            //합계 클릭 제거
            if (oRowData.org_name === "합계" || ["전사","자회사"].includes(oRowData.org_name)) {
                this._excludeTotalRows = true;
            }

            //기타 좌클릭 우클릭 이벤트 제거  
            if (["전사","자회사","기타"].includes(oRowData.org_name)) {
                this._excludeClick = true;
            }


            //선택된 부문 id 전체 합계 선택시 
            this._seletedDivId = oRowData.div_id;

            //부문 선택시 rowchange 미적용으로 따로 분류 
            const iColIndex = oEvent.getParameter("columnIndex");

            //첫번째 컬럼 선택시 
            if (iColIndex == 0) {

                //행선택 이벤트에서 분기를 주기 위한 값
                this._seletedDivNm = true;

                //type은 없는 걸로 해야 추후 aireport로 넘길때 3개의 구문이 모두 나오게됨
                this._seletedType = ""
            }

        },

        /**
         * 셀 우클릭 이벤트 핸들러 - AI 분석 실행
         */
        onCellContextmenu: function (oEvent) {
            oEvent.preventDefault();
            // 클릭 이벤트 로직으로 org_id 추출
            this.onCellClick(oEvent);


            var oSessionData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            var oSessionAiData = JSON.parse(sessionStorage.getItem("aiModel"));

            //첫번째컬럼 || 합계  ||기타 선택방지 
            if (this._seletedDivNm || this._excludeTotalRows || this._excludeClick) {
                return
            }

            // 분석 데이터 준비
            const oAnalysisData = this._prepareAnalysisData();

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
                    subKey: 'org'
                })
            )

            let sType;
            if (this._seletedType === "INVEST") {
                sType = "inv";
            } else if (this._seletedType === "EXPENSE") {
                sType = "exp";
            }

            if (sType) {
                this._SettingDetailTable(this._selectedOrgId, sType)
            }

            // AI Report 에 전역 모델 전달
            this._aiPopupManager._setModel(this.getOwnerComponent().getModel("sga"), "sga")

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
        _prepareAnalysisData: function () {
            var oSessionData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            var dYearMonth = new Date(oSessionData.yearMonth);

            const params = {
                year: String(dYearMonth.getFullYear()),
                month: String(dYearMonth.getMonth() + 1).padStart(2, "0"),
                org_id: this._selectedOrgId || oSessionData.orgId
            };


            var tokenType

            if (this._seletedType === "LABOR") {//인건비
                tokenType = "인건비"
            } else if (this._seletedType === "EXPENSE") {//경비
                tokenType = "경비"
            } else if (this._seletedType === "INVEST") {//투자비
                tokenType = "투자비"
            }

            const tokenData = {
                yearMonth: dYearMonth,
                orgName: this._selectedOrgName || oSessionData.orgNm,
                menuName: "SG&A 상세",
                type: tokenType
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
                gridName: "SG&A 상세2",
                viewName: "actual_sga",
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

        /**
         * 테이블 바인딩
         * @param {String} sChannelId 
         * @param {String} sEventId 
         * @param {Object} oData 
         */
        _bindTable: async function (sChannelId, sEventId, oData) {
            let oTable = this.byId("actual_sga");
            if (!oTable) return;

            this.getView().setModel(new JSONModel({ visible: false }), "visibleModel");
            // 새로운 검색 조건이 같은 경우 return
            oData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            let aKeys = ['orgId', 'yearMonth'];

            let isDiff = aKeys.find(sKey => oData[sKey] !== this._oSearchData[sKey]);
            if (!isDiff) return;

            // 새로운 검색 조건 저장
            this._oSearchData = oData;

            // 검색 파라미터 
            this._setBusy(true);

            let dYearMonth = new Date(oData.yearMonth);
            let iYear = dYearMonth.getFullYear();
            let sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");
            let sOrgId = oData.orgId;

            const oSgaModel = this.getOwnerComponent().getModel("sga");
            let aBindingPath = [];
            aBindingPath.push(`/get_actual_sga(year='${iYear}',month='${sMonth}',org_id='${sOrgId}')`)

            await Promise.all(
                aBindingPath.map(sPath => oSgaModel.bindContext(sPath).requestObject()))
                .then((aResults) => {
                    let oBox = oTable.getParent();

                    // Empty 상태 설정
                    Modules.displayStatusForEmpty(oTable, aResults[0].value, oBox);

                    // _sBindingPath 설정
                    oTable._sBindingPath = aBindingPath[0];

                    // 테이블에 모델 바인딩
                    oTable.setModel(new JSONModel(aResults[0].value));

                    // 테이블 로우 셋팅
                    this._setVisibleRowCount(aResults);
                })
                .catch((oErr) => {
                    // 추후 호출 분리 필요
                    // this._aTableLists.forEach((sTableId, index) => {
                    // let oTable = this.byId(sTableId);
                    // let oBox = oTable.getParent();
                    //Module.displayStatusForError(oTable, oErr, oBox);
                    // })
                });

            await this._setTableMerge();
            this._setBusy(false);
        },

        _setBusy: function (bType) {
            // 모든 박스 setBusy 설정
            let oBox = this.byId("actual_sga");
            oBox.setBusy(bType);
        },

        /**
         * odata 호출 및 데이터 구성
         */
        _callDataSgaTable: async function () {
            // 새로운 검색 조건이 같은 경우 return
            let oData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            let aKeys = ['orgId', 'yearMonth'];
            let isDiff = aKeys.find(sKey => oData[sKey] !== this._oSearchData[sKey]);
            if (!isDiff) return;

            // 새로운 검색 조건 저장
            this._oSearchData = oData;

            // 검색 파라미터
            this.getView().setBusy(true);

            let dYearMonth = new Date(oData.yearMonth);
            let iYear = dYearMonth.getFullYear();
            let iLastYear = dYearMonth.getFullYear() - 1;
            let iMonth = dYearMonth.getMonth() + 1;
            let sOrgId = oData.orgId;

            let oAiData = JSON.parse(sessionStorage.getItem("aiModel"));

            //aimodel에 iorg값이 있는경우 그부분으로 테이블 세팅
            if (oAiData.orgId) {
                sOrgId = oAiData.orgId;
            } else {
                sOrgId = oData.orgId;
            }

            if (oAiData.singleRowAi) {
                sOrgId = oAiData.orgId
            }
        },

        _setVisibleRowCount: function (aResults) {
            // 테이블 아이디로 테이블 객체
            let oTable = this.byId("actual_sga");
            // let oTable = this.byId(this._aTableLists[i])
            // 처음 화면 렌더링시 table의 visibleCountMode auto 와 <FlexItemData growFactor="1"/>상태에서
            // 화면에 꽉 찬 테이블의 row 갯수를 전역변수에 저장하기 위함
            if (this._iColumnCount === null) {
                this._iColumnCount = oTable.getVisibleRowCount();
            }


            // 테이블 이벤트 등록
            if (oTable && !oTable?.mEventRegistry?.cellContextmenu) {
                oTable.attachCellClick(this.onCellClick, this);
                oTable.attachCellContextmenu(this.onCellContextmenu, this);
            }

            // 전역변수의 row 갯수 기준을 넘어가면 rowcountmode를 자동으로 하여 넘치는것을 방지
            // 전역변수의 row 갯수 기준 이하면 rowcountmode를 수동으로 하고, 각 데이터의 길이로 지정
            if (aResults[0].value.length > this._iColumnCount) {

                oTable.setVisibleRowCountMode("Auto")
            } else {
                oTable.setVisibleRowCountMode("Fixed")
                oTable.setVisibleRowCount(aResults[0].value.length)
            }
        },

        /**
         * 첫 번째 행 변경 이벤트
         * @param {sap.ui.base.Event} oEvent 
         */
        onFirstVisibleRowChanged: function (oEvent) {
            // 첫 번째 행이 변경된 테이블만 필드 병합
            this._setTableMerge();
        },

        /**
         * 테이블 병합
         */
        _setTableMerge: async function () {
            let oTable = this.byId("actual_sga");

            Modules.setTableMergeWithAltColor(oTable);
        },

        /**
         * 필드 Formatter
         * @param {*} sValue 기본값
         */
        onFormatTypeText: function (sValue) {
            if (!sValue) return;

            let sNewValue;
            switch (sValue) {
                case "EXPENSE":
                    sNewValue = "경비"
                    break;
                case "INVEST":
                    sNewValue = "투자비"
                    break;
                case "LABOR":
                    sNewValue = "인건비"
                    break;
                case "TOTAL":
                    sNewValue = "소계"
                    break;
            }

            return sNewValue;
        },

        //행선택 이벤트
        onRowSelectionChange: function (oEvent) {
            let aRowMergeInfo = Modules._tableRowGrouping(oEvent.getSource());

            if (!oEvent.getParameters()["rowContext"]) {
                return
            }
            let oData = oEvent.getParameters()["rowContext"].getObject();

            this.byId("subTableTitle").setText(oData.org_name)

            //기타 선택시 하단 테이블 이벤트 발생 막기
            // if (this._excludeClick) {
            //     return
            // }

            //부문선택의 경우
            if (this._seletedDivNm) {
                this._SettingDetailTable(oData['div_id'], "")
                let oTable = oEvent.getSource();
                Modules.setTableMergeWithAltColor(oTable, "sgaDetailTableModel");
            } else {// 나머지 컬럼 선택의 경우 
                //type이 inv,exp이냐 에 따라서 하단에 테이블 visible처림
                if (oData['type'] === "LABOR" || oData['type'] === "TOTAL" || this._excludeClick) {
                    this.getView().setModel(new JSONModel({ visible: false }), "visibleModel");
                } else {
                    this.getView().setModel(new JSONModel({ visible: true }), "visibleModel");
                    let sType = oData['type'] === "INVEST" ? "inv" : "exp";

                    //타입에 따른 디테일테이블 세팅
                    this._SettingDetailTable(oData['div_id'], sType)
                }
                let oTable = oEvent.getSource();


                // 테이블 로우 셋팅
                //this._setVisibleRowCount();
                //visible 처리로인해 테이블 다시 머지
                Modules.setTableMergeWithAltColor(oTable);
                Modules.setTableMergeWithAltColor(this.byId("actualSgaDetailTable"), "sgaDetailTableModel");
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
            let aResults = await oBinding.requestObject().catch((oErr) => {
                Modules.displayStatusForError(this.byId("actualSgaDetailTable"), oErr, this.getView());
            });;
            aResults = aResults.value;
            this.getView().setModel(new JSONModel(aResults), "sgaDetailTableModel");
            const oTable = this.byId("actualSgaDetailTable");
            let oBox = oTable.getParent();
            // Empty 상태 설정
            Modules.displayStatusForEmpty(oTable, aResults, oBox);

            oTable.setVisibleRowCountMode("Fixed")
            oTable.setVisibleRowCount(5)
            if (aResults.length < 5) {
                oTable.setVisibleRowCount(aResults.length)
            }

            this._setTableMerge();
            // this._setTableMerge(this._aTableLists);

            // odata 직접 호출 로직 구성.
            // await this._callDataSgaDetailTable(sType, sOrgId);

            // //console.log(oTable.getBinding("rows"));

            // 날짜 입력 값 받아 수정
            // let oTemp = { year: String(sYear).substring(2) };
            // this.getView().setModel(new JSONModel(oTemp), "tableYearModel");

            this.getView().setBusy(false);
        },


        closeDetailTable: function () {
            this.getView().setModel(new JSONModel({ visible: false }), "visibleModel");
            this._setTableMerge();
            // this._setTableMerge(this._aTableLists);
        },

        onFormatInfoLabel: function (iValue1, iValue2, sType) {
            return Modules.infoLabelFormat(iValue1, iValue2, sType);
        },
        onFormatValue: function (sType, iValue1, iValue2, sTooltip) {
            return Modules.valueFormat(sType, iValue1, iValue2, sTooltip)
        },
    });
});