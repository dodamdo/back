sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "bix/common/library/control/Modules",
    "sap/ui/model/Sorter",
    "sap/m/MessageToast",
    "sap/ui/core/format/DateFormat",
], (Controller, JSONModel, Filter, FilterOperator, Modules, Sorter, MessageToast, DateFormat) => {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.Input} Input
     * @typedef {sap.ui.model.json.JSONModel} JSONModel
     */
    return Controller.extend("bix.master.faq.controller.InquiryMain", {
        /**
         * 초기 실행 메소드
         */
        onInit: function () {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("Main");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        /**
         * 프로젝트 목록 페이지 라우팅 시 실행 코드
         */
        onMyRoutePatternMatched: async function (oEvent) {
            // 검색창 초기화
            this.getView().setModel(new JSONModel(), "searchModel");

        },

        /**
         *  문의 생성을 위한 코드 값 모델 바인딩
         */
        _setCodeItemModel: async function (aRows) {
            const oModel = this.getOwnerComponent().getModel('cm');
            const oCodeData = await Modules.getBindListData(oModel, "/GetCodeItemView(category='inquiry_status')/Set");
            oCodeData.forEach(oItem => {
                if (oItem.name === '답변 대기') {
                    this.STATUS_WAITING = oItem.item_ID;
                } else {  // 답변 완료
                    this.STATUS_COMPLETED = oItem.item_ID;
                }
            })
        },

        _setJSONMOdel: async function (aRows) {
            const oModel = this.getOwnerComponent().getModel('cm');

            const [aStatus, aType] = await Promise.all([
                Modules.getBindListData(oModel, "/GetCodeItemView(category='inquiry_status')/Set"),
                Modules.getBindListData(oModel, "/GetCodeItemView(category='inquiry_type')/Set")
            ])

            const statusMap = new Map(aStatus.map(it => [String(it.item_ID), it.name]));
            const typeMap = new Map(aType.map(it => [String(it.item_ID), it.name]));

            aRows.forEach(oRow => {
                oRow.status = statusMap.get(String(oRow.status_ID)) || '';
                oRow.type = typeMap.get(String(oRow.category_ID)) || '';
            })
            return aRows;
        },

        _bindTable: async function (aFilter, sFlag) {
            await this._setCodeItemModel();
            const oModel = this.getOwnerComponent().getModel('cm');

            const oParam = {
                $expand: 'reply'
            }

            const oSorter = new Sorter('createdAt', true);

            const oBindingData = await Modules.getBindListData(oModel, "/QuestionAnswer", null, oSorter, aFilter, oParam);

            const aData = await this._setJSONMOdel(oBindingData);
            const aLastData = await this._setHighlightModel(aData);

            this.getView().setModel(new JSONModel(aLastData), 'inquiryTableModel');


            sFlag === 'search'
                ? MessageToast.show('검색이 완료됐습니다.') : sFlag === 'refresh'
                    ? MessageToast.show('초기화가 완료됐습니다.') : ''
        },

        _setHighlightModel: function (aData) {
            const status = this.STATUS_WAITING;

            aData.forEach(oParent => {

                if (oParent.reply.length > 0) {

                    const oLatest = oParent.reply.sort(
                        (a, b) => new Date(b.createAt).getTime() - new Date(a.createAt).getTime()
                    )[0];
                    // 최근 문의한 데이터가 '답변 대기' 상태면 success
                    if (oLatest?.status_ID === status) {
                        oParent.highlight = 'Warning';
                    } else {
                        oParent.highlight = 'None';
                    }
                } else {
                    oParent.highlight = 'None';
                }
            })
            return aData;
        },

        /**
         * 검색창 검색 이벤트
         * @param {String} sFlag search : 검색, refresh : 초기화 
         */
        onSearch: async function (oEvent, sFlag) {
            let aFilters = [];
            // 초기화 시
            if (sFlag === "refresh") {
                this.getOwnerComponent().setModel(new JSONModel(), "searchModel");
            } else if (sFlag === "search") {
                const oSearchData = this.getOwnerComponent().getModel('searchModel').getData();
                if (oSearchData.title) {
                    aFilters.push(
                        new Filter('title', FilterOperator.Contains, oSearchData.title)
                    )
                }

                if (oSearchData.selectedKey) {
                    aFilters.push(
                        new Filter('category_ID', FilterOperator.EQ, oSearchData.selectedKey)
                    )
                }
            }

            aFilters.push(new Filter("Parent_ID", FilterOperator.EQ, null));
            this._bindTable(aFilters, sFlag);
        },

        /**
       * 페이지 이동
       * @param {Event} oEvent 
       * @param {String} sFlag create: 생성, detail: 상세
       */
        onNavigate: function (oEvent, sFlag) {
            let oContext = oEvent.getParameters()["rowContext"];
            let sId = oContext.getObject("ID");
            this.getOwnerComponent().getRouter().navTo("InquiryDetail", { id: sId });
        },

        /**
        *  문의상세  date Formatter
        * @param {String} sValue 2025. 10. 25. AM 09. 43. 03
        * @returns 
        */
        onDateFormat: function (sValue) {
            if (!sValue) return;
            const oDate = new Date(sValue);
            const oDateFormat = DateFormat.getDateTimeInstance({
                pattern: 'yyyy-mm-dd HH:mm:ss',
                UTC: true
            })
            return oDateFormat.format(oDate)
        },

    });
});