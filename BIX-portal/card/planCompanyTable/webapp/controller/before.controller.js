sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/EventBus",
    "bix/common/library/control/Modules"
], function (Controller, JSONModel, EventBus, Modules) {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.Select} Select
     * @typedef {sap.ui.table.Table} Table
     */
    return Controller.extend("bix.card.planCompanyTable.controller.before", {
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
            
            let sCardName = this.getOwnerComponent().getModel("uiModel").getProperty("/cardName");
            let sViewName = this.getView().getViewName().split(".").pop();
            this._oEventBus.subscribe("pl", `${sCardName}_${sViewName}`, this._bindTable, this);
        },
        _asyncInit: async function () {
            // 초기 JSON 모델 설정
            await this._setModel();
            // 테이블 바인딩
            this._bindTable();
        },
        onBeforeRendering() {
            this.bDialog = Modules.checkIsDialog(this);
        },

        /**
         * JSON 모델 설정
         */
        _setModel: async function () {
            // 현재 해시를 기준으로 DB에서 Select에 들어갈 카드 정보를 불러옴
            let oHashData = this.getOwnerComponent().oCard.getModel("hashModel").getData();

            let sSelectPath = `/pl_content_view(page_path='${oHashData.page}',position='detail',grid_layout_info=null,detail_path='${oHashData.detail}',detail_info='${oHashData.detailType}')/Set`;
            const oListBinding = this.getOwnerComponent().getModel("cm").bindList(sSelectPath, null, null, null, {
                $filter: `length(sub_key) gt 0`
            });
            let aSelectContexts = await oListBinding.requestContexts();
            let aSelectData = aSelectContexts.map(oContext => oContext.getObject());

            // 카드 정보를 selectModel로 설정 (sub_key, sub_text)
            this.getView().setModel(new JSONModel(aSelectData), "selectModel");

            // 기본적으로 해시의 detailSelect를, 유효하지 않으면 첫 번째 항목의 테이블을 보여줌
            let sDetailSelect = oHashData["detailSelect"];
            if (aSelectData.find(oData => oData.sub_key === sDetailSelect)) {
                this.getOwnerComponent()?.setModel(new JSONModel({tableKind: sDetailSelect}), "uiModel");
            } else {
                this.getOwnerComponent().setModel(new JSONModel({tableKind: aSelectData[0]?.sub_key}), "uiModel");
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

            // 선택한 항목의 테이블만 병합
            await this._setTableMerge();
        },

        _bindTable: async function (sChannelId, sEventId, oData) {
            let oTable = this.byId("plan_sale_sub_company_before");
            if (!oTable) return;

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

            const oPlModel = this.getOwnerComponent().getModel("pl");
            let aBindingPath = [];
            aBindingPath.push(`/get_forecast_sale_sub_company_pl(year='${iYear}',month='${sMonth}',org_id='${sOrgId}',type='preAdj')`)

            await Promise.all(
                aBindingPath.map(sPath => oPlModel.bindContext(sPath).requestObject()))
                .then((aResults) => {
                    let oBox = oTable.getParent();

                    // Empty 상태 설정
                    Modules.displayStatusForEmpty(oTable, aResults[0].value, oBox);

                    //정렬
                    aResults[0].value = aResults[0].value.sort((a, b) => a.display_order - b.display_order);

                    // _sBindingPath 설정
                    oTable._sBindingPath = aBindingPath[0];

                    // 테이블에 모델 바인딩
                    oTable.setModel(new JSONModel(aResults[0].value));

                    this._setVisibleRowCount(aResults);
                })
                .catch((oErr) => {
                    // 추후 호출 분리 필요
                    let oTable = this.byId('plan_sale_sub_company_before');
                    let oBox = oTable.getParent();
                    Modules.displayStatusForError(oTable, oErr, oBox);
                });

            await this._setTableMerge();
            this._setBusy(false)
        },

        /**
         * 테이블 첫 번째 행 변경 이벤트
         * @param {Event} oEvent 
         */
        onRowsUpdated: function (oEvent) {
            // 테이블 필드 병합
            this._setTableMerge();
        },

        _setBusy: function (bType) {
            // 모든 박스 setBusy 설정
            let oBox = this.byId('plan_sale_sub_company_before');
            oBox.setBusy(bType);
        },

        _setVisibleRowCount: function (aResults) {
            // 테이블 아이디로 테이블 객체
            let oTable = this.byId('plan_sale_sub_company_before')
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
            if (aResults[0].value.length > this._iColumnCount) {

                oTable.setVisibleRowCountMode("Auto")
            } else {
                oTable.setVisibleRowCountMode("Fixed")
                oTable.setVisibleRowCount(aResults[0].value.length)
            }
        },
        
         /**
         * 셀 우클릭 이벤트 핸들러 
         */
        onCellContextmenu: function (oEvent) {
            // oEvent.preventDefault();
        },
        onCellClick: function (oEvent) {
            // oEvent.preventDefault();
        },
        /**
         * 테이블의 첫 번째 행 변경 이벤트
         * @param {Event} oEvent 
         */
        onFirstVisibleRowChanged: function (oEvent) {
            // 첫 번째 행이 변경된 테이블만 필드 병합
            this._setTableMerge();
        },

        _setTableMerge: async function () {
            const oTable = this.byId('plan_sale_sub_company_before');
            Modules.setTableMergeWithAltColor(oTable);
        },

        onFormatInfoLabel: function (iValue1, iValue2, sType) {
            return Modules.infoLabelFormat(iValue1, iValue2, sType);
        },
        onFormatValue: function (iValue1, sType, sTooltip) {
            return Modules.valueFormat(sType, iValue1, '', sTooltip)
        },
    });
});