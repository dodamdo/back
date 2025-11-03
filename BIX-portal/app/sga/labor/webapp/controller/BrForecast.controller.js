sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "bix/common/library/customDialog/OrgSingleSelect",
    "bix/common/library/control/Modules",
    "sap/ui/table/Column",
    "sap/m/Label",
    "sap/m/Text",
    "sap/ui/core/library",
], (Controller, JSONModel, MessageBox, MessageToast, OrgSingleSelect, Module, Column, Label, Text, coreLib) => {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.ui.model.json.JSONModel} JSONModel
     * @typedef {sap.m.DatePicker} DatePicker
     * @typedef {sap.m.Input} Input
     * @typedef {sap.m.Button} Button
     */
    return Controller.extend("bix.sga.labor.controller.BrForecast", {
        /**
         * 초기 실행 메소드
         */
        onInit: function () {
        },

        onSearch: async function () {
            

            // set Busy 설정
            let oTable = this.byId("table")
            oTable.setBusy(true)

            // 검색 조건
            let oSearchData = this.getOwnerComponent().getModel("searchModel").getData();

            // ex) 2025
            let iYear = oSearchData.yearMonth.getFullYear();
            // ex) 05
            let iMonth = String(oSearchData.yearMonth.getMonth() + 1).padStart(2, "0");

            // manifest의 pl Model : ../../odata/v4/pl_api/
            const oModel = this.getOwnerComponent().getModel("pl")
            
            // 인력추정 path
            const sPath = `/get_forecast_br(org_id='${oSearchData.orgId}',year='${iYear}',month='${iMonth}')`
            
            let oResult = await oModel.bindContext(sPath).requestObject();
            
            

            //테이블의 열과 행을 병합하는 Module.setTableMerge를 사용하기 위해서 직접 바인딩이 아닌 모델 바인딩 채택
            this.getView().setModel(new JSONModel(oResult.value), "brTableModel")
            

            //table 컬럼 중에 검색 조건에 따라 visible 처리용 모델
            let tableVisibleModel = {
                hdqt: true,     // 부문 칸
                div: true,      // 본부 칸
                team: true,     // 조직 칸
            }

            //get_forcast_br의 데이터 첫번째에 들어오는 값에 따라 분기 설정
            //검색 id와 데이터의 어떤 id가 같은지에 따라 visible 처리 분기
            if (oResult.value[1]) {
                // 검색 조건 중에 팀 검색을 진행할 경우 value 는 1개이므로 팀 대상아닌 다른 검색 대상 지정 할 경우
                // 소계 데이터가 가장 먼저 들어가므로, value[1]로 데이터 정리
                if (oSearchData.orgId === oResult.value[1].hdqt_id) {
                    tableVisibleModel.div = false
                    tableVisibleModel.hdqt = true
                    tableVisibleModel.team = true
                }
                // 팀대상 검색은 소계 데이터가 없으므로 첫번째 데이터 사용
            } else if (oResult.value[0]) {
                if (oSearchData.orgId === oResult.value[0].team_id) {
                    tableVisibleModel.div = false
                    tableVisibleModel.hdqt = false
                    tableVisibleModel.team = true
                }
            }

            // 테이블 ui용 모델 바인딩 : 열의 visible 처리 관련
            this.getView().setModel(new JSONModel(
                tableVisibleModel
            ), "tableVisibleModel")

            // 열에 visible 속성의 true 갯수에 따라서 병합 열 갯수 변동
            // visible로 2개의 열이 안보이게 될경우 setTableMerge의 컬럼 병합 갯수 지정에 변동을 대처하기 위해 사용
            let iMergeCount = Object.values(tableVisibleModel).filter(data => data).length
            
            // await Module.setTableMerge(oTable, "brTableModel", iMergeCount,oResult.value.length, this._iColumnCount);
            await Module.setTableMergeWithAltColor(oTable, "brTableModel",true);
            
            await this._setVisibleRowCount(oTable, oResult.value);

            // 테이블 스크롤 초기 설정 (수직, 수평)
            Module.resetTableScroll(oTable);

            // 테이블에 데이터가 없을 경우 띄우는 텍스트
            oTable.setNoData("데이터가 없습니다.");

            // table setBusy 해제                                  
            oTable.setBusy(false)
        },
        // rowupdate시 셀병합
        onRowsUpdated: function (oEvent) {
            let oTable = oEvent.getSource();
            let sModelName = oEvent.getSource().getBindingInfo("rows").model;
            Module.setTableMergeWithAltColor(oTable, sModelName,true);
        },
        /**
         * BillingRateDetailFragment 닫기 버튼
         */
        onBillingRateDetailDialogButton: function () {
            this._oBillingRateDetailDialog.close();
        },

        /**
         * 테이블 수치 Formatter
         * @param {any} iValue 
         * @param {String} sType 
         * @returns {String}
         */
        onFormatValue: function (iValue, iValue2, sType, sType2) {
            
            // 값이 없을 경우 indicator
            if (!iValue) { return; }

            if (sType === "percent") {
                return Module.valueFormat("BR", iValue)
            } else if (sType === "percent_goal") {
                return Module.valueFormat("BR", iValue / 100)
            } else if (sType === "tooltip_goal") {
                return Module.valueFormat("RoHC", iValue, null, "tooltip") + "%"
            } else if (sType === "tooltip") {
                return Module.valueFormat("RoHC", iValue * 100, null, "tooltip") + "%"
            } else if (sType === 'billion') {
                return Module.valueFormat("기타", iValue, null, null)
            } else if (sType === 'billion_tooltip') {
                return Module.valueFormat("billion", iValue, null, null)
            }
        },

        /**
         * 인력추정 상세 데이터 팝업 관련
         * @param {Event} oEvent 
         */
        onBillingRateDetailDialogOpen: async function (oEvent) {
            let oTable = this.byId("table");
            oTable.setBusy(true);

            // 선택된 열의 데이터 객체 추출
            const oBindingObject = oEvent.getParameters()["rowBindingContext"].getObject();

            // this._oOrgSingleSelectDialog가 없을 때 호출
            if (!this._oBillingRateDetailDialog) {
                // fragment위치를 위해 컨트롤러의 compent 주소 추출
                let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();

                // fragment 정보 셋팅
                const oDialog = await this.loadFragment({
                    id: "billingRateDetailDialog",
                    name: `${sComponentName}.view.fragment.BillingRateDetail`,
                    controller: this,
                })

                // Dialog를 변수에 저장
                this._oBillingRateDetailDialog = oDialog;

                // Dialog 모델 설정
                oDialog.setModel(new JSONModel({}), "uiModel");
                oDialog.setModel(new JSONModel({}), "detailModel");
            }

            // Dialog Title 설정
            this._oBillingRateDetailDialog.getModel("uiModel").setProperty("/title", oBindingObject.team_name);

            // Dialog 데이터 호출
            const oSearchData = this.getOwnerComponent().getModel("searchModel").getData();
            const iYear = oSearchData.yearMonth.getFullYear();
            const sMonth = String(oSearchData.yearMonth.getMonth() + 1).padStart(2, "0");
            const oModel = this.getOwnerComponent().getModel("pl");
            const sOrgId = oBindingObject.team_id || oBindingObject.hdqt_id || oBindingObject.div_id;

            const sPath = `/get_forecast_opp_br(org_id='${sOrgId}',year='${iYear}',month='${sMonth}')`;
            const aResult = await oModel.bindContext(sPath).requestObject()
            this._oBillingRateDetailDialog.getModel("detailModel").setData(aResult.value);

            // Dialog Open
            this._oBillingRateDetailDialog.open();

            oTable.setBusy(false);
        },

        _setVisibleRowCount: async function (oTable, aData) {
            Module.setVisibleRowCount(oTable,aData.length,this,"_iColumnCount");
        },
    });
});