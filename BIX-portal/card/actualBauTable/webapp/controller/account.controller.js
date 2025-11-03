sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/EventBus",
    "bix/common/library/control/Modules",
], function (Controller, JSONModel, EventBus, Modules) {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     */
    return Controller.extend("bix.card.actualBauTable.controller.account", {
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
        },

        /**
         * 뒤로가기, 앞으로가기에 의해 변경된 URL에 따라 detailSelect 다시 설정
         * @param {String} sChannelId 
         * @param {String} sEventId 
         * @param {Object} oEventData 
         */
        _changeDetailSelect: function (sChannelId, sEventId, oEventData) {
            // DOM이 있을 때만 detailSelect를 변경
            let oDom = this.getView().getDomRef();
            if (oDom) {
                let sKey = oEventData["detailSelect"];
                this.byId("detailSelect").setSelectedKey(sKey);
            }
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
            // 새로운 검색 조건이 같은 경우 return
            let oStorageData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            let aKeys = ['orgId', 'yearMonth'];
            let isDiff = aKeys.find(sKey => oStorageData[sKey] !== this._oSearchData?.[sKey]);
            if (!isDiff) return;

            // 새로운 검색 조건 저장
            this._oSearchData = oStorageData;

            this.byId("table").setBusy(true);

            // 이전 데이터 보이지 않게 비우기
            oTable.setModel(new JSONModel([]));

            // 선택한 마감년월
            let dYearMonth = new Date(oStorageData.yearMonth);
            let iYear = dYearMonth.getFullYear();
            let sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");

            const oPlModel = this.getOwnerComponent().getModel("pl");
            const sBindingPath = `/get_actual_bau_account_detail(year='${iYear}',month='${sMonth}',org_id='${oStorageData.orgId}',org_tp='${oStorageData.org_tp}')`;

            await oPlModel.bindContext(sBindingPath).requestObject()
                .then(async (oResult) => {
                    // Empty 상태 설정 및 BindingPath를 테이블 변수 _sBindingPath로 설정
                    let oBox = oTable.getParent();

                    // Empty 상태 설정
                    Modules.displayStatusForEmpty(oTable, oResult.value, oBox);

                    // 계획비 레벨별 설정
                    this._setByGoal(oEventData);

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

            this.byId("table")?.setBusy(false);
        },

        /**
         * 
         * @param {Array} aData 
         */
        _setVisibleRowCount: function (aData) {
            let oTable = this.byId("table");
            if (!oTable) return;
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
            let oTable = this.byId("table");
            if (!oTable) return;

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
        _setByGoal: function (oEventData, bSet) {
            let bVisible = ["lv1","lv2"].some((sLevel) => sLevel === oEventData.org_level)
            this.getView().setModel(new JSONModel({ratio: !bSet || bVisible}),"goalModel");
        },

        /**
         * 필드 Formatter
         * @param {*} iValue1 기본값
         * @param {*} iValue2 기본값
         * @param {*} sType 
         * @param {String} sTooltip 
         * @returns 
         */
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
    });
});