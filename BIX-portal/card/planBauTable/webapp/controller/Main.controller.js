sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
], function (Controller, EventBus) {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.Select} Select
     */
    return Controller.extend("bix.card.planBauTable.controller.Main", {
        /**
         * @type {sap.ui.core.EventBus} 글로벌 이벤트버스
         */
        _oEventBus: EventBus.getInstance(),

        /**
         * @type {Object} 검색 조건 저장
         */
        _oSearchData: {},

        onInit: function () {
            this._asyncInit();

            // EventBus 수신
            this._oEventBus.subscribe("pl", "search", this._getEventBus, this);
            this._oEventBus.subscribe("pl", "detailSelect", this._getEventBus, this);
        },

        /**
         * 콘솔 에러를 방지하기 위한 메소드
         */
        _asyncInit: async function () {
            // 초기 JSON 모델 설정
            await this._setModel().then(() => {
                // 테이블 바인딩
                this._bindTable();
            });
        },

        /**
         * JSON 모델 설정
         */
        _setModel: async function () {
            this.byId("panel").setBusy(true);
            
            // 검색 조건
            let oSearchData = JSON.parse(sessionStorage.getItem("initSearchModel"));

            // 현재 해시를 기준으로 DB에서 Select에 들어갈 카드 정보를 불러옴
            let oHashData = this.getOwnerComponent().oCard.getModel("hashModel").getData();

            let sSelectPath = `/pl_content_view(page_path='${oHashData.page}',position='detail',grid_layout_info=null,detail_path='${oHashData.detail}',detail_info='${oHashData.detailType}')/Set`;

            // 로직에 따라서 조직 필터링
            let aOrgFilter = [`(length(sub_key) gt 0 and sub_key ne 'org_delivery' and sub_key ne 'org_account' and sub_key ne 'org')`];
            if (oSearchData.org_level === "lv1" || oSearchData.org_level === "lv2") {   // lv1 또는 lv2
                aOrgFilter.push(`(sub_key eq 'org_delivery' or sub_key eq 'org_account')`);
            } else if ((oSearchData.org_level === "lv3" && oSearchData.org_tp === "hybrid") || oSearchData.org_tp === "account") {  // CCO 및 Biz 조직
                aOrgFilter.push(`(sub_key eq 'org_account')`);
            } else {    // 그 외
                aOrgFilter.push(`(sub_key eq 'org')`);
            };

            // 조직 필터링 배열을 문자열로 변경
            let sOrgFilter = aOrgFilter.join(" or ");

            // SelectModel 데이터 호출
            let oSelectModel = this.getOwnerComponent().getModel("selectModel");

            const oListBinding = this.getOwnerComponent().getModel("cm").bindList(sSelectPath, null, null, null, {
                $filter: sOrgFilter
            });

            let aSelectContexts = await oListBinding.requestContexts();
            let aSelectData = aSelectContexts.map(oContext => oContext.getObject());
            
            // 카드 정보를 selectModel로 설정 (sub_key, sub_text)
            if (oSearchData.org_level !== "lv1" && oSearchData.org_level !== "lv2") {
                // lv2 하위 조직에 대해서 Biz 조직, Service 조직 텍스트를 [조직]으로 변경
                let aOrgData = aSelectData.find(data => data.sub_key === 'org_delivery' || data.sub_key === 'org_account')
                if (!!aOrgData) {
                    let aOrgSubText = aOrgData.sub_text.split(' ');
                    aOrgData.sub_text = aOrgSubText[aOrgSubText.length - 1];
                }
            }
            oSelectModel.setData(aSelectData);

            // 기본적으로 해시의 detailSelect를, 유효하지 않으면 첫 번째 항목의 테이블을 보여줌
            let sDetailSelect = oHashData["detailSelect"];
            if (aSelectData.find(oData => oData.sub_key === sDetailSelect)) {
                this.getOwnerComponent()?.getModel("uiModel").setProperty("/sub_key", sDetailSelect);
            } else {
                this.getOwnerComponent().getModel("uiModel").setProperty("/sub_key", aSelectData[0]?.sub_key);
            }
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
         * Select 변경 이벤트
         * @param {Event} oEvent 
         */
        onUiChange: async function (oEvent) {
            // 선택한 key로 화면에 보여줄 테이블을 결정
            let oSelect = /** @type {Select} */ (oEvent.getSource());
            let sKey = (oSelect).getSelectedKey();
            let oUiModel = this.getOwnerComponent().getModel("uiModel");
            oUiModel.setProperty("/sub_key", sKey);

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

            // 테이블 바인딩
            this._bindTable();
        },

        /**
         * EventBus 수신 메소드
         * @param {String} sChannelId 
         * @param {String} sEventId 
         * @param {Object} oEventData 
         */
        _getEventBus: async function (sChannelId, sEventId, oEventData) {
            // DOM이 없는 경우 Return
            // let oDom = this.getView().getDomRef();
            // if (!oDom) return;

            // 새로운 검색 조건이 같은 경우 return
            // let oStorageData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            // let aKeys = Object.keys(oStorageData);
            // let isDiff = aKeys.find(sKey => oStorageData[sKey] !== this._oSearchData?.[sKey]);
            // if (!isDiff) return;

            // uiModel의 detailSelect 업데이트
            if (!this.getOwnerComponent()) return;
            this.getOwnerComponent().getModel("uiModel").setProperty("/sub_key", oEventData["detailSelect"]);

            // Event ID에 따른 로직
            if (sEventId === "search") {    // 검색 조건 변경
                await this._setModel();
            } else if (sEventId === "detailSelect") {   // 뒤, 앞으로 가기로 인한 Detail 탭 변경

            }

            // 테이블 바인딩
            this._bindTable();
        },

        /**
         * view 및 controller에 테이블 바인딩 EventBus 송신
         * @param {String} sChannelId 
         * @param {String} sEventId 
         * @param {Object} oEventData 
         */
        _bindTable: async function (sChannelId, sEventId, oEventData) {
            // 새로운 검색 조건 저장
            let oStorageData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            this._oSearchData = oStorageData;

            // 선택한 sub_key
            let oUiModel = this.getOwnerComponent().getModel("uiModel");
            let sKey = oUiModel.getProperty("/sub_key");

            // 카드 이름
            let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
            let sCardName = sComponentName.split(".").pop();

            // 선택한 sub_key에 해당하는 테이블에만 EventBus 발송
            this._oEventBus.publish("pl", `${sCardName}_${sKey}`, this._oSearchData);

            this.byId("panel").setBusy(false);
        },
    });
});