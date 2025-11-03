sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/EventBus",
    "bix/common/library/control/Modules",
    "sap/ui/table/Column",
    "sap/m/Label",    
    "sap/m/Text",
], function (Controller, JSONModel, EventBus, Modules, Column, Label, Text) {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     */
    return Controller.extend("bix.card.planDTSalesTable.controller.task_year", {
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
            const sBindingPath = `/get_forecast_dt_task_year_oi(year='${iYear}',month='${sMonth}',org_id='${oEventData.orgId}')`;

            await oPlModel.bindContext(sBindingPath).requestObject()
                .then(async (oResult) => {
                    // Empty 상태 설정 및 BindingPath를 테이블 변수 _sBindingPath로 설정
                    let oBox = oTable.getParent();

                    // Empty 상태 설정
                    Modules.displayStatusForEmpty(oTable, oResult.value, oBox);

                    // _sBindingPath 설정
                    oTable._sBindingPath = sBindingPath;

                    // 모델 바인딩 (테이블 당 하나의 모델만 사용하므로 따로 view에 모델을 선언하지 않고 각 테이블에 JSONModel을 바인딩)
                    oTable.setModel(new JSONModel(oResult.value));

                    // 테이블 컬럼 설정
                    this._setTableColumn();

                    // 테이블 로우 셋팅
                    this._setVisibleRowCount(oResult.value);
                })
                .catch((oErr) => {
                    // 추후 호출 분리 필요
                    let oBox = oTable.getParent();
                    Modules.displayStatusForError(oTable, oErr, oBox);
                });

            this.byId("table")?.setBusy(false);
        },

        /**
         * 테이블 Column 설정
         */
        _setTableColumn: function () {
            const oTable = this.byId("table");
            const oTaskData = oTable.getModel().getData();
            const oTaskColumns = ["name", "total_sale"];

            let sTaskYear;
            if (oTaskData[0]) {
                sTaskYear = Object.keys(oTaskData[0]).filter(key => /^\d{4}$/.test(key));
            } else {
                sTaskYear = ['2024', '2025', '2026', '2027', '2028', '2029', '2030'];
            }

            //임시처리
            oTaskColumns.splice(1, 0, ...sTaskYear);
            oTable.removeAllColumns();

            oTaskColumns.forEach(key => {
                let sKey = key
                let oColumn = new Column({
                    hAlign: 'Center',
                    width: key === 'name' ? '12rem' : '7rem',
                    label: new Label({
                        text: key === 'total_sale' ? '합계' : key === 'name' ? '과제' : key,
                        wrapping: false
                    }),
                    template: new Text({
                        emptyIndicatorMode: "On",
                        text: {
                            parts: [
                                { path: sKey, targetType: 'any' },
                                { value: '' }
                            ],
                            formatter: key === 'name' ? undefined : this.onFormatValue
                        },
                        tooltip: {
                            parts: [
                                { path: sKey, targetType: 'any' },
                                { value: 'tooltip' }
                            ],
                            formatter: this.onFormatValue
                        },
                        wrapping: false,
                        width: '100%',
                        textAlign: key === 'name' ? 'Begin' : 'End'
                    })
                })
                oTable.addColumn(oColumn);
            })
            oTable.bindRows("/");
        },        

        /**
         * 
         * @param {Array} aData 
         */
        _setVisibleRowCount: function (aData) {
            let oTable = this.byId("table");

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
         * 필드 Formatter
         * @param {String} sTooltip 
         * @param {*} iValue 기본값
         */
        onFormatValue: function (iValue, sTooltip) {
            return Modules.valueFormat('', iValue, '', sTooltip)
        },
    });
});