
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/Item",
], (Controller, JSONModel, Item) => {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.Input} Input
     * @typedef {sap.ui.model.json.JSONModel} JSONModel
     */
    return Controller.extend("bix.master.faq.controller.Main", {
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
            const aToolbar = this.byId('toggleContainer').getContent();
           
            const sHash = oEvent.getParameter('arguments')['page'];

            if (!sHash || sHash === 'faq') {
                aToolbar[0].firePress();  // 'fAQ' 첫 페이지 고정
                this.getOwnerComponent().getRouter().navTo("Main", { page: 'faq' });

            } else if (sHash === 'inquiry') {
                aToolbar[1].firePress();  // '문의 하기'  페이지 고정
            }
        },

        /**
        * 페이지 카테고리 토글버튼에 따른 검색
        * @param {*} oEvent 
        * @returns 
        */
        onTogglePress: async function (oEvent) {
            let sTitle, sCodeModel;
            const aToolbar = this.byId('toggleContainer').getContent();

            // 선택된버튼을 제외하고는 pressed false로 변경
            aToolbar.forEach((oControl) => {
                oControl.setPressed(false);
            })

            oEvent.getSource().setPressed(true);
            const oSelect = this.byId('category');
            const sPressedKey = oEvent.getSource().getText();
            switch (sPressedKey) {
                case 'FAQ': sTitle = 'FaqMain'
                    sCodeModel = "cm>/GetCodeItemView(category=\'faq_type\')/Set" // 카테고리
                    this.getOwnerComponent().getRouter().navTo("Main", { page: 'faq' });
                    break;
                case '문의 하기': sTitle = 'InquiryMain'
                    sCodeModel = "cm>/GetCodeItemView(category=\'inquiry_type\')/Set" // 문의 유형
                    this.getOwnerComponent().getRouter().navTo("Main", { page: 'inquiry' });
                    break;
            }
            //코드 아이템 로드

            oSelect.bindItems({
                path: sCodeModel,
                template: new Item({
                    key: "{cm>item_ID}",
                    text: "{cm>name}"
                })
            });

            const oModel = this.getView().getModel('visibleModel');
            oModel.setProperty('/table', sTitle);
            oModel.setProperty('/label', sPressedKey);

            const oView = this.byId(sTitle)
            if (oView) {
                const oController = oView.getController();
                oController.onSearch();
            }

        },

        _setCodeModel: async function () {
            const oModel = this.getOwnerComponent().getModel('cm');
            const oCodeContext = oModel.bindContext("/GetCodeItemView(category='')/Set");
            const oCodeData = await oCodeContext.requestObject();
            this.getView().setModel(new JSONModel(oCodeData.value), "codeModel");
        },


        onSearch: function (oEvent, sFlag) {
            const oModel = this.getView().getModel('visibleModel');
            const oView = this.byId(oModel.getData().table)
            if (oView) {
                const oController = oView.getController();
                oController.onSearch(oEvent, sFlag);
            }
        },

        /**
         * 검색창 검색 이벤트
         * @param {Event} oEvent 
         */
        // onSearch: function (oEvent, sFlag) {
        //     let oSearchData = this.getView().getModel("searchModel").getData();
        //     let ofaqTable = this.byId("faqTable");
        //     let aFilters = [];

        //     //검색 선택시 
        //     if (sFlag === "search") { //필터 추가 
        //         if (oSearchData.title) {
        //             aFilters.push(
        //                 new Filter({
        //                     path: "title",
        //                     operator: FilterOperator.Contains,
        //                     value1: oSearchData.title,
        //                     caseSensitive: false,
        //                 })
        //             )
        //         }
        //         // category
        //         //53875de0-2830-4976-a1ef-10e07a36919c 는 전체 선택의  category ID
        //         if (oSearchData.category && oSearchData.category !== "53875de0-2830-4976-a1ef-10e07a36919c") {
        //             aFilters.push(
        //                 new Filter("category_ID", FilterOperator.EQ, oSearchData.category)
        //             );
        //         }
        //     } else {//초기화 혹은 시작시

        //         //53875de0-2830-4976-a1ef-10e07a36919c 는 전체 선택의  category ID
        //         this.byId("category").setSelectedKey("53875de0-2830-4976-a1ef-10e07a36919c");
        //         this.getView().setModel(new JSONModel(), "searchModel");
        //     }

        //     //삭제 유무 기본적으로 체크
        //     aFilters.push(
        //         new Filter("delete_yn", FilterOperator.NE, true),
        //         new Filter("use_yn", FilterOperator.NE, false)
        //     )


        //     // 테이블 바인딩
        //     ofaqTable.bindRows({
        //         path: "/faqHeaderView",
        //         filters: aFilters,
        //         //createdAt 기준으로 sort
        //         sorter: new Sorter("createdAt", true),
        //         parameters: {
        //             $count: true
        //         },
        //         events: {
        //             dataRequested: function () {
        //                 ofaqTable.setBusy(true);
        //             }.bind(this),
        //             dataReceived: function (oEvent) {
        //                 // Account Table Title 설정 count 
        //                 let oHeaderContext = oEvent.getSource().getHeaderContext();
        //                 this.byId("faqTitle").setBindingContext(oHeaderContext);

        //                 if (sFlag === "search") { //검색 성공 메세지
        //                     MessageToast.show("검색이 완료되었습니다.")
        //                 } else if (sFlag === "refresh") { //초기화 버튼시 메세지
        //                     MessageToast.show("검색조건이 초기화되었습니다.")
        //                 }
        //                 ofaqTable.setBusy(false);
        //             }.bind(this),
        //         },
        //     })

        //     //스크롤 상단으로 초기화
        //     let oScroll = ofaqTable._getScrollExtension().getVerticalScrollbar();
        //     oScroll?.scrollTo(0, 0);
        // },
    });
});