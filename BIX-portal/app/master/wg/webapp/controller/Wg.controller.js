sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/customDialog/OrgSingleSelect",
    "sap/m/MessageToast",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "bix/common/library/control/Modules",
    "sap/m/Label",
    "sap/m/Text",
    "sap/ui/table/Column",
    "sap/m/VBox",
    "sap/m/Input",
    "sap/m/MessageBox",
    "sap/ui/core/library",
    "sap/ui/core/Fragment",
    "sap/ui/model/Sorter"
], (Controller, JSONModel, OrgSingleSelect, MessageToast, Filter, FilterOperator, Module, Label, Text, Column, VBox, Input, MessageBox, coreLib, Fragment, Sorter) => {
    "use strict";

    return Controller.extend("bix.master.wg.controller.Wg", {
        // Information: 추가, Warning: 삭제, Error: 변경, None : 일반
        _monthlyValue: [{ name: "매출", col: "sale_m" }, { name: "수행", col: "prj_prfm_m" }, { name: "마진", col: "margin_m" }],
        _requiredCol: ["year", "month", "prj_no"],
        _changableCol: ["rodr_ccorg_cd", "sale_ccorg_cd"],
        onInit() {
            this._tableColSetting();

            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteWg");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        onMyRoutePatternMatched: async function () {
            this.byId("addTargetTable").setBusy(true);

            await this._setModel(); //초기 모델 셋팅
            

        },

        
        _tableColSetting: async function () {
            let oTable = this.byId("addTargetTable");
            this._monthlyValue.forEach((oVal) => {
                for (let i = 1; i < 13; i++) {
                    let oTcText = new Text({
                            text: {
                                path: `expenseCoModel>tc_${oVal.col}${i}_amt`
                            },
                            tooltip: {
                                path: `expenseCoModel>tc_${oVal.col}${i}_amt`
                            },                                                    
                            wrapping: false,
                            width: "100%",
                            textAlign: "End"
                        })
                    
                    
                    oTcText.addStyleClass("custom-wg-project-no blue")

                    let oWgInput = new Input({
                            liveChange: this.onChange.bind(this),
                            value: `{expenseCoModel>${oVal.col}${i}_amt}`,
                            visible: "{= ${uiModel>/edit}}",
                            editable: "{=${expenseCoModel>state} === 'Information' ? true : ${expenseCoModel>month} < " + i + " ? true : false}",                            
                            textAlign: "End",
                            width: "100%"
                    })

                    let oWgInput2 = new Input({
                            liveChange: this.onChange.bind(this),
                            value: `{expenseCoModel>${oVal.col}${i}_amt}`,
                            visible: "{= ${uiModel>/edit}}",
                            editable: "{=${expenseCoModel>month} < " + i + " ? true : false}",
                            textAlign: "End",
                            width: "100%"
                    })
                    


                    let oColumn = new Column({
                        multiLabels: [
                            new Label({ text: oVal.name, width: "100%", textAlign: "Center", wrapping: true, }),
                            new Label({ text: `${i}월`, width: "100%", textAlign: "Center", wrapping: true, }),
                        ],
                        template: new VBox({
                            items: [
                                new VBox({
                                    visible: "{=${expenseCoModel>status} === 'wg'}",
                                    items: [
                                        new Text({
                                            text: {
                                                path: `expenseCoModel>${oVal.col}${i}_amt`
                                            },
                                            tooltip: {
                                                path: `expenseCoModel>${oVal.col}${i}_amt`
                                            },
                                            wrapping: false,
                                            width: "100%",
                                            visible: "{= !${uiModel>/edit}}",
                                            textAlign: "End"
                                        }),
                                        oWgInput
                                    ]
                                }),

                                new VBox({
                                    visible: "{=${expenseCoModel>status} === 'tc'}",
                                    items: [
                                        new Text({
                                            text: {
                                                path: `expenseCoModel>tc_${oVal.col}${i}_amt`
                                            },
                                            tooltip: {
                                                path: `expenseCoModel>tc_${oVal.col}${i}_amt`
                                            },
                                            wrapping: false,
                                            width: "100%",
                                            textAlign: "End"
                                        }),
                                    ]
                                }),

                                new VBox({
                                    visible: "{=${expenseCoModel>status} === 'all'}",
                                    items: [
                                        new VBox({
                                                    visible: "{=${expenseCoModel>month} >= " + i + " ? true : false}",
                                                    items:[
                                                        oTcText
                                                    ]
                                        }),
                                        new Text({
                                                    text: {
                                                        path: ``
                                                    },
                                                    tooltip: {
                                                        path: ``
                                                    },
                                                    wrapping: false,
                                                    width: "100%",
                                                    visible: "{=${expenseCoModel>month} >= " + i + " ? false : true}",
                                                    textAlign: "End"
                                                }),
                                        new VBox({
                                            items: [
                                                new Text({
                                                    text: {
                                                        path: `expenseCoModel>${oVal.col}${i}_amt`
                                                    },
                                                    tooltip: {
                                                        path: `expenseCoModel>${oVal.col}${i}_amt`
                                                    },
                                                    wrapping: false,
                                                    width: "100%",
                                                    visible: "{= !${uiModel>/edit}}",
                                                    textAlign: "End"
                                                }),
                                                oWgInput2
                                            ]
                                        }),

                                    ]
                                }),


                            ]
                        }),
                        width: "9rem"
                    })
                    if (i === 1) {
                        oColumn.setHeaderSpan(12);
                    }
                    // 컬럼추가
                    oTable.addColumn(oColumn)
                    // 변경가능컬럼 추가설정
                    this._changableCol.push(`${oVal.col}${i}_amt`);

                    // oTable.attachRowsUpdated(() => {
                    //          let aRows = oTable.getRows();
                    //         aRows.forEach((oRow) => {
                    //             let oCtx = oRow.getBindingContext("expenseCoModel");
                    //             if (!oCtx) return;

                    //             let status = oCtx.getProperty("status")
                    //             oRow.getCells().forEach((oCell) => {
                    //                 oCell.removeStyleClass("blue")
                    //                 oCell.removeStyleClass("green")
                    //                 oCell.removeStyleClass("custom-wg-project-no")
                    //                 oCell.getParent().removeStyleClass("two")
                    //                 if (status === "all") {
                    //                     oCell.getParent().addStyleClass("custom-height-auto two")
                    //                     if(oCell.getBindingPath("text") === 'prj_no'){
                    //                         oCell.addStyleClass("custom-wg-project-no blue")
                    //                     }
                                        
                    //                 } else {
                    //                     oCell.getParent().addStyleClass("custom-height-auto")
                    //                     if(status === 'tc' && oCell.getBindingPath("text") === 'prj_no'){
                    //                         oCell.addStyleClass("custom-wg-project-no green")
                    //                     } 
                    //                 }
                    //             })

                    //         })
                       
                    // })

                    // oTable.attachFirstVisibleRowChanged(() => {
                    //     let aRows = oTable.getRows();
                    //     aRows.forEach((oRow) => {
                    //         let oCtx = oRow.getBindingContext("expenseCoModel");
                    //         if (!oCtx) return;

                    //         let status = oCtx.getProperty("status")
                    //         oRow.getCells().forEach((oCell) => {
                    //             oCell.removeStyleClass("blue")
                    //             oCell.removeStyleClass("green")
                    //             oCell.removeStyleClass("custom-wg-project-no")

                    //             if (status === "all") {
                    //                 oCell.getParent().addStyleClass("custom-height-auto")
                    //                 if(oCell.getBindingPath("text") === 'prj_no'){
                    //                     oCell.addStyleClass("custom-wg-project-no blue")
                    //                 }
                                    
                    //             } else {
                    //                 oCell.getParent().removeStyleClass("custom-height-auto")
                    //                 if(status === 'tc' && oCell.getBindingPath("text") === 'prj_no'){
                    //                     oCell.addStyleClass("custom-wg-project-no green")
                    //                 }
                    //             }
                    //         })

                    //     })
                    // })


                }
            })
        },
        /**
         * GL 계정 셋팅
         * 검색창 모델
         */
        _setModel: async function () {
            this.getView().setModel(new JSONModel(), "searchModel"); // 검색 초기모델
            this.getView().setModel(new JSONModel({ edit: false, able: true, deleteSet: false, deleteAble: true, deleteRowAble: false }), "uiModel"); // Ui 초기모델                      
            await this._dateSetting(); // 날짜 제한 셋팅
            this._tableSetting();

            // 데이터피커에 이벤트 추가
            this.byId("searchMonthYear").attachAfterValueHelpOpen(function (oEvent) {
                this.getView().getModel("searchModel").setProperty("/beforeData", oEvent.getSource().getValue())
            }.bind(this))

        },

        /**
         * 검색 메서드
         * @returns 
         */
        onSearch: async function (oEvent) {
            //수정중일경우 검색할시
            let bEditFlag = this.getView().getModel("uiModel").getProperty("/edit")
            let oSearchModel = this.getView().getModel("searchModel")

            if (bEditFlag) {
                let bConfirm = await Module.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 검색하시겠습니까?', '검색');
                if (!bConfirm) {
                    oEvent.getSource().setValue(oSearchModel.getProperty("/beforeData"))
                    return;
                }
            }

            // 마감년월 없을시 
            if (!this.byId("searchMonthYear").isValidValue() || !this.byId("searchMonthYear").getDateValue()) {
                MessageToast.show("마감년월이 알맞지 않습니다");
                return;
            }
            await this._search();
            MessageToast.show("검색이 완료되었습니다.");
        },

        /**
         * 검색 기능
         */
        _search: async function () {
            await this._tableSetting();
            let oUiModel = this.getView().getModel("uiModel")
            oUiModel.setProperty("/acceptYMTable", this.getView().getModel("searchModel").getProperty("/yearMonth"));
            oUiModel.setProperty("/edit", false) //수정 불가하게 변경
            oUiModel.setProperty("/deleteSet", false) //삭제 불가하게 변경
            this.byId("addTargetTable").setSelectionMode("None") // 선택 모드 해제
            oUiModel.setProperty("/saveAble", true)
        },

        /**
         * 테이블 컬럼 추가
         */
        _tableSetting: async function () {
            let oTable = this.byId("addTargetTable")
            
            
            oTable.setBusy(true);
            oTable.setFirstVisibleRow(0); //첫 행으로 움직임
            let aTableData = await this._tableDataRequest();
            let aMonthList = []
            for(let i = 13; i > aTableData[0]?.month; i--){
                aMonthList.push(i)
            }
            aTableData.forEach(oTableData => {                
                oTableData.state = "None"
                this._changableCol.forEach((sCCol) => {
                    

                    if (sCCol.includes("_amt")) {
                        if (aMonthList.some(item => sCCol.includes(item))) {                                
                            if(!sCCol.includes("sale")){
                                Object(oTableData)[`tc_${sCCol}`] = 0;
                            }
                        }

                        Object(oTableData)[`${sCCol}_base`] = Module.valueFormat('delExpense', Object(oTableData)[`${sCCol}`])
                        Object(oTableData)[`${sCCol}`] = Module.valueFormat('delExpense', Object(oTableData)[`${sCCol}`])                        
                        Object(oTableData)[`tc_${sCCol}`] = Module.valueFormat('delExpense', Object(oTableData)[`tc_${sCCol}`])

                        
                        
                    } else {
                        Object(oTableData)[`${sCCol}_base`] = Object(oTableData)[`${sCCol}`]
                    }

                    if(sCCol.includes("sale")){
                         Object(oTableData)[`tc_${sCCol}`] = 0;
                    }
                })
            })
            this.getView().setModel(new JSONModel(aTableData), "expenseCoModel");
            oTable.setBusy(false);
        },


        /**
         * 테이블 바인딩용 데이터 요청
         * @returns Array
         */
        _tableDataRequest: async function (sFlag) {
            // Filter 종합
            let totalFilter = [];

            // search Model data 가져오기
            let oSearchData = this.getView().getModel("searchModel").getData();
            let oDate = oSearchData.yearMonth

            //마감년월 Filter
            let dateFilter;
            if (oDate) {
                dateFilter = new Filter({
                    filters: [
                        new Filter("year", FilterOperator.EQ, `${oDate.getFullYear()}`),
                        new Filter("month", FilterOperator.EQ, `${String(oDate.getMonth() + 1).padStart(2, "0")}`),
                    ],
                    and: true
                })

                totalFilter.push(dateFilter)
            }

            let andFilter = new Filter({
                filters: totalFilter,
                and: true
            })

            let aSorters = [
                new Sorter('prj_no', false),
            ]

            let oModel = this.getOwnerComponent().getModel("pl")
            let aTableData ; 
            if(sFlag === 'excel'){
                aTableData = await Module.getBindListData(oModel, "/if_wg", null, aSorters, andFilter)
            } else {
                aTableData = await Module.getBindListData(oModel, "/wg_view", null, aSorters, andFilter)
            }
             

            let oUiModel = this.getView().getModel("uiModel");
            if (oDate.getMonth() + 1 === oUiModel.getData().thisMonth || oDate.getMonth() + 1 === oUiModel.getData().nextMonth) {
                oUiModel.setProperty("/able", true)
            } else {
                oUiModel.setProperty("/able", false)
            }

            this.getView().getModel("searchModel").setProperty("/count", aTableData.length);  

            return aTableData
        },      

        /**
         * tag : c의 날짜 갖고오기
         */
        _dateSetting: async function () {
            let oModel = this.getOwnerComponent().getModel("cm")
            let aDateData = await Module.getBindListData(oModel, "/Version") // cm Model path Version
            let oFindData = aDateData.find((oDate) => oDate.tag === 'C')

            let dMaxDate = new Date(oFindData.year, oFindData.month) // 데이터 해당 연의 월 + 1
            let dMinDate = new Date(oFindData.year - 1, 0) // 데이터 전년도의 1월

            let oSearchDate = this.byId("searchMonthYear")
            oSearchDate.setMaxDate(dMaxDate)
            oSearchDate.setMinDate(dMinDate)

            let oSearchModel = this.getView().getModel("searchModel")
            oSearchModel.setProperty("/ver", oFindData.ver)
            oSearchModel.setProperty("/yearMonth", new Date(oFindData.year, oFindData.month - 1))

            let oUiModel = this.getView().getModel("uiModel")
            oUiModel.setProperty("/acceptYMTable", new Date(oFindData.year, oFindData.month - 1))
            oUiModel.setProperty("/thisMonth", new Date(dMaxDate.getFullYear(), dMaxDate.getMonth() - 1).getMonth() + 1)
            oUiModel.setProperty("/nextMonth", new Date(dMaxDate.getFullYear(), dMaxDate.getMonth()).getMonth() + 1)
            oUiModel.setProperty("/thisYear", dMaxDate.getFullYear())
        },


        /**
         * 매출조직명 Dialog Open
         * @param {*} oEvent 
         * @param {String} sFlag
         */
        onOrgSingleSelectDialogOpen: async function (oEvent, sFlag) {
            //해당 칸에 바인딩되어있는 데이터를 fragment에 전달하기 위한 source
            let oSource = oEvent.getSource();

            // fragment setting
            this._oOrgSingleSelectDialog = new OrgSingleSelect({
                fragmentController: this,
                bindingSource: oSource,
            });

            // fragment open
            this._oOrgSingleSelectDialog.open();
        },
        /**
         * excel Export 
         */
        onOpenExcelExport: async function (sFlag) {
            let oTable = this.byId("addTargetTable")
            let oUiModel = this.getView().getModel("uiModel")
            oTable.setBusy(true)
            //version Data
            let oCmModel = this.getOwnerComponent().getModel("cm")
            let aDateData = await Module.getBindListData(oCmModel, "/Version")
            let oFindData = aDateData.find((oDate) => oDate.tag === 'C')

            let oModel = this.getOwnerComponent().getModel("pl")
            //TC Export와 일반 Export 분기
            if (sFlag === 'TC') {
                await Promise.all([
                    oModel.bindContext(`/get_tc(year='${oFindData.year}',month='${oFindData.month}')`).requestObject(),
                ]).then((aResult) => {
                    this.getView().setModel(new JSONModel(aResult[0].value), "tcList")
                    oUiModel.setProperty("/exportType", false)
                })
            } else {
                await Promise.all([
                    oModel.bindContext(`/get_if_wg(year='${oFindData.year}',month='${oFindData.month}')`).requestObject(),
                    oModel.bindContext(`/get_tc(year='${oFindData.year}',month='${oFindData.month}')`).requestObject(),
                    oModel.bindContext(`/get_tc_wg(year='${oFindData.year}',month='${oFindData.month}')`).requestObject(),
                ]).then((aResult) => {
                    this.getView().setModel(new JSONModel(aResult[0].value), "excelList")
                    this.getView().setModel(new JSONModel(aResult[1].value), "tcList")
                    this.getView().setModel(new JSONModel(aResult[2].value), "tcWgList")
                    oUiModel.setProperty("/exportType", true)


                })
            }


            if (!this._excelDownloadDialog) {
                let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();

                await this.loadFragment({
                    id: "excelDownloadDialog",
                    name: `${sComponentName}.view.fragment.ExcelExportSelect`,
                    controller: this,
                }).then(function (oDialog) {
                    this._excelDownloadDialog = oDialog;
                }.bind(this));
            }

            oTable.setFirstVisibleRow(0); //첫 행으로 움직임
            //선택 초기화
            let aDownloadTable = this.byId(Fragment.createId("excelDownloadDialog", "excelExportSelect"))
            let aDownloadTable2 = this.byId(Fragment.createId("excelDownloadDialog", "excelExportSelect2"))
            let aDownloadTable3 = this.byId(Fragment.createId("excelDownloadDialog", "excelExportSelect3"))

            aDownloadTable.clearSelection();
            aDownloadTable2.clearSelection();
            aDownloadTable3.clearSelection();

            //버튼 초기화
            oUiModel.setProperty("/excelExport", false)
            oTable.setBusy(false)
            this._excelDownloadDialog.open();
        },

        /**
         * ExcelExport 버튼 로직
         * @param {*} oEvent 
         * @param {String} sFlag 
         */
        onExcelDownloadDialogButton: async function (oEvent, sFlag) {
            if (sFlag === "Export") {
                // 3종류의 테이블
                let oTable = this.byId(Fragment.createId("excelDownloadDialog", "excelExportSelect"))
                let oTable2 = this.byId(Fragment.createId("excelDownloadDialog", "excelExportSelect2"))
                let oTable3 = this.byId(Fragment.createId("excelDownloadDialog", "excelExportSelect3"))

                //테이블 선택 및 선택 행의 데이터 엑셀로 추출
                if (oTable.getSelectedIndices().length > 0) {
                    this._excelExport(oTable, 'WG');
                }

                if (oTable2.getSelectedIndices().length > 0) {
                    this._excelExport(oTable2, 'TcProject');
                }

                if (oTable3.getSelectedIndices().length > 0) {
                    this._excelExport(oTable3, 'Tc_Wg');
                }


            } else if (sFlag === "Close") {
                this._excelDownloadDialog.close();
            }
        },

        /**
         * 엑셀 Export(WG)
         */
        _excelExport: async function (oTable, sFlag) {

            let aSelectedTable = oTable.getSelectedIndices();
            let aList = oTable.getBinding().getModel().getData();

            let aTableData = [];
            let aDateList = [];

            for (const oSelected of aSelectedTable) {
                // 선택 데이터
                let oData = aList[oSelected]
                // 데이터 병합
                aTableData = aTableData.concat(oData.value)

                // 파일명을 위한 배열 생성용
                // 연도와 월에 대한 데이터를 각자 관리 0000년 0월, 0월, 0월을 사용하기 위함
                let oTarget = `${oData.year}년`
                if (!aDateList[oTarget]) {
                    aDateList[oTarget] = [];
                    aDateList[oTarget].push(oData.month + "월") // 연도데이터에 맞는 이름의 배열에 월 데이터 삽입
                } else {
                    aDateList[oTarget].push(oData.month + "월")
                }

            }

            // 파일명 이름 제조
            let sFileName = '';
            let aFileName = [];

            // 각 연도 별로 string 생성
            Object.keys(aDateList).forEach((sYear) => {
                aFileName.push(sYear + ' ' + aDateList[sYear].join(', '))
            })

            // 모든 연도 string 병합
            sFileName = aFileName.join(', ')

            // 다운로드 파일 이름
            let sDownloadFilename;
            if (sFlag === 'WG') {
                sDownloadFilename = `WG_${sFileName}.xlsx`;
            } else if (sFlag === "TcProject") {
                sDownloadFilename = `TC_프로젝트_목록_${sFileName}.xlsx`;
            } else if (sFlag === "Tc_Wg") {
                sDownloadFilename = `TC_WG_집계목록_${sFileName}.xlsx`;
            }

            let workbook = new ExcelJS.Workbook();
            let worksheet = workbook.addWorksheet("sheet");

            let aBindingModel = aTableData
            // 헤더 추가
            let aColumns = ['회계연도', '마감월', '프로젝트번호', '수주조직코드', '매출조직코드'];
            let aWidth = [8.6, 8.6, 18, 18, 18];

            // 월 추가
            let aBindingKeys;
            if (sFlag === 'Tc_Wg') {
                let _changableCol = ["rodr_ccorg_cd", "sale_ccorg_cd"]
                let aMonthlyValue = [{ name: "수행", col: "prj_prfm_m" }, { name: "마진", col: "margin_m" }]
                aMonthlyValue.forEach((oVal)=>{
                    for(let i = 1; i< 13; i++){
                        _changableCol.push(`${oVal.col}${i}_amt`)
                    }
                })


                aBindingKeys = [...this._requiredCol, ..._changableCol]

                aMonthlyValue.forEach((oVal) => {
                    for (let i = 1; i < 13; i++) {
                        aColumns.push(`${oVal.name} ${i}월`);
                        aWidth.push(18)
                    }
                })
            } else if (sFlag === 'TcProject') {
                aColumns = ['프로젝트 코드', '프로젝트 명', '수주조직코드', '매출조직부문코드', '매출조직부문명', '매출조직본부코드', '매출조직본부명', '매출조직팀코드', '매출조직팀명']
                aBindingKeys = ['prj_no', 'prj_nm', 'rodr_ccorg_cd', 'div_ccorg_cd', 'div_name', 'hdqt_ccorg_cd', 'hdqt_name', 'team_ccorg_cd', 'team_name']
                aWidth = []
                aBindingKeys.forEach(key => aWidth.push(23))

            } else {
                aBindingKeys = [...this._requiredCol, ...this._changableCol]
                this._monthlyValue.forEach((oVal) => {
                    for (let i = 1; i < 13; i++) {
                        aColumns.push(`${oVal.name} ${i}월`);
                        aWidth.push(18)
                    }
                })
            }

            // Header 생성
            let aHeader = [];
            for (let i = 0; i < aColumns.length; i++) {
                let oColumn = {
                    header: aColumns[i],
                    key: aBindingKeys[i],
                    width: aWidth[i]
                }
                aHeader.push(oColumn)
            }
            worksheet.columns = aHeader;

            //  rowdata 생성
            aBindingModel.forEach(function (oContext) {
                let oExcelRow = [];
                //내용 추가
                aBindingKeys.forEach((sBindingKeys) => {
                    if (sBindingKeys.includes("amt")) {
                        oExcelRow.push(Number(oContext[sBindingKeys]))
                    } else {
                        if (sBindingKeys === "month") {
                            oExcelRow.push(oContext[sBindingKeys].padStart(2, '0'))
                        } else {
                            oExcelRow.push(oContext[sBindingKeys])
                        }
                    }
                })
                worksheet.addRow(oExcelRow);
            }.bind(this));

            // Row 정렬 맞추기
            // 숫자에서 문자 변환
            function numberToColumn(n) {
                let s = '';
                while (n > 0) {
                    let m = (n - 1) % 26
                    s = String.fromCharCode(65 + m) + s;
                    n = Math.floor(((n - 1) / 26));
                }
                return s;
            }

            let n = 6;
            if (sFlag === 'TcProject') n = aHeader.length + 1

            // A~F 가운데 정렬 1~5
            // G~R 뒤에 붙이기 5~마지막
            for (let i = 1; i < aHeader.length + 1; i++) {
                if (i < n) {
                    worksheet.getColumn(numberToColumn(i)).eachCell(cell => {
                        cell.alignment = { horizontal: 'center', vertical: 'middle' }
                    })
                } else {
                    worksheet.getColumn(numberToColumn(i)).eachCell(cell => {
                        cell.alignment = { horizontal: 'right', vertical: 'middle' }
                    })
                    worksheet.getColumn(numberToColumn(i)).numFmt = `#,##0;-#,##0`;
                }
            }

            // 헤더 가운데 정렬
            worksheet.getRow('1').eachCell(cell => {
                cell.alignment = { horizontal: 'center', vertical: 'middle' }
            })

            workbook.xlsx.writeBuffer().then((buffer) => {
                let blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
                let link = document.createElement("a");
                link.href = URL.createObjectURL(blob);
                link.download = sDownloadFilename;
                link.click();
            });

            this._excelDownloadDialog.close();
        },

        /**
         * 엑셀 Import
         * @param {Event} oEvent 
         */
        onExcelImport: function (oEvent) {
            let aFile = oEvent.getParameters()["files"];
            let oFile = aFile && aFile[0];

            if (oFile && window.FileReader) {
                var reader = new FileReader();

                reader.onload = function (oEvent) {
                    var data = new Uint8Array(oEvent.target.result);
                    var workbook = XLSX.read(data, { type: 'array' });

                    // 헤더컬럼 이름 비교 형식체크
                    let aHeaderKey = Object.keys(workbook.Sheets[Object.keys(workbook.Sheets)[0]]).filter((sKey) => !sKey.startsWith("!") && sKey.replace(/[^0-9]/g, "") === "1");

                    let aAlpha = aHeaderKey.map((oHeader) => oHeader.replace(/[^A-Z]/g, ""));
                    let aCalAlpha = this._generateExcelColumns(aAlpha.length);

                    let aHeaderName = aHeaderKey.map((sKey) => workbook.Sheets[Object.keys(workbook.Sheets)[0]][sKey]["v"].trim());
                    let aColumns = ['회계연도', '마감월', '프로젝트번호', '수주조직코드', '매출조직코드'];
                    this._monthlyValue.forEach((oVal) => {
                        for (let i = 1; i < 13; i++) {
                            aColumns.push(`${oVal.name} ${i}월`);
                        }
                    })
                    if ((JSON.stringify(aAlpha) !== JSON.stringify(aCalAlpha)) || (JSON.stringify(aHeaderName) !== JSON.stringify(aColumns))) {
                        MessageBox.error("데이터의 형식이 맞지 않습니다.", {
                            title: "엑셀 형식 오류"
                        });
                        return;
                    }

                    workbook.SheetNames.forEach(async function (sheetName) {

                        let aExcelData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
                            header: [...this._requiredCol, ...this._changableCol],
                            range: 1
                        });

                        // 중복데이터 체크
                        let aDuplicatecheckArr = new Set();
                        aExcelData.forEach((oExcelData) => {
                            aDuplicatecheckArr.add(oExcelData["prj_no"].trim());
                        });
                        if (aDuplicatecheckArr.size !== aExcelData.length) {
                            MessageBox.error("중복되는 데이터가 존재합니다.\n회계연도,마감월,프로젝트번호를 확인해 주세요.", {
                                title: "엑셀 형식 오류"
                            });
                            return;
                        }
                        // 비교 기준용 데이터 
                        let aBaseData = await this._tableDataRequest("excel");
                        let aNewData = [];
                        let aChangeData = [];

                        // 데이터 유효성 검증
                        let flag = true;

                        //데이터 가공
                        for (let oExcelData of aExcelData) {
                            //엑셀 데이터에 적용된 포멧터 해제

                            for (const sCCol of this._changableCol) {
                                if (sCCol.includes("_amt")) {
                                    // 데이터가 0값일 경우에 처리('-' '' null, undefiend 상태 존재 가능 그 상황에서 음수 상황도 체크해야함)
                                    let bZeroFlag = false;
                                    if (Object(oExcelData)[`${sCCol}`] === undefined || Object(oExcelData)[`${sCCol}`] === null || Object(oExcelData)[`${sCCol}`] === '') { bZeroFlag = true; } else if (Object(oExcelData)[`${sCCol}`].includes('-')) { // - 상태로 들어오나 음수는 제외
                                        if (Object(oExcelData)[`${sCCol}`].split('-')[1] === ' ') {
                                            bZeroFlag = true
                                        }
                                    }
                                    if (bZeroFlag) { Object(oExcelData)[`${sCCol}`] = "0" }

                                    // 받아간 형식에 채워넣었을때 형식 변경
                                    Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`].replace("₩", "")
                                    Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`].replace("\\", "")
                                    Object(oExcelData)[`${sCCol}`] = String(Object(oExcelData)[`${sCCol}`]).replaceAll(",", "");
                                    Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`].replaceAll(' ', '') //빈칸 제거 

                                    //형식 받아간것에 -형식
                                    Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`].replaceAll('(', '-')
                                    Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`].replaceAll(')', '')

                                    // 숫자 아닌게 있을 경우 return
                                    if (isNaN(Object(oExcelData)[`${sCCol}`])) {
                                        MessageBox.error("데이터의 형식이 맞지 않습니다.", {
                                            title: "엑셀 형식 오류"
                                        });
                                        flag = false
                                        return;
                                    }

                                    // 소숫점 이하 자릿수 확인           
                                    if (Object(oExcelData)[`${sCCol}`].includes(`.`)) {
                                        let decimalPart = Object(oExcelData)[`${sCCol}`].split(`.`)[1];
                                        if (decimalPart.length > 2) {
                                            MessageBox.error("데이터의 형식이 맞지 않습니다.", {
                                                title: "엑셀 형식 오류"
                                            });
                                            flag = false
                                            return;
                                        }
                                        else if (decimalPart.length === 1) {
                                            Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`]
                                        }
                                    } else {
                                        Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`]
                                    }
                                } else if (Object(oExcelData)[`${sCCol}`] === undefined) {
                                    Object(oExcelData)[`${sCCol}`] = null
                                }
                            }

                            // 데이터베이스의 데이터에 엑셀의 데이터와 교차하는 데이터 여부 확인
                            let isSameData = aBaseData.find(data =>
                                data.prj_no === oExcelData.prj_no
                            )
                            if (!isSameData) {
                                oExcelData.state = "Information"; //신규 데이터 
                                aNewData.push(oExcelData)
                            } else {
                                // update 여부 확인을 위해 co_m1_amt ~ co_m12_amt 값을 비교 동시에 
                                let bUpdateFlag = true;
                                this._changableCol.forEach((sCCol) => {
                                    if (bUpdateFlag === true) {
                                        if (sCCol.includes("_amt") && Number(Object(oExcelData)[`${sCCol}`].replace(",", "")) !== Number(Object(isSameData)[`${sCCol}`].replace(",", ""))) {
                                            bUpdateFlag = false;
                                        } else if (!sCCol.includes("_amt") && Object(oExcelData)[`${sCCol}`] !== Object(isSameData)[`${sCCol}`]) {
                                            bUpdateFlag = false;
                                        }
                                        if (!bUpdateFlag) {

                                        }
                                        // bUpdateFlag = (Object(oExcelData)[`${sCCol}`] === Object(isSameData)[`${sCCol}`])
                                    }
                                });

                                if (bUpdateFlag) {
                                    oExcelData.state = "None" // 변경 없음                                
                                } else {
                                    oExcelData.state = "Error" // 데이터 변경됨
                                    aChangeData.push(oExcelData)
                                }
                            }
                        }

                        //삭제된 데이터도 확인
                        let aDeleteData = [];
                        aBaseData.forEach((oBaseData) => {
                            // 데이터베이스의 데이터에 엑셀의 데이터와 교차하는 데이터 여부 확인
                            let isSameData = aExcelData.find(data => data.prj_no === oBaseData.prj_no)

                            if (isSameData) {
                                oBaseData.state = "None"
                            } else {
                                oBaseData.state = "Warning"
                                aDeleteData.push(oBaseData)
                            }
                        })

                        // 데이터 업데이트
                        let dSearchDate = this.getView().getModel("searchModel").getProperty("/yearMonth");

                        if (flag) {
                            for (let oExcelData of aExcelData) {
                                if (oExcelData.year === String(dSearchDate.getFullYear()) && String(oExcelData.month).padStart(2, "0") === String(dSearchDate.getMonth() + 1).padStart(2, "0")) {
                                    oExcelData.month = String(oExcelData.month).padStart(2, "0");
                                    // oExcelData.ver = this.getView().getModel("searchModel").getProperty("/ver"); //버전 삽입
                                } else {
                                    MessageBox.error("데이터의 형식이 맞지 않습니다.", {
                                        title: "엑셀 형식 오류"
                                    });
                                    flag = false;
                                    return;
                                }
                            }
                        }

                        if (!flag) return;

                        if (aExcelData.length > 0) {
                            if (!this._excelUploadDialog) {
                                let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();

                                await this.loadFragment({
                                    id: "excelUploadDialog",
                                    name: `${sComponentName}.view.fragment.ExcelUpload`,
                                    controller: this,
                                }).then(function (oDialog) {
                                    this._excelUploadDialog = oDialog;
                                }.bind(this));
                            }
                            if (aNewData.length === 0 && aChangeData.length === 0 && aDeleteData.length === 0) {
                                MessageBox.error("변경된 데이터가 없습니다", {
                                    title: "데이터 오류"
                                });
                                return;
                            }
                            let oUiModel = this.getView().getModel("uiModel")

                            this.getView().setModel(new JSONModel(aNewData), "excelUploadModel_new") //추가 관련
                            oUiModel.setProperty("/excelUploadNewCount", aNewData.length)
                            this.getView().setModel(new JSONModel(aChangeData), "excelUploadModel_update") //변경 관련                                    
                            oUiModel.setProperty("/excelUploadUpdateCount", aChangeData.length)
                            this.getView().setModel(new JSONModel(aDeleteData), "excelUploadModel_delete") //삭제 관련                                    
                            oUiModel.setProperty("/excelUploadDeleteCount", aDeleteData.length)
                            oUiModel.setProperty("/excelUpload", "new") //탭 변경 관련된 visible
                            oUiModel.setProperty("/excelUploadTotalCount", aBaseData.length) //기존 데이터 갯수
                            oUiModel.setProperty("/excelUploadChangeCount", aExcelData.length) //업로드될 데이터 갯수                          
                            this._excelUploadDialog.open()

                            let aTabInTable = [];
                            aTabInTable.push(this.byId(Fragment.createId("excelUploadDialog", "Table")))
                            aTabInTable.push(this.byId(Fragment.createId("excelUploadDialog", "Table2")))
                            aTabInTable.push(this.byId(Fragment.createId("excelUploadDialog", "Table3")))

                            aTabInTable.forEach((oTabInTable) => {
                                oTabInTable.clearSelection();
                                if (oTabInTable.getColumns().length < 10) {
                                    this._excelTableColSetting(oTabInTable, oTabInTable.getBindingInfo("rows").model);
                                }
                            })


                        } else {
                            MessageToast.show("데이터가 없습니다.");
                        }
                    }.bind(this));
                }.bind(this);

                reader.onerror = function (oError) {
                    console.error(oError);
                };

                reader.readAsArrayBuffer(oFile);
            };
        },

        /**
        * 엑셀 Import
        * @param {Event} oEvent 
        */
        onExcelImport2: function (oEvent) {
            let aFile = oEvent.getParameters()["files"];
            let oFile = aFile && aFile[0];

            if (oFile && window.FileReader) {
                var reader = new FileReader();

                reader.onload = function (oEvent) {
                    var data = new Uint8Array(oEvent.target.result);
                    var workbook = XLSX.read(data, { type: 'array' });

                    // 헤더컬럼 이름 비교 형식체크
                    let aHeaderKey = Object.keys(workbook.Sheets[Object.keys(workbook.Sheets)[0]]).filter((sKey) => !sKey.startsWith("!") && sKey.replace(/[^0-9]/g, "") === "1");

                    let aAlpha = aHeaderKey.map((oHeader) => oHeader.replace(/[^A-Z]/g, ""));
                    let aCalAlpha = this._generateExcelColumns(aAlpha.length);

                    let aHeaderName = aHeaderKey.map((sKey) => workbook.Sheets[Object.keys(workbook.Sheets)[0]][sKey]["v"].trim());
                    let aColumns = ['프로젝트 코드', '프로젝트 명', '수주조직코드', '매출조직부문코드', '매출조직부문명', '매출조직본부코드', '매출조직본부명', '매출조직팀코드', '매출조직팀명']

                    if ((JSON.stringify(aAlpha) !== JSON.stringify(aCalAlpha)) || (JSON.stringify(aHeaderName) !== JSON.stringify(aColumns))) {
                        MessageBox.error("데이터의 형식이 맞지 않습니다.", {
                            title: "엑셀 형식 오류"
                        });
                        return;
                    }



                    workbook.SheetNames.forEach(async function (sheetName) {

                        let aExcelData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
                            header: ['prj_no', 'prj_nm', 'rodr_ccorg_cd', 'div_ccorg_cd', 'div_name', 'hdqt_ccorg_cd', 'hdqt_name', 'team_ccorg_cd', 'team_name'],
                            range: 1
                        });

                        // 중복데이터 체크
                        let aDuplicatecheckArr = new Set();
                        aExcelData.forEach((oExcelData) => {
                            aDuplicatecheckArr.add(oExcelData["prj_no"]?.trim());
                        });
                        if (aDuplicatecheckArr.size !== aExcelData.length) {
                            MessageBox.error("중복되는 데이터가 존재합니다 프로젝트번호를 확인해 주세요.", {
                                title: "엑셀 형식 오류"
                            });
                            return;
                        }

                        // 수주조직코드 빈칸 체크
                        let bFlag = false;
                        aExcelData.forEach((oExcelData) => {
                            if (oExcelData.prj_no?.trim().includes(" ") || oExcelData.rodr_ccorg_cd?.trim().includes(" ")) {
                                bFlag = true;
                            }

                            if (!oExcelData.prj_no) {
                                bFlag = true;
                            }

                            if (oExcelData.prj_no?.trim().length > 20 || oExcelData.rodr_ccorg_cd?.trim().length > 8) {
                                bFlag = true;
                            }
                        })

                        if (bFlag) {
                            MessageBox.error("수주조직코드 혹은 프로젝트번호에 오류가 있습니다.", {
                                title: "엑셀 형식 오류"
                            });
                            return;
                        }

                        if (aExcelData.length > 0) {
                            if (!this._excelUploadDialogTc) {
                                let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();

                                await this.loadFragment({
                                    id: "excelUploadDialogTc",
                                    name: `${sComponentName}.view.fragment.ExcelUploadTc`,
                                    controller: this,
                                }).then(function (oDialog) {
                                    this._excelUploadDialogTc = oDialog;
                                }.bind(this));
                            }

                            let aUpdateData = [];
                            aExcelData.forEach(oExcelData => {
                                if (oExcelData.rodr_ccorg_cd !== '' && oExcelData.rodr_ccorg_cd !== null && oExcelData.rodr_ccorg_cd !== undefined) {
                                    aUpdateData.push({
                                        prj_no: oExcelData.prj_no?.trim(),
                                        rodr_ccorg_cd: oExcelData.rodr_ccorg_cd?.trim()
                                    })
                                }
                            })

                            this.getView().setModel(new JSONModel(aUpdateData), "excelUploadModel_tc")

                            this._excelUploadDialogTc.open()


                        } else {
                            MessageToast.show("데이터가 없습니다.");
                        }
                    }.bind(this));
                }.bind(this);

                reader.onerror = function (oError) {
                    console.error(oError);
                };

                reader.readAsArrayBuffer(oFile);
            };
        },

        onExcelUploadDialogTcButton: async function (oEvent, sFlag) {
            let oUpdateModel = this.getView().getModel("excelUploadModel_tc")
            switch (sFlag) {
                case "Delete":
                    //업데이트
                    let aSelectedTable = this.byId(Fragment.createId("excelUploadDialogTc", "TableTc")).getSelectedIndices()
                    let i = 0;
                    aSelectedTable.forEach((target) => {
                        oUpdateModel.getData().splice(target - i, 1)
                        i++
                    })

                    oUpdateModel.refresh(true)
                    break;
                case "Save":
                    let aUpdateData = oUpdateModel.getData()
                    // let sAddText = this._ymTextMaking(0,aUpdateData.length,0);
                    let bConfirm = await Module.messageBoxConfirm('information', "수주조직코드를 반영하시겠습니까?", "수주조직코드 반영");
                    if (!bConfirm) return;
                    this._excelUploadDialogTc.setBusy(true);

                    // 데이터 전송
                    let oCmModel = this.getOwnerComponent().getModel("cm")
                    let aPrjoectTcMapData = await Module.getBindListData(oCmModel, "/project_tc_map")

                    aUpdateData.forEach(async (oData) => {
                        let bFlag = aPrjoectTcMapData.find(oMapData => oMapData.prj_no === oData.prj_no)
                        if (bFlag) { // 수정
                            let oContext = await oCmModel.bindContext(`/project_tc_map(prj_no='${oData.prj_no}')`, undefined, {
                                $$updateGroupId: "wg"
                            })

                            let oRequest = oContext.getBoundContext();
                            oRequest.setProperty(`rodr_ccorg_cd`, oData.rodr_ccorg_cd)
                        } else { // 신규
                            let oListBinding = await oCmModel.bindList(`/project_tc_map`, undefined, undefined, undefined, {
                                $$updateGroupId: "wg"
                            })
                            oListBinding.create({
                                "prj_no": oData.prj_no,
                                "rodr_ccorg_cd": oData.rodr_ccorg_cd
                            })
                        }
                    })

                    Promise.all([
                        oCmModel.submitBatch("wg")
                    ]).then(async () => {
                        let oAccpetYM = this._getYMFormat(this.getView().getModel("uiModel").getProperty("/acceptYMTable"));
                        let oIfModel = await this.getOwnerComponent().getModel("if");
                        let oIfBinding = oIfModel.bindContext(`/execute_pl_wg_batch(year='${oAccpetYM.year}',month='${oAccpetYM.month}')`);
                        let oIfResult = await oIfBinding.requestObject()
                        this._excelUploadDialogTc.setBusy(false);
                        if (oIfResult["code"] === "ok") {
                            MessageToast.show("업로드되었습니다.");
                        } else {
                            MessageToast.show("이관 처리에 실패했습니다.\n관리자에게 문의해주세요");
                        }
                        oCmModel.resetChanges("wg");
                        this._excelUploadDialogTc.close();
                    }).catch((oError) => {
                        this._excelUploadDialogTc.setBusy(false);
                        oCmModel.resetChanges("wg");
                        MessageToast.show("오류가 발생했습니다.");
                        console.error(oError)
                    })
                    break;
                case "Close":
                    let bConfirm2 = await Module.messageBoxConfirm('warning', '업로드 예정 내용은 보존되지 않습니다. 취소하시겠습니까?', '취소 확인');
                    if (!bConfirm2) return;
                    this._excelUploadDialogTc.close();
                    break;
                default:
                    break;

            }
        },

        _excelTableColSetting: function (oTable, sModel) {
            this._monthlyValue.forEach((oVal) => {
                for (let i = 1; i < 13; i++) {
                    let oColumn = new Column({
                        multiLabels: [
                            new Label({ text: oVal.name, width: "100%", textAlign: "Center", wrapping: true, }),
                            new Label({ text: `${i}월`, width: "100%", textAlign: "Center", wrapping: true, }),
                        ],
                        template: new Text({
                            text: {
                                parts: [
                                    { path: `${sModel}>${oVal.col}${i}_amt` },
                                    { value: 'delExpense' }
                                ],
                                formatter: this.onFormatPerformance.bind(this)
                            },
                            tooltip: {
                                parts: [
                                    { path: `${sModel}>${oVal.col}${i}_amt` },
                                    { value: 'delExpense' }
                                ],
                                formatter: this.onFormatPerformance.bind(this)
                            },
                            wrapping: false,
                            width: "100%",
                            textAlign: "End"
                        }),
                        width: "9rem"
                    })
                    if (i === 1) {
                        oColumn.setHeaderSpan(12);
                    }
                    // 컬럼추가
                    oTable.addColumn(oColumn)
                }
            })
        },

        /**
         * IconTabFilter의 선택 키를 가져와서, 각 테이블을 추출해서 삭제 가능 버튼 활성화 및 비활성화 진행
         * @param {*} oEvent 
         */
        onFilterSelect: function (oEvent) {
            let sSelectedKey = oEvent.getSource().getSelectedKey()
            switch (sSelectedKey) {
                case 'new':
                    this.onUploadButtonChange(oEvent, this.byId(Fragment.createId("excelUploadDialog", "Table")))
                    break;
                case 'update':
                    this.onUploadButtonChange(oEvent, this.byId(Fragment.createId("excelUploadDialog", "Table2")))
                    break;
                case 'delete':
                    this.onUploadButtonChange(oEvent, this.byId(Fragment.createId("excelUploadDialog", "Table3")))
                    break;
                default:
                    break;
            }
        },

        /**
         * 테이블의 선택 배열을 통해서 삭제 버튼의 활성화와 비활성화 결정
         * @param {*} oEvent 
         * @param {*} bTable 
         */
        onUploadButtonChange: function (oEvent, bTable) {
            let aSelected
            if (bTable) {
                aSelected = bTable.getSelectedIndices().length;
            } else {
                aSelected = oEvent.getSource().getSelectedIndices().length
            }
            if (aSelected > 0) {
                this.getView().getModel("uiModel").setProperty("/deleteAble", false)
            } else {
                this.getView().getModel("uiModel").setProperty("/deleteAble", true)
            }
        },



        /**
           * 엑셀 업로드 Dialog 저장 및 취소 이벤트
           * @param {Event} oEvent 
           * @param {String} sFlag 저장, 취소
           */
        onExcelUploadDialogButton: async function (oEvent, sFlag) {
            if (sFlag === "Save") {
                let aUpdateData = this.getView().getModel("excelUploadModel_update").getData()
                let aNewData = this.getView().getModel("excelUploadModel_new").getData()
                let aDeleteData = this.getView().getModel("excelUploadModel_delete").getData()

                let sAddText = this._ymTextMaking(aNewData.length, aUpdateData.length, aDeleteData.length);
                let bConfirm = await Module.messageBoxConfirm('information', sAddText + "\n실적 반영하시겠습니까?", "실적 반영");
                if (!bConfirm) return;
                this._excelUploadDialog.setBusy(true);

                aUpdateData.forEach((oData) => {
                    delete oData.state
                })

                aNewData.forEach((oData) => {
                    delete oData.state
                })

                aDeleteData.forEach((oData) => {
                    delete oData.state
                })

                let oModel = await this.getView().getModel("pl")
                // 바인딩 context update
                if (aUpdateData.length > 0) {
                    aUpdateData.forEach(async (oData) => {
                        let oContext = await oModel.bindContext(`/if_wg(year='${oData.year}',month='${oData.month}',prj_no='${oData.prj_no.trim().replaceAll(" ", "%20")}')`, undefined, {
                            $$updateGroupId: "addList"
                        })

                        let oRequest = await oContext.getBoundContext();
                        this._monthlyValue.forEach((oVal) => {
                            for (let i = 1; i < 13; i++) { //데이터 수정
                                oRequest.setProperty(`${oVal.col}${i}_amt`, Object(oData)[`${oVal.col}${i}_amt`]);
                            }
                        })
                    })
                }

                // 바인딩 context delete
                if (aDeleteData.length > 0) {
                    let aDeleteCut = [];
                    if (aDeleteData.length > 100) {
                        let nCycle = Number((aDeleteData.length / 100).toPrecision(1)) // 100단위로 싸이클 결정 120 이면 2사이클 필요 
                        for (let nC = 0; nC < nCycle + 1; nC++) {
                            if (nC === 0) { // 첫 사이클 0~99
                                for (let i = 0; i < 100; i++) {
                                    aDeleteCut.push(aDeleteData[i])
                                }
                                await deleteRequest(aDeleteCut);
                                aDeleteCut = []; // 초기화
                            } else if (nC === nCycle) { //마지막 싸이클
                                for (let i = nC * 100; i < aDeleteData.length; i++) {
                                    aDeleteCut.push(aDeleteData[i])
                                }
                                await deleteRequest(aDeleteCut);
                                await this._search();
                                aDeleteCut = []; // 초기화

                            } else { //중간 싸이클
                                for (let i = nC * 100; i < (nC + 1) * 100 - 1; i++) {
                                    aDeleteCut.push(aDeleteData[i])
                                }
                                await deleteRequest(aDeleteCut);
                                aDeleteCut = []; // 초기화

                            }
                        }
                    } else {
                        await deleteRequest(aDeleteData)
                        await this._search();
                    }


                    async function deleteRequest(aDeleteData) {
                        let deletePromises = aDeleteData.map(async (oData) => {
                            let oContext = oModel.bindContext(`/if_wg(year='${oData.year}',month='${oData.month}',prj_no='${oData.prj_no.trim().replaceAll(" ", "%20")}')`, undefined, {
                                $$updateGroupId: "addList"
                            })
                            let oRequest = await oContext.getBoundContext();
                            await oRequest.requestObject()
                            await oRequest.delete()
                        });

                        // await Promise.all(deletePromises)
                    }
                }

                //바인딩 context new
                if (aNewData.length > 0) {
                    aNewData.forEach(async (oNewData) => {
                        oNewData.flag = "";
                        let oListBinding = await oModel.bindList("/if_wg", undefined, undefined, undefined, {
                            $$updateGroupId: "addList"
                        })
                        oListBinding.create(oNewData)
                    })

                }

                //submitBatch
                Promise.all([
                    oModel.submitBatch("addList")
                ]).then(async () => {
                    let oAccpetYM = this._getYMFormat(this.getView().getModel("uiModel").getProperty("/acceptYMTable"));
                    let oIfModel = await this.getOwnerComponent().getModel("if");
                    let oIfBinding = oIfModel.bindContext(`/execute_pl_wg_batch(year='${oAccpetYM.year}',month='${oAccpetYM.month}')`);
                    let oIfResult = await oIfBinding.requestObject()
                    this._excelUploadDialog.setBusy(false);
                    if (oIfResult["code"] === "ok") {
                        MessageToast.show("업로드되었습니다.");
                    } else {
                        MessageToast.show("이관 처리에 실패했습니다.\n관리자에게 문의해주세요");
                    }
                    oModel.resetChanges("addList")
                    this._excelUploadDialog.close();
                    this._tableSetting();
                }).catch((oError) => {
                    this._excelUploadDialog.setBusy(false);
                    oModel.resetChanges("addList")
                    MessageToast.show("오류가 발생했습니다.");
                    console.error(oError)
                })
            } else if (sFlag === "Close") {
                this._excelUploadDialog.close();
            } else if (sFlag === "Delete") {
                //신규
                let aSelectedTable1 = this.byId(Fragment.createId("excelUploadDialog", "Table")).getSelectedIndices()
                let oNewModel = this.getView().getModel("excelUploadModel_new")
                let i = 0;
                aSelectedTable1.forEach((target) => {
                    oNewModel.getData().splice(target - i, 1)
                    i++
                })
                this.getView().getModel("uiModel").setProperty("/excelUploadNewCount", oNewModel.getData().length)
                oNewModel.refresh(true)

                //업데이트

                let iUpdateCount = this.getView().getModel("uiModel").getProperty("/excelUploadChangeCount") //업로드될 데이터 갯수                          
                iUpdateCount = iUpdateCount - aSelectedTable1.length;
                this.getView().getModel("uiModel").setProperty("/excelUploadChangeCount", iUpdateCount) //업로드될 데이터 갯수                                          

                let aSelectedTable2 = this.byId(Fragment.createId("excelUploadDialog", "Table2")).getSelectedIndices()
                let oUpdateModel = this.getView().getModel("excelUploadModel_update")
                i = 0;
                aSelectedTable2.forEach((target) => {
                    oUpdateModel.getData().splice(target - i, 1)
                    i++
                })
                this.getView().getModel("uiModel").setProperty("/excelUploadUpdateCount", oUpdateModel.getData().length)
                oUpdateModel.refresh(true)

                let aSelectedTable3 = this.byId(Fragment.createId("excelUploadDialog", "Table3")).getSelectedIndices()
                let oDeleteModel = this.getView().getModel("excelUploadModel_delete")
                i = 0;
                aSelectedTable3.forEach((target) => {
                    oDeleteModel.getData().splice(target - i, 1)
                    i++
                })
                this.getView().getModel("uiModel").setProperty("/excelUploadDeleteCount", oDeleteModel.getData().length)
                oDeleteModel.refresh(true)

                this.getView().getModel("uiModel").refresh(true)

            }
        },
        /**
         * 데이터 요청용 형식 생성
         * @param {Date} oDate 
         * @returns 
         */
        _getYMFormat: function (oDate) {
            let sYear = oDate.getFullYear();
            let sMonth = (oDate.getMonth() + 1).toString().padStart(2, "0")
            return { year: sYear, month: sMonth }
        },
        /**
         * 엑셀 Import 메뉴 프래그먼트 open
         */
        onImportMenuOpen: async function () {
            let oView = this.getView();
            let oButton = oView.byId("menuButton");
            let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();

            if (!this._oMenuFragment) {
                this._oMenuFragment = await this.loadFragment({
                    id: "menuFragment",
                    name: `${sComponentName}.view.fragment.Menu`,
                    controller: this
                }).then(function (oMenu) {
                    oMenu.openBy(oButton);
                    this._oMenuFragment = oMenu;
                    oMenu.getAggregation("items")[0].setText(`${oView.getModel("uiModel").getProperty("/thisMonth")}월 수정`)
                    oMenu.getAggregation("items")[1].setText(`${oView.getModel("uiModel").getProperty("/nextMonth")}월 신규`)
                    return this._oMenuFragment;
                }.bind(this));
            } else {
                this._oMenuFragment.openBy(oButton);
            }
        },

        /**
         * 엑셀 Import 메뉴 선택 메서드
         * @param {*} oEvent 
         */
        onMenuAction: async function (oEvent) {
            let sFlagKeyword = oEvent.getParameter("item").mProperties.text
            let oView = this.getView();
            if (sFlagKeyword.includes("수정")) {
                let sYear = oView.getModel("uiModel").getProperty("/thisYear")
                let sMonth = oView.getModel("uiModel").getProperty("/thisMonth")
                oView.getModel("searchModel").setProperty("/yearMonth", new Date(sYear, sMonth - 1))
                oView.getModel("uiModel").setProperty("/acceptYMTable", new Date(sYear, sMonth - 1))

                // this._tableSetting(); //현재 월과 설정값으로 테이블 설정
                let oFileUploader = this.byId("fileUploader");
                let oFileFinder = oFileUploader.getFocusDomRef();
                oFileFinder.click();

            } else if (sFlagKeyword.includes("신규")) {
                let sYear = oView.getModel("uiModel").getProperty("/thisYear")
                let sMonth = oView.getModel("uiModel").getProperty("/nextMonth")
                oView.getModel("searchModel").setProperty("/yearMonth", new Date(sYear, sMonth - 1));
                oView.getModel("uiModel").setProperty("/acceptYMTable", new Date(sYear, sMonth - 1))

                this._tableSetting(); //현재 월과 설정값으로 테이블 설정
                let oFileUploader = this.byId("fileUploader");
                let oFileFinder = oFileUploader.getFocusDomRef();
                oFileFinder.click();
            }
        },

        /**
         * TC 프로젝트 조회/수정에서의 엑셀 Import 실행
         * @param {*} oEvent 
         */
        onImportMenuOpen2: async function (oEvent) {
            let oFileUploader = this.byId("fileUploader2")
            let oFileFinder = oFileUploader.getFocusDomRef();
            oFileFinder.click();
        },

        onFooterButton: async function (oEvent, sFlag) {
            if (sFlag === "edit") {
                this.getView().getModel("searchModel").setProperty("/yearMonth", this.getView().getModel("uiModel").getProperty("/acceptYMTable"))
                this._tableSetting();
                this.getView().getModel("uiModel").setProperty("/edit", true)
                let oTable = this.byId("addTargetTable")
                oTable.setSelectionMode("Multi") // 선택 모드 해제
            } else if (sFlag === "save") {
                let aData = this.getView().getModel("expenseCoModel").getData();
                let sAddText = this._ymTextMaking(aData.filter((oData) => oData.state === "Information").length,
                    aData.filter((oData) => oData.state === "Error").length,
                    aData.filter((oData) => oData.state === "Warning").length);
                let bConfirm = await Module.messageBoxConfirm('information', sAddText + "\n실적 반영하시겠습니까?", "실적 반영");
                if (!bConfirm) return;

                // 삭제 추가 변경점 있는지 확인
                let oFindData = aData.find((oData) => oData.state !== "None")
                if (!oFindData) {
                    MessageToast.show("변경된 데이터가 없습니다.")
                    return;
                }



                // 삭제와 생성 데이터 추출
                let aDelete = [];
                let aCreate = [];
                let aUpdate = [];

                aData.forEach((oData) => {
                    if (oData.state === "Information") {
                        delete oData.state
                        delete oData.status
                        for (const sCCol of this._changableCol) {
                            delete Object(oData)[`${sCCol}_base`]
                            if (sCCol.includes("_amt")) {

                                Object(oData)[`${sCCol}`] = String(Object(oData)[`${sCCol}`]) // string화

                                if (Object(oData)[`${sCCol}`].includes(',')) { //,제거
                                    Object(oData)[`${sCCol}`] = Object(oData)[`${sCCol}`].replaceAll(',', "")
                                }

                                //소숫점 다음이 없을 경우 처리
                                if (Object(oData)[`${sCCol}`].includes('.')) {
                                    let aSplit = Object(oData)[`${sCCol}`].split('.')
                                    if (aSplit[1].length === 0) {
                                        Object(oData)[`${sCCol}`] = Object(oData)[`${sCCol}`] + "00"
                                    }
                                }

                            }
                        }
                        aCreate.push(oData)
                    } else if (oData.state === "Warning") {
                        delete oData.state
                        for (const sCCol of this._changableCol) {
                            delete Object(oData)[`${sCCol}_base`]
                        }
                        aDelete.push(oData)
                    } else if (oData.state === "Error") {
                        delete oData.state
                        for (const sCCol of this._changableCol) {
                            delete Object(oData)[`${sCCol}_base`]
                            if (sCCol.includes("_amt")) {
                                Object(oData)[`${sCCol}`] = String(Object(oData)[`${sCCol}`])

                                if (Object(oData)[`${sCCol}`].includes(',')) { // string화
                                    Object(oData)[`${sCCol}`] = Object(oData)[`${sCCol}`].replaceAll(',', "")
                                }

                                //소숫점 다음이 없을 경우 처리
                                if (Object(oData)[`${sCCol}`].includes('.')) {
                                    let aSplit = Object(oData)[`${sCCol}`].split('.')
                                    if (aSplit[1].length === 0) {
                                        Object(oData)[`${sCCol}`] = Object(oData)[`${sCCol}`]
                                    }
                                }
                            }
                        }
                        aUpdate.push(oData)
                    }
                })

                let oModel = await this.getView().getModel("pl")

                // 삭제 실행
                // 바인딩 context delete
                if (aDelete.length > 0) {
                    let aDeleteCut = [];
                    if (aDelete.length > 100) {
                        let nCycle = Number((aDelete.length / 100).toPrecision(1)) // 100단위로 싸이클 결정 120 이면 2사이클 필요 
                        for (let nC = 0; nC < nCycle + 1; nC++) {
                            if (nC === 0) { // 첫 사이클 0~99
                                for (let i = 0; i < 100; i++) {
                                    aDeleteCut.push(aDelete[i])
                                }
                                await deleteRequest(aDeleteCut);
                                aDeleteCut = []; // 초기화
                            } else if (nC === nCycle) { //마지막 싸이클
                                for (let i = nC * 100; i < aDelete.length; i++) {
                                    aDeleteCut.push(aDelete[i])
                                }
                                await deleteRequest(aDeleteCut);
                                await this._search();
                                aDeleteCut = []; // 초기화

                            } else { //중간 싸이클
                                for (let i = nC * 100; i < (nC + 1) * 100 - 1; i++) {
                                    aDeleteCut.push(aDelete[i])
                                }
                                await deleteRequest(aDeleteCut);
                                aDeleteCut = []; // 초기화

                            }
                        }
                    } else {
                        await deleteRequest(aDelete)
                        await this._search();
                    }


                    async function deleteRequest(aDeleteData) {
                        let deletePromises = aDeleteData.map(async (oData) => {
                            let oContext = oModel.bindContext(`/if_wg(year='${oData.year}',month='${oData.month}',prj_no='${oData.prj_no.trim().replaceAll(" ", "%20")}')`, undefined, {
                                $$updateGroupId: "insertList"
                            })
                            let oRequest = await oContext.getBoundContext();
                            await oRequest.requestObject()
                            await oRequest.delete()
                        });

                        // await Promise.all(deletePromises)
                    }


                }


                //바인딩 context new
                if (aCreate.length > 0) {
                    aCreate.forEach(async (oNewData) => {
                        oNewData.flag = "";
                        oNewData.prj_no = oNewData.prj_no.trim();
                        let oListBinding = await oModel.bindList("/if_wg", undefined, undefined, undefined, {
                            $$updateGroupId: "insertList"
                        })
                        oListBinding.create(oNewData)
                    })

                }

                //바인딩 context update
                if (aUpdate.length > 0) {
                    aUpdate.forEach(async (oData) => {
                        let oContext = await oModel.bindContext(`/if_wg(year='${oData.year}',month='${oData.month}',prj_no='${oData.prj_no.trim().replaceAll(" ", "%20")}')`, undefined, {
                            $$updateGroupId: "insertList"
                        })

                        let oRequest = await oContext.getBoundContext();

                        for (const sCCol of this._changableCol) { //데이터 수정
                            oRequest.setProperty(`${sCCol}`, Object(oData)[`${sCCol}`]);
                        }
                    })
                }
                let sYear = aData[0].year
                let sMonth = aData[0].month
                // submitBatch
                await Promise.all([
                    oModel.submitBatch("insertList")
                ]).then(async () => {
                    let oAccpetYM = this._getYMFormat(this.getView().getModel("uiModel").getProperty("/acceptYMTable"));
                    let oIfModel = await this.getOwnerComponent().getModel("if");
                    let oIfBinding = oIfModel.bindContext(`/execute_pl_wg_batch(year='${oAccpetYM.year}',month='${oAccpetYM.month}')`);
                    let oIfResult = await oIfBinding.requestObject()
                    if (oIfResult["code"] === "ok") {
                        MessageToast.show("저장이 완료되었습니다.");
                    } else {
                        MessageToast.show("이관 처리에 실패했습니다.\n관리자에게 문의해주세요");
                    }
                    this.getView().getModel("searchModel").setProperty("/yearMonth", new Date(sYear, sMonth - 1))
                    oModel.resetChanges("insertList")
                    this._search();
                }).catch((oError) => {
                    MessageToast.show("저장에 실패하였습니다.");
                    oModel.resetChanges("insertList")
                    console.error(oError)
                })
            } else if (sFlag === "cancel") {
                //변경점 있는지 확인
                let aData = this.getView().getModel("expenseCoModel").getData()
                let oFindData = aData.find((oData) => oData.state !== "None")
                if (oFindData) {
                    let bConfirm = await Module.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 취소하시겠습니까?', '취소 확인');
                    if (!bConfirm) return;
                }

                this._search();

            }
        },

        /**
         * data input에 0이 잇을 경우 클릭시 칸을 비움으로서, 유저 사용성 향상
         * data input에 아무런 값이 없는 상태에서 다른 일을 진행할때, 0 입력으로 유저 사용성 향상
         */
        onAfterRendering: function () {
            this.getView().$().on("click", "input", function (oEvent) {
                if ($(oEvent.target).attr("id").includes("prjNo")) { return; }
                if ($(oEvent.target).attr("id").includes("rodrCode")) { return; }
                if ($(oEvent.target).attr("id").includes("saleCode")) { return; }
                if ($(oEvent.target).attr("id").includes("searchMonthYear")) {
                    this.getView().getModel("searchModel").setProperty("/beforeData", oEvent.target.value)
                    return;
                }
                let value = oEvent.target.value;
                if (Number(value) === 0) {
                    oEvent.target.value = "";
                }
            }.bind(this))



            this.getView().$().on("focusout", "input", function (oEvent) {
                if ($(oEvent.target).attr("id").includes("prjNo")) { return; }
                if ($(oEvent.target).attr("id").includes("rodrCode")) { return; }
                if ($(oEvent.target).attr("id").includes("saleCode")) { return; }
                if ($(oEvent.target).attr("id").includes("searchMonthYear")) { return; }
                let value = oEvent.target.value;

                if (value === '' || Number(value) === 0) {
                    oEvent.target.value = "0";
                }
            })


        },

        /**
         * input 유효성 체크
         * @param {*} oEvent 
         */
        onChange: async function (oEvent) {
            let oModel = await this.getView().getModel("pl")

            //변경된 데이터값
            let newValue = oEvent.getParameter("value")

            //컬럼 값
            let column = oEvent.getSource().getBinding("value").sPath

            //행 데이터
            let oData = oEvent.getSource().getBindingContext("expenseCoModel").getObject()

            //데이터 소스
            let oSource = oEvent.getSource()
            oSource.attachBrowserEvent("focusout", function () {
                oSource.setValueState(coreLib.ValueState.None);

            }.bind(this));


            let sResult = oEvent.getParameter('value')
            if (this._changableCol.includes(column)) {

                if (column.includes("_amt")) {
                    //데이터 형식 변경                 
                    let sLastResult = oEvent.getSource().getLastValue()
                    let sChangeTarget;

                    for (let i = 0; i < sResult.length; i++) {
                        if (sResult[i] !== sLastResult[i]) {
                            sChangeTarget = sLastResult[i]
                            break;
                        }
                    }


                    if (sResult === null || sResult === undefined || sResult === '') //비어있는 데이터면 0
                    { sResult = '0' }

                    if ((/[^0-9\.,-]/g).test(sResult)) {
                        oSource.setValueState(coreLib.ValueState.Error);
                        oSource.setValueStateText("숫자를 입력해주세요.");
                    }
                    let iBeforLength = sResult.length // 변경전 길이


                    sResult = sResult.replaceAll(/[^0-9\.-]/g, "")// 숫자 . - 를 제외한 나머지 다 제거

                    sResult = minusTest(sResult) //- 맨앞에 한번만

                    if (sResult.includes('-')) { //정수의 맨 앞부분 0 제거 로직
                        if (sResult.split('-')[1] !== '0' && sResult.split('-')[1] !== '') {
                            sResult = offFirstZero(sResult);
                        }
                    } else {
                        sResult = offFirstZero(sResult);
                    }

                    function offFirstZero(sResult) {
                        if (sResult.includes('.')) { // 소숫점 포함한 경우일 경우                    
                            sResult.split('.')[0] = String(Number(sResult.split('.')[0]))//맨 앞에 0 제거용 로직                    
                        } else {
                            sResult = String(Number(sResult))//맨 앞에 0 제거용 로직
                        }

                        return sResult
                    }


                    function minusTest(sResult) {
                        // -는 1번만 사용 가능하게
                        if (sResult.includes('-')) { // - 있나 없나
                            if (sResult.split('-').length > 2) { // - 2개 이상?
                                sResult = sResult.replaceAll("-", "") //전체 - 제거
                                sResult = "-" + sResult //가장 앞에 - 삽입
                            }

                            if (sResult.split('-')[0].length > 0) { // 중간에 - 삽입
                                sResult = sResult.replaceAll("-", "") //전체 - 제거
                            }
                        }
                        return sResult
                    }

                    function maxDecimal2(sResult) {
                        if (sResult.includes('..')) { sResult = sResult.replace('..', '.') }
                        let aSplit = sResult.split('.')

                        if (aSplit[1].length >= 2 || aSplit.length > 2) { //소숫점 다음 2자리 유지 로직
                            sResult = aSplit[0] + '.' + aSplit[1][0] + aSplit[1][1]
                        } else if (aSplit[1].length === 1) {
                            sResult = aSplit[0] + '.' + aSplit[1]
                        } else if (!aSplit[1]) {
                            sResult = aSplit[0] + '.'
                        }

                        return sResult
                    }

                    let oDom = oEvent.getSource().getFocusDomRef();

                    let cursorLocation = Number(oDom.selectionStart) // 커서위치
                    let cursorLocation2 = Number(oDom.selectionEnd)


                    if (sResult.length > 3) { //3글자 이상일 경우
                        if (sResult.includes('.')) { // 소숫점 포함한 경우일 경우 
                            sResult = maxDecimal2(sResult)
                            let aSplit = sResult.split('.')
                            aSplit[0] = aSplit[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") // 3글자 마다 ,삽입 

                            sResult = aSplit[0] + '.' + aSplit[1]
                        } else {
                            sResult = sResult.replace(/\B(?=(\d{3})+(?!\d))/g, ",")  // 3글자 마다 ,삽입
                        }
                    } else {
                        if (sResult.includes('.')) {
                            sResult = maxDecimal2(sResult)
                        }
                    }

                    //커서 위치 기준으로 앞에 ,가 얼마나 추가되었는지에 대한 역산

                    let afterLength = sResult.length;

                    let difference = afterLength - iBeforLength

                    if (sChangeTarget === ',') {

                        if (sResult[cursorLocation + difference] === "," && sResult[cursorLocation2 + difference] === ",") {
                            // oDom.setSelectionRange(cursorLocation+difference-1, cursorLocation+difference-1);
                            sResult = sResult.slice(0, (cursorLocation - 1)) + sResult.slice(cursorLocation)

                            // cursorLocation -= 1
                            sResult = sResult.replaceAll(/[^0-9\.-]/g, "")// 숫자 . - 를 제외한 나머지 다 제거

                            if (sResult.includes('.')) { // 소숫점 포함한 경우일 경우 
                                sResult = maxDecimal2(sResult)
                                let aSplit = sResult.split('.')
                                aSplit[0] = aSplit[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") // 3글자 마다 ,삽입 

                                sResult = aSplit[0] + '.' + aSplit[1]

                            } else {
                                sResult = sResult.replace(/\B(?=(\d{3})+(?!\d))/g, ",")  // 3글자 마다 ,삽입
                            }
                            afterLength = sResult.length;
                            difference = afterLength - iBeforLength
                        } else if (sResult[cursorLocation] === "," && sResult[cursorLocation2] === ",") {

                            // oDom.setSelectionRange(cursorLocation+difference-1, cursorLocation+difference-1);
                            sResult = sResult.slice(0, (cursorLocation - 1)) + sResult.slice(cursorLocation)

                            // cursorLocation -= 1
                            sResult = sResult.replaceAll(/[^0-9\.-]/g, "")// 숫자 . - 를 제외한 나머지 다 제거

                            if (sResult.includes('.')) { // 소숫점 포함한 경우일 경우 
                                sResult = maxDecimal2(sResult)
                                let aSplit = sResult.split('.')
                                aSplit[0] = aSplit[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") // 3글자 마다 ,삽입 

                                sResult = aSplit[0] + '.' + aSplit[1]

                            } else {
                                sResult = sResult.replace(/\B(?=(\d{3})+(?!\d))/g, ",")  // 3글자 마다 ,삽입
                            }
                            afterLength = sResult.length;
                            difference = afterLength - iBeforLength


                        }
                    }

                    oEvent.getSource().setValue(sResult)
                    oDom.setSelectionRange(cursorLocation + difference, cursorLocation + difference)


                } else {
                    sResult = sResult.replaceAll(" ", "")
                    oEvent.getSource().setValue(sResult)
                }

                if (oData.state !== "Information" && oData.state !== "Warning") {
                    oData.state = "None"
                    for (const sCCol of this._changableCol) {
                        if (sCCol.includes("_amt") && Number(Object(oData)[`${sCCol}`].replace(",", "")) !== Number(Object(oData)[`${sCCol}_base`].replace(",", ""))) {
                            oData.state = "Error"
                        } else if (!sCCol.includes("_amt") && Object(oData)[`${sCCol}`] !== Object(oData)[`${sCCol}_base`]) {
                            oData.state = "Error"
                        }
                    }
                }

            }
            // 프로젝트 번호 make
            oData.prj_no = `WO-${oData.rodr_ccorg_cd}-${oData.sale_ccorg_cd}`

            // 행추가 혹은 삭제가 아닐 경우 작동
            if (oData.state !== "Information" && oData.state !== "Warning") {
            } else if (oData.state === "Information") {
                this.getView().getModel("uiModel").setProperty("/saveAble", false)

                // 중복 entity 데이터 회피용
                let aAllData = this.getView().getModel("expenseCoModel").getData();
                if (oData.prj_no) {
                    let aFindTarget = aAllData.filter((oAllData) => {if(oData.prj_no?.trim() === oAllData.prj_no?.trim() && oAllData.status !== 'tc') return oData})
                    
                    if (aFindTarget.length >= 2) {
                        // MessageToast.show("해당 데이터의 Seq, ERP Cost Center, 계정코드, 중계정에 해당하는 데이터가 존재합니다.");                        
                        this.getView().getModel("uiModel").setProperty("/saveAble", false)

                    } else {

                        // 신규 데이터의 요구 데이터 확인하여 버튼 활성화
                        let bFlag = true;
                        aAllData.forEach((oAllData) => {
                            if (this._requiredCol.some(sColName => oAllData[sColName] === undefined || oAllData[sColName] === null || oAllData[sColName] === '')) {//데이터 비어있는지 확인
                                bFlag = false;
                            }

                            if (oAllData.sale_ccorg_cd === null || oAllData.sale_ccorg_cd === undefined || oAllData.sale_ccorg_cd === '') {
                                bFlag = false;
                            }

                            if (oAllData.rodr_ccorg_cd === null || oAllData.rodr_ccorg_cd === undefined || oAllData.rodr_ccorg_cd === '') {
                                bFlag = false;
                            }

                            if (aAllData.filter((oTargetAllData) => oAllData.prj_no === oTargetAllData.prj_no && oTargetAllData.status !== 'tc').length >= 2) {
                                bFlag = false;

                            }
                        })

                        this.getView().getModel("uiModel").setProperty("/saveAble", bFlag)
                    }
                }
            }
        },

        onDelete: async function (oEvent) {
            let oTable = this.byId("addTargetTable")
            let oModel = this.getView().getModel("expenseCoModel")

            let aSelectedList = oTable.getSelectedIndices();

            if (aSelectedList.length === 0) {
                let bConfirm = await Module.messageBox('warning', '삭제할 행을 선택해주세요.', '행 삭제 오류');
                if (!bConfirm) return;
            } else if (aSelectedList.length > 0) {
                let i = 0;
                aSelectedList.forEach((iSelectIndex) => {
                    if (oModel.getData()[iSelectIndex - i].state === "Information") {
                        oModel.getData().splice(iSelectIndex - i, 1)
                        i++
                    } else {
                        if(oModel.getData()[iSelectIndex].status !== 'tc'){
                            oModel.getData()[iSelectIndex].state = "Warning"
                        }                        
                    }

                })

                oModel.refresh(true)
                this.getView().getModel("searchModel").setProperty("/count", oModel.getData().length);
            }

            // 신규 데이터의 요구 데이터 확인하여 버튼 활성화
            let bFlag = true;
            oModel.getData().forEach((oAllData) => {
                if (this._requiredCol.some(sColName => oAllData[sColName] === undefined || oAllData[sColName] === null || oAllData[sColName] === '')) {
                    bFlag = false;
                    return;
                }
            })

            this.getView().getModel("uiModel").setProperty("/saveAble", bFlag)

            this.getView().getModel("uiModel").setProperty("/deleteSet", false)

        },

        onResetData: async function (oEvent) {
            let iIndex = oEvent.getSource().getParent().getParent().getIndex()
            let oModel = this.getView().getModel("expenseCoModel")
            let oData = oModel.getData()[iIndex]
            this._changableCol.forEach((sCCol) => {
                Object(oData)[`${sCCol}`] = Object(oData)[`${sCCol}_base`]
            })
            oData.state = "None"

            oModel.refresh(true);

        },

        onAdd: async function () {
            let oTable = this.byId("addTargetTable");
            let iBindingLength = oTable.getBinding("rows").getLength();
            let oModel = await this.getView().getModel("expenseCoModel")
            let oYearMonth = this.getView().getModel("searchModel").getProperty("/yearMonth")
            let oMonth = String(oYearMonth.getMonth() + 1).padStart(2, "0")

            let oData = {
                'state': "Information",
                'year': String(oYearMonth.getFullYear()),
                'month': oMonth,
                'rodr_ccorg_cd': '',
                'sale_ccorg_cd': '',
                'status': 'wg'

            }

            this._monthlyValue.forEach((oVal) => {
                for (let i = 1; i < 13; i++) {
                    Object(oData)[`${oVal.col}${i}_amt`] = 0;
                }
            });

            oModel.getData().push(oData)

            oModel.refresh(true)
            oTable.setFirstVisibleRow(iBindingLength - 1);
            this.getView().getModel("searchModel").setProperty("/count", oModel.getData().length);

            this.getView().getModel("uiModel").setProperty("/saveAble", false)
        },
        /**
        * 포멧터
        * @param {*} iValue 
        * @param {String} sType 
        * @returns 
        */
        onFormatPerformance: function (iValue, sType) {
            return Module.valueFormat(sType, iValue)
        },
        /**
         * 추가 변경 삭제 건의 수량 받아서 메시지 출력 메서드
         * @param {Number} iCreate 
         * @param {Number} iUpdate 
         * @param {Number} iDelete 
         * @returns String
         */
        _ymTextMaking: function (iCreate, iUpdate, iDelete) {
            let sAcceptYM = this.getView().getModel("uiModel").getProperty("/acceptYMTable");
            let sYear = sAcceptYM.getFullYear();
            let sMonth = sAcceptYM.getMonth() + 1;
            let sBaseText = `${sYear}년 ${sMonth}월`;
            if (iCreate > 0 || iUpdate > 0 || iDelete > 0) {
                sBaseText += "("
            } else {
                sBaseText += " 기존데이터와 동일합니다."
            }

            let aText = []

            if (iCreate > 0) { aText.push(`추가 ${iCreate}건`) }
            if (iUpdate > 0) { aText.push(`변경 ${iUpdate}건`) }
            if (iDelete > 0) { aText.push(`삭제 ${iDelete}건`) }

            sBaseText += aText.join(', ')

            if (iCreate > 0 || iUpdate > 0 || iDelete > 0) { sBaseText += ")" }

            return sBaseText;
        },
        /**
         * CharCode => String
         * @param {Number} n 
         * @returns String
         */
        _numberToExcelColumn: function (n) {
            let result = '';
            while (n > 0) {
                const mod = (n - 1) % 26;
                result = String.fromCharCode(65 + mod) + result;
                n = Math.floor((n - 1) / 26);
            }
            return result;
        },

        /**
         * 엑셀 컬럼 추출
         * @param {Number} n 
         * @returns Array
         */
        _generateExcelColumns: function (n) {
            const list = [];
            for (let i = 1; i <= n; i++) {
                list.push(this._numberToExcelColumn(i))
            }
            return list;
        },
        /**
         * table rowSelect event
         * @param {*} oEvent 
         */
        onRowSelect: function (oEvent) {

            let iTableSelect = this.byId(Fragment.createId("excelDownloadDialog", "excelExportSelect")).getSelectedIndices().length
            let iTableSelect2 = this.byId(Fragment.createId("excelDownloadDialog", "excelExportSelect2")).getSelectedIndices().length
            let iTableSelect3 = this.byId(Fragment.createId("excelDownloadDialog", "excelExportSelect3")).getSelectedIndices().length

            let iSelected = iTableSelect + iTableSelect2 + iTableSelect3
            if (iSelected > 0) {
                this.getView().getModel("uiModel").setProperty("/excelExport", true)
            } else {
                this.getView().getModel("uiModel").setProperty("/excelExport", false)
            }

        },
        /**
         * TC Project table rowSelect Event
         * @param {*} oEvent 
         */
        onRowSelect2: function (oEvent) {
            let iSelected = oEvent.getSource().getSelectedIndices().length

            if (iSelected > 0) {
                this.getView().getModel("uiModel").setProperty("/deleteRowAble", true)
            } else {
                this.getView().getModel("uiModel").setProperty("/deleteRowAble", false)
            }

        },
        onTcSearch: async function (oEvent) {
            //수정중일경우 검색할시
            let oUiModel = this.getView().getModel("uiModel")
            let bEditFlag = oUiModel.getProperty("/tcProjectEdit")
            let oSearchModel = this.getView().getModel("searchModel")

            if (!bEditFlag) {
                let bConfirm = await Module.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 검색하시겠습니까?', '검색');
                if (!bConfirm) {
                    oEvent.getSource().setValue(oSearchModel.getProperty("/beforeData"))
                    return;
                }
            }
            await this._tcDataSetting();
            MessageToast.show("검색이 완료되었습니다.");


        },

        /**
         * TC Project table data setting
         */
        _tcDataSetting: async function () {
            let oTable = this.byId(Fragment.createId("TcProjectDialog", "tcPrjocetTable"))
            oTable?.setBusy(true)
            let oPlModel = this.getOwnerComponent().getModel("pl")
            let oSearchData = this.getView().getModel("searchModel").getData();

            let totalFilter = [];

            // 마감년월 필터
            if (oSearchData.yearMonthFragment) {
                let aFilter = new Filter({
                    filters: [
                        new Filter("year", FilterOperator.EQ, `${oSearchData.yearMonthFragment.getFullYear()}`),
                        new Filter("month", FilterOperator.EQ, `${String(oSearchData.yearMonthFragment.getMonth() + 1).padStart(2, "0")}`),
                    ],
                    and: true
                })
                totalFilter.push(aFilter)
            }

            // 프로젝트 필터
            if (oSearchData.proNo) {
                let oProjectFilter = new Filter("prj_no", FilterOperator.Contains, oSearchData.proNo)
                totalFilter.push(oProjectFilter)
            }


            // 수주조직코드 필터
            if (oSearchData.rodr_ccorg_cd) {
                let oCcorgFilter = new Filter("rodr_ccorg_cd", FilterOperator.Contains, oSearchData.rodr_ccorg_cd)
                totalFilter.push(oCcorgFilter)
            }


            // 매출조직코드 필터
            if (oSearchData.sale_ccorg_cd) {
                let oSaleFilter = new Filter("sale_ccorg_cd", FilterOperator.Contains, oSearchData.sale_ccorg_cd)
                totalFilter.push(oSaleFilter)
            }

            // 필터 종합
            let andFilter = new Filter({
                filters: totalFilter,
                and: true
            })

            // 선택 요소
            let aSelect1 = ['year', 'month', 'prj_no', 'prj_nm', 'rodr_ccorg_cd', 'sale_ccorg_cd']
            let aKeyWord1 = [{ name: "매출", col: "sale_m" }, { name: "수행", col: "prj_prfm_m" }, { name: "마진", col: "margin_m" }]
            aKeyWord1.forEach(oKeyWord => {
                for (let i = 1; i < 13; i++) { aSelect1.push(`${oKeyWord.col}${i}_amt`) }
            })

            let oSelect1 = { $select: aSelect1.join(',') }
            let aTcPrjoectData = await Module.getBindListData(oPlModel, "/tc_view", null, null, andFilter, oSelect1)

            // 변경 관련 기존코드 추가
            let aBaseData = ['rodr_ccorg_cd']
            aTcPrjoectData = this._addBaseData(aTcPrjoectData, aBaseData)

            this.getView().setModel(new JSONModel(aTcPrjoectData), 'tcProjectModel')
            let oUiModel = this.getView().getModel("uiModel")
            oUiModel.setProperty("/tcProjectCount", aTcPrjoectData.length)
            oUiModel.setProperty("/tcProjectEdit", true)
            oTable?.setBusy(false)
        },

        /**
         * TC Fragment Open
         */
        onOpenTc: async function () {
            this.getView().setBusy(true)
            let oUiModel = this.getView().getModel("uiModel")
            let oSearchModel = this.getView().getModel("searchModel")
            let aKeyWord1 = [{ name: "매출", col: "sale_m" }, { name: "수행", col: "prj_prfm_m" }, { name: "마진", col: "margin_m" }]

            // 검색 창 초기화
            oSearchModel.setProperty("/proNo", "")
            oSearchModel.setProperty("/rodr_ccorg_cd", "")
            oSearchModel.setProperty("/sale_ccorg_cd", "")
            oSearchModel.setProperty("/yearMonthFragment", oSearchModel.getProperty("/yearMonth"))

            await this._tcDataSetting();

            if (!this._tcProjectDialog) {
                let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
                await this.loadFragment({
                    id: "TcProjectDialog",
                    name: `${sComponentName}.view.fragment.TcProject`,
                    controller: this,
                }).then(function (oDialog) {
                    this._tcProjectDialog = oDialog;
                }.bind(this));

                let oTcPrjocetTable = this.byId(Fragment.createId("TcProjectDialog", "tcPrjocetTable"))

                this._tcTableSetting(oTcPrjocetTable, aKeyWord1)
            }

            oUiModel.setProperty("/tcProjectEdit", true)
            oUiModel.setProperty("/tcProjectSaveAble", true)

            this._tcProjectDialog.open();


            this._tcProjectDialog.$().on("click", "input", function (oEvent) {
                oSearchModel.setProperty("/beforeData", oEvent.target.value)
            })
            this.byId(Fragment.createId("TcProjectDialog", "searchMonthYear")).attachAfterValueHelpOpen(function (oEvent) {
                this.getView().getModel("searchModel").setProperty("/beforeData", oEvent.getSource().getValue())
            }.bind(this))

            this.getView().setBusy(false)
        },
        /**
         * 
         * @returns 변경데이터 체크해서 저장을 진행할지 튕겨낼지 에 대한 요소 확인
         */
        _checkTcChangeData: function () {
            let bFlag = true;

            let aTcProjectData = this.getView().getModel('tcProjectModel').getData()

            aTcProjectData.forEach(oData => {
                if (oData.rodr_ccorg_cd?.trim() !== oData.rodr_ccorg_cd_base?.trim()) {
                    bFlag = false;
                }
            })

            return bFlag
        },

        _chekTcNullData: function () {
            let bFlag = false;

            let aTcProjectData = this.getView().getModel('tcProjectModel').getData()

            aTcProjectData.forEach(oData => {
                if (oData.rodr_ccorg_cd === "" || oData.rodr_ccorg_cd === null || oData.rodr_ccorg_cd === undefined) {
                    bFlag = true;
                }
            })

            return bFlag
        },

        /**
         * 비교 컬럼 추가
         * @param {Array} aData 원데이터
         * @param {Array} aBaseData 비교용 데이터 추가 대상 컬럼 리스트
         * @returns 
         */
        _addBaseData: function (aData, aBaseData) {
            aData.forEach((oData) => {                
                aBaseData.forEach((oBase) => {
                    oData[oBase] = oData[oBase]? oData[oBase] : ''
                    oData[`${oBase}_base`] = oData[oBase]? oData[oBase] : '';
                })
            })
            return aData
        },
        /**
         * TC 프로젝트 조회/수정 컬럼 설정
         * @param {*} oTable 
         * @param {Array} aMonthlyValue 
         */
        _tcTableSetting: function (oTable, aMonthlyValue) {
            let sModel = oTable.getBindingInfo("rows").model
            aMonthlyValue.forEach((oVal) => {
                for (let i = 1; i < 13; i++) {
                    let oColumn = new Column({
                        multiLabels: [
                            new Label({ text: oVal.name, width: "100%", textAlign: "Center", wrapping: true, }),
                            new Label({ text: `${i}월`, width: "100%", textAlign: "Center", wrapping: true, }),
                        ],
                        template: new VBox({
                            items: [
                                new Text({
                                    text: {
                                        path: `${sModel}>${oVal.col}${i}_amt`
                                    },
                                    tooltip: {
                                        path: `${sModel}>${oVal.col}${i}_amt`
                                    },
                                    wrapping: false,
                                    width: "100%",
                                    textAlign: "End"
                                })
                            ]
                        }),
                        width: "9rem"
                    })
                    if (i === 1) {
                        oColumn.setHeaderSpan(12);
                    }
                    // 컬럼추가
                    oTable.addColumn(oColumn)
                }
            })

        },

        /**
         * TC 프로젝트 하단 버튼
         * @param {*} oEvent 
         * @param {String} sFlag 
         */
        onTcProjectButton: async function (oEvent, sFlag) {
            let oSelectModel = this.getView().getModel("uiModel")
            let bFlag = await this._checkTcChangeData();
            switch (sFlag) {
                case 'Edit':
                    oSelectModel.setProperty("/tcProjectEdit", false)
                    break;

                case 'Save':
                    
                    if (bFlag) {
                        MessageBox.error("변경된 데이터가 없습니다", { title: "데이터 오류" });
                        return;
                    } else {
                        // let bFlag2 = await this._chekTcNullData();
                        // if (bFlag2) {
                        //     MessageBox.error("수주조직코드가 비어있는 데이터가 있습니다", { title: "데이터 오류" });
                        //     this._tcProjectDialog.setBusy(false);
                        //     return;
                        // } else {
                            let bConfirm = await Module.messageBoxConfirm('information', "수주조직코드를 반영하시겠습니까?", "수주조직코드 반영");
                            if (!bConfirm) {
                                return;
                            }
                            this._saveTcData();
                        // }
                    }

                    break;

                case 'Cancel':
                    if (!bFlag) {//변경된 데이터가 있을 경우
                        let bConfirm = await Module.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 취소하시겠습니까?', '취소 확인');
                        if (!bConfirm) return;
                        await this._tcDataSetting();
                    }

                    oSelectModel.setProperty("/tcProjectEdit", true)
                    break;

                case 'Close':
                    if (!bFlag) {//변경된 데이터가 있을 경우
                        let bConfirm = await Module.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 취소하시겠습니까?', '취소 확인');
                        if (!bConfirm) return;
                    }
                    this._tcProjectDialog.close()
                    break;

                default:
                    console.log("관리자에게 문의해주시기 바랍니다.")
                    break;
            }
        },

        _saveTcData: async function () {
            this._tcProjectDialog.setBusy(true);
            //변경된 데이터 추출
            let aTcProjectData = this.getView().getModel('tcProjectModel').getData()
            let aTcProjectSaveData = [];

            aTcProjectData.forEach(oData => {
                if (oData.rodr_ccorg_cd !== null && oData.rodr_ccorg_cd !== undefined && oData.rodr_ccorg_cd !== "") {
                    if (oData.rodr_ccorg_cd !== oData.rodr_ccorg_cd_base) {
                        aTcProjectSaveData.push(oData)
                    }
                }
            })

            // 데이터 전송
            let oCmModel = this.getOwnerComponent().getModel("cm")
            let aPrjoectTcMapData = await Module.getBindListData(oCmModel, "/project_tc_map")

            aTcProjectSaveData.forEach(async (oData) => {
                let bFlag = aPrjoectTcMapData.find(oMapData => oMapData.prj_no === oData.prj_no)
                if (bFlag) { // 수정
                    let oContext = await oCmModel.bindContext(`/project_tc_map(prj_no='${oData.prj_no}')`, undefined, {
                        $$updateGroupId: "wg"
                    })

                    let oRequest = oContext.getBoundContext();
                    oRequest.setProperty(`rodr_ccorg_cd`, oData.rodr_ccorg_cd)
                } else { // 신규
                    let oListBinding = await oCmModel.bindList(`/project_tc_map`, undefined, undefined, undefined, {
                        $$updateGroupId: "wg"
                    })
                    oListBinding.create({
                        "prj_no": oData.prj_no,
                        "rodr_ccorg_cd": oData.rodr_ccorg_cd
                    })
                }
            })

            Promise.all([
                oCmModel.submitBatch("wg")
            ]).then(async () => {
                let oAccpetYM = this._getYMFormat(this.getView().getModel("uiModel").getProperty("/acceptYMTable"));
                let oIfModel = await this.getOwnerComponent().getModel("if");
                let oIfBinding = oIfModel.bindContext(`/execute_pl_wg_batch(year='${oAccpetYM.year}',month='${oAccpetYM.month}')`);
                let oIfResult = await oIfBinding.requestObject()
                this._tcProjectDialog.setBusy(false);
                if (oIfResult["code"] === "ok") {
                    MessageToast.show("업로드되었습니다.");
                } else {
                    MessageToast.show("이관 처리에 실패했습니다.\n관리자에게 문의해주세요");
                }
                oCmModel.resetChanges("wg");
                this._tcProjectDialog.close();
            }).catch((oError) => {
                this._tcProjectDialog.setBusy(false);
                oCmModel.resetChanges("wg");
                MessageToast.show("오류가 발생했습니다.");
                console.error(oError)
            })



        },
        /**FRAGMENT 빈칸제거 */
        onFragmentChange: function (oEvent) {
            let sValue = oEvent.getParameter("value")
            sValue = sValue.replaceAll(" ", "")

            if (sValue.length > 8) {
                sValue = sValue.slice(0, 8)
            }
            let oContext = oEvent.getSource().getBinding("value").getContext()
            oContext.setProperty("rodr_ccorg_cd", sValue)
            oContext.getModel().refresh(true)
            // let aData = this.getView().getModel("tcProjectModel").getData()
            // let bFlag = true;
            // aData.forEach((oData) => {
            //     if (oData.rodr_ccorg_cd === undefined || oData.rodr_ccorg_cd === null || oData.rodr_ccorg_cd === '') {
            //         bFlag = false;
            //     }
            // })

            // this.getView().getModel("uiModel").setProperty("/tcProjectSaveAble", bFlag)
            this.getView().getModel("uiModel").refresh(true)


        },

        onChangeMonth: function (oEvent, sFlag) {
            let oDatePicker = oEvent.getSource();
            let sValue = oEvent.getParameter("value")

            const oPattern = /^\d{4}-\d{2}$/; //  ex ) '2025-10'
            const oDate = new Date(sValue);
            const [year, month] = sValue.split('-').map(Number);
            const isValidDate = oDate.getFullYear() === year && oDate.getMonth() + 1 === month

            if (!oPattern.test(sValue) && sValue !== '') {
                oDatePicker.setValueState('Error')
                oDatePicker.setValueStateText('형식에 맞지 않는 날짜입니다.')
            }
            else if (!isValidDate && sValue !== '') {
                oDatePicker.setValueState('Error')
                oDatePicker.setValueStateText('존재하지 않는 날짜입니다.')
            } else {
                oDatePicker.setValueState('None')
                oDatePicker.setValueStateText('')
                if (sFlag === 'TC') {
                    this.onTcSearch(oEvent);
                } else {
                    this.onSearch(oEvent);
                }

            }
        },

        //수주조직코드, 매출조직코드 check 
        onCodeCheck: function (inputValue1, projectCode) {
            // 값이 있는지 없는지 확인
            if (inputValue1 === '' || inputValue1 === null || inputValue1 === undefined) {
                return "Error"
            }
            // 동일 프로젝트 번호 있는지 확인
            let aData = this.getView().getModel("expenseCoModel").getData()
            let aTarget = aData.filter(oData => oData.prj_no === projectCode && oData.status !== 'tc')
            if (aTarget?.length > 1) {
                return "Error"
            }

            return "None"
        },

        //수주조직코드, 매출조직코드 check 
        onCodeCheckText: function (inputValue1, projectCode) {
            // 값이 있는지 없는지 확인
            if (inputValue1 === '' || inputValue1 === null || inputValue1 === undefined) {
                return "값이 필수입니다."
            }
            // 동일 프로젝트 번호 있는지 확인
            let aData = this.getView().getModel("expenseCoModel").getData()
            let aTarget = aData.filter(oData => oData.prj_no === projectCode && oData.status !== 'tc')
            if (aTarget?.length > 1) {
                return "중복되는 프로젝트 번호가 존재합니다."
            }

            return ""
        },

        

    });
});