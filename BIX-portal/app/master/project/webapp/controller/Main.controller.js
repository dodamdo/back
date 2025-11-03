sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/library",
    "sap/m/MessageToast",
], (Controller, JSONModel, Modules, coreLib, MessageToast) => {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.Input} Input
     * @typedef {sap.ui.model.json.JSONModel} JSONModel
     */
    return Controller.extend("bix.master.project.controller.Main", {
        /**
         * 초기 실행 메소드
         */
        onInit: function () {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteMain");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        /**
         * 프로젝트 목록 페이지 라우팅 시 실행 코드
         */
        onMyRoutePatternMatched: async function (oEvent) {
            const aToolbar = this.byId('toggleContainer').getContent();
            aToolbar[0].firePress();  // '프로젝트 도메인' 첫 페이지 고정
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
         * 페이지 카테고리 토글버튼에 따른 검색
         * @param {*} oEvent 
         * @returns 
         */
        onTogglePress: async function (oEvent) {
            let sTitle;
            const aToolbar = this.byId('toggleContainer').getContent();
            const sPressedKey = oEvent.getSource().getText();
            const sCurrentPage = this.getView().getModel('visibleModel').getData().table
            // 페이지 이동 전 수정한 데이터 있는지 확인
            const bUpdatedModel = await this._checkUpdatedData(sCurrentPage);

            if (bUpdatedModel) {
                const bConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 이동하시겠습니까?', '이동 확인');
                if (!bConfirm) return;
            }

            switch (sPressedKey) {
                case 'Account': sTitle = 'Account'
                    break;
                case '프로젝트 도메인': sTitle = 'ProjectDomain'
                    break;
                case '프로젝트 조직': sTitle = 'ProjectOrg'
                    break;
            }

            // 토글버튼 클릭 시 각 카테고리 마다 보여지는 요소 라벨
            const menuLabelConfig = {
                ProjectDomain: { label1: '프로젝트번호', label2: '' },
                Account: { label1: 'Account', label2: '고객사' },
                ProjectOrg: { label1: '프로젝트번호', label2: '프로젝트명', label3: '인터페이스출처', label4: '조직명' },
            }

            const menuGridConfig = {
                ProjectDomain: { label1: 'XL6 L6 M6 S12', search: 'XL6 L6 M6 S12' },
                Account: { label1: 'XL3 L3 M3 S12', label2: 'XL3 L3 M3 S12', search: 'XL6 L6 M6 S12' },
                ProjectOrg: { label1: 'XL3 L3 M3 S12', label2: 'XL3 L3 M3 S12', label3: 'XL3 L3 M3 S12', label4: 'XL3 L3 M3 S12', search: 'XL12 L12 M12 S12' },
            }

            const oLabels = menuLabelConfig[sTitle];
            const oGrids = menuGridConfig[sTitle];

            // 선택된버튼을 제외하고는 pressed false로 변경
            aToolbar.forEach((oControl) => {
                oControl.setPressed(false)
            })

            oEvent.getSource().setPressed(true);
            const oModel = this.getView().getModel('visibleModel')
            if (oModel) {
                oModel.setProperty('/tableTitle', sPressedKey)
                oModel.setProperty('/table', sTitle)
                oModel.setProperty('/labels', oLabels)
                oModel.setProperty('/grid', oGrids)
            }
            const oView = this.byId(sTitle)

            if (oView) {
                const oController = oView.getController();
                oController.onSearch(oEvent);
                oController._setTableScrollToTop();
            }
            this.getOwnerComponent().setModel(new JSONModel({}), "searchModel");
        },

        /**
         *   현재 수정 중인 데이터가 있는지 확인
         */
        _checkUpdatedData: async function (sCurrentPage) {
            const oV4Model = this.getOwnerComponent().getModel("cm");
            const aUpdatedGroupIds = [];
            switch (sCurrentPage) {
                case "Account":
                    aUpdatedGroupIds.push('account')
                    aUpdatedGroupIds.push('Customer');
                    break;
                case "ProjectDomain":
                    aUpdatedGroupIds.push('projectMaster')
                    break;
                case "ProjectOrg":
                    aUpdatedGroupIds.push('createProjectOrg')
                    break;
            }
            // updateGroupId 로 바인딩 된 컨텍스트가 변경이 하나라도 있는지 확인
            const bFlag = aUpdatedGroupIds.some(sId => { return oV4Model.hasPendingChanges(sId); })
            if (bFlag) {
                aUpdatedGroupIds.forEach(sId => oV4Model.resIdetChanges(sId));
                return true;
            }
            return false;
        },

        /**
         * 프로젝트 선택 시 view에 나오는 조직명 input change 이벤트
         * @param {*} oEvent 
         */
        onOrgSingleChange: function (oEvent) {
            const oSource = /** @type {Input} */ (oEvent.getSource());
            const sValue = oEvent.getParameters()["value"];
            const aItems = oSource.getSuggestionItems();
            const oSelectedItem = aItems.find(oItem => oItem.getText() === sValue);

            // 조직 데이터 중 입력한 조직 유효성 검사
            if (!oSelectedItem && sValue) {
                oSource.setValueState(coreLib.ValueState.Error);
            } else {
                oSource.setValueState(coreLib.ValueState.None);
            }
        },

    });
});