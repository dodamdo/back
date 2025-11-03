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

            // 검색을 진행할 경우 연월에 따라 추정치 테이블 컬럼 변경
            this._setTableColumn();

            // 검색 조건
            let oSearchData = this.getOwnerComponent().getModel("searchModel").getData();

            // ex) 2025
            let iYear = oSearchData.yearMonth.getFullYear();
            // ex) 05
            let iMonth = String(oSearchData.yearMonth.getMonth() + 1).padStart(2, "0");

            // manifest의 pl Model : ../../odata/v4/pl_api/
            const oModel = this.getOwnerComponent().getModel("pl")
            // 추정치 path
            const sDetailPath = `/get_forecast_br_detail(org_id='${oSearchData.orgId}',year='${iYear}',month='${iMonth}')`

            let oResult = await oModel.bindContext(sDetailPath).requestObject()
            
            
            //테이블의 열과 행을 병합하는 Module.setTableMerge를 사용하기 위해서 직접 바인딩이 아닌 모델 바인딩 채택
            this.getView().setModel(new JSONModel(oResult.value), "detailTableModel")
            
            //table 컬럼 중에 검색 조건에 따라 visible 처리용 모델
            let tableVisibleModel = {
                hdqt: true,     // 부문 칸
                div: true,      // 본부 칸
                team: true,     // 조직 칸
            }
            
            // 테이블 ui용 모델 바인딩 : 열의 visible 처리 관련
            this.getView().setModel(new JSONModel(
                tableVisibleModel
            ), "tableVisibleModel")
            
            // 열에 visible 속성의 true 갯수에 따라서 병합 열 갯수 변동
            // visible로 2개의 열이 안보이게 될경우 setTableMerge의 컬럼 병합 갯수 지정에 변동을 대처하기 위해 사용
            let iMergeCount = Object.values(tableVisibleModel).filter(data => data).length
            
            await Module.setTableMergeWithAltColor(oTable, "detailTableModel",true);
            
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
         * 테이블 열 구성
         */
        _setTableColumn: function () {
            let oTable = this.byId("table");

            //컬럼 초기화
            oTable.removeAllColumns();

            // 부문, 본부, 조직 열 추가
            let aOrgs = ["부문", "본부", "조직"];
            let aOrgNames = ['div_name', 'hdqt_name', 'team_name']
            let aOrg = ['div', 'hdqt', 'team']

            for (let i = 1; i <= aOrgs.length; i++) {
                // 컬럼 설정
                let oColumn = new Column({
                    hAlign: "Center",
                    width: "12rem",
                    autoResizable: false,
                    visible: `{tableVisibleModel>/${aOrg[i - 1]}}`,
                    customData: new sap.ui.core.CustomData({key:"mergeKey", value:`${aOrg[i - 1]}_name`}),
                });

                // 라벨 추가
                let oLabel1 = new Label({
                    text: aOrgs[i - 1],
                    wrapping: false,
                });

                let oLabel2 = new Label({
                    text: null
                });

                //멀티헤더 셋팅
                oColumn.addMultiLabel(oLabel1);
                oColumn.addMultiLabel(oLabel2);

                // 템플릿 추가
                let oText = new Text({
                    text: `{detailTableModel>${aOrgNames[i - 1]}}`,
                    wrapping: false,
                    width: "100%",
                    textAlign: "Center"
                })

                oColumn.setTemplate(oText);
                oTable.addColumn(oColumn);
            }

            for (let i = 1; i <= 12; i++) {
                //기준 월(현재 월)에 따라 열 병합 변경
                let oColumn = new Column({
                    hAlign: "Center",
                    width: "5rem",
                    autoResizable: true,
                    headerSpan: {
                        parts: [
                            {path: 'searchModel>/yearMonth'},
                            {value: i}
                        ],
                        formatter: this._setHeaderSpan
                    }
                })

                // 라벨 추가
                let oLabel1 = new Label({
                    text: {
                        parts: [
                            {path: 'searchModel>/yearMonth'},
                            {value: i}
                        ],
                        formatter: this._setLabelText
                    },
                    wrapping: false,
                })
                let oLabel2 = new Label({ text: `${i}월` });

                oColumn.addMultiLabel(oLabel1);
                oColumn.addMultiLabel(oLabel2);

                // 템플릿 추가
                var oText = new Text({
                    text: {
                        parts: [
                            { path: `detailTableModel>m_${i}_data`, targetType: 'any' }
                        ],
                        formatter: function (iValue) {
                            return Module.valueFormat("BR", iValue)
                        }
                    },
                    tooltip: {
                        parts: [{ path: `detailTableModel>m_${i}_data`, targetType: 'any' }],
                        formatter: function (iValue) {
                            return Module.valueFormat("RoHC", iValue * 100, null, "tooltip") + "%"
                        }
                    },
                    wrapping: false,
                    width: "100%",
                    textAlign: "End",
                    emptyIndicatorMode: "Auto",
                })

                oColumn.setTemplate(oText);
                oTable.addColumn(oColumn);
            }
        },
        // headerspan 설정
        _setHeaderSpan: function (oDate,iCnt) {
            let iSelectedMonth = oDate.getMonth() + 1;
            return (iCnt <= iSelectedMonth) ? iSelectedMonth : (12 - iSelectedMonth);
        },
        // label text 설정
        _setLabelText: function (oDate,iCnt) {
            let iSelectedMonth = oDate.getMonth() + 1;
            return (iCnt <= iSelectedMonth) ? "실적 Billing Rate 계산" : "추정치";
        },
        _setVisibleRowCount: async function (oTable, aData) {
            Module.setVisibleRowCount(oTable,aData.length, this, "_iColumnCount");
        },
    });
});