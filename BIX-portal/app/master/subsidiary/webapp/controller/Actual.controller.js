sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/Fragment",
    "sap/ui/core/format/NumberFormat",
    "sap/m/MessageToast",
    "sap/ui/core/library",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageBox",
    "sap/ui/core/EventBus",
    "sap/m/Input",
    "sap/m/Label",
    "sap/m/HBox",
    "sap/m/VBox",
    "sap/m/CheckBox",
    "sap/m/Text",
    "sap/ui/table/Column",
    "bix/common/library/control/Modules",
    "sap/ui/table/Table",
], (Controller, JSONModel, Fragment, NumberFormat, MessageToast, coreLib, Filter, FilterOperator, MessageBox, EventBus, Input, Label, HBox, VBox, CheckBox, Text, Column, Module, Table) => {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.m.Input} Input
     * @typedef {sap.ui.model.json.JSONModel} JSONModel
     */
    return Controller.extend("bix.master.subsidiary.controller.Actual", {
        /**
         * @type {Array} 
         */
        _aAddTargetData: [],
        _aPropertyList: [],
        _oEventBus: EventBus.getInstance(),

        /**
         * 초기 실행 메소드
         */
        onInit: function () {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteTarget");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        /**
         * 프로젝트 목록 페이지 라우팅 시 실행 코드
         */
        onMyRoutePatternMatched: async function (oEvent) {
            await this._setModel();
            this._setTable();
        },

        _setModel: function () {
            this.getView().setModel(new JSONModel(), "searchModel");
            this.getView().setModel(new JSONModel({ edit: false, able: true, deleteSet: false }), "UiModel"); // Ui 초기모델          
            this._dateSetting();
        },

        _dateSetting: async function (aDateData) {
            let oToday = new Date();
            let sMonth = aDateData ? aDateData.month : oToday.getMonth()
            let sYear = aDateData ? aDateData.year : oToday.getFullYear()

            let dMaxDate = new Date(sYear, sMonth) // 데이터 해당 연의 월 + 1
            let dMinDate = new Date(sYear - 1, 12 - 1) // 데이터 전년도의 12월

            this.byId("searchMonthYear").setMaxDate(dMaxDate)
            this.byId("searchMonthYear").setMinDate(dMinDate)

            this.getView().getModel("searchModel").setProperty("/yearMonth", new Date(sYear, sMonth - 1))
            this.getView().getModel("UiModel").setProperty("/thisMonth", dMaxDate.getMonth())
            this.getView().getModel("UiModel").setProperty("/nextMonth", dMaxDate.getMonth() + 1)

            let aExcelList = []
            let dStartDate = new Date(sYear - 1, 12 - 1)
            while (dStartDate <= dMaxDate) {
                let year = dStartDate.getFullYear();
                let month = dStartDate.getMonth() + 1;
                aExcelList.push({ date: year + "년 " + month + "월", year: year, month: month });

                dStartDate.setMonth(dStartDate.getMonth() + 1);
            }
            this.getView().setModel(new JSONModel(aExcelList), "excelList")

        },

        /**
        * 데이터 불러오기
        * @param {String} sUrl 
        * @returns 
        */
        _getData: async function (sUrl, filter) {
            let oModel = this.getOwnerComponent().getModel(); //manifest의 모델 바인딩
            let aContexts = await oModel.bindList(sUrl, null, null, filter).requestContexts(0, Infinity);
            let aData = await Promise.all(aContexts.map(oContext => oContext.requestObject())); // 요청한 데이터 배열 데이터로 변환
            aData.forEach(oData => {
                oData.state = "None";
            })
            return aData;
        },

        _setTable: async function () {
            const oTable = this.byId("actualTable");
            oTable.setBusy(true);

            const oDate = this.getView().getModel("searchModel").getProperty("/yearMonth");
            const sYear = String(oDate.getFullYear());
            const sMonth = String(oDate.getMonth() + 1);

            let dateFilter = new Filter({
                filters: [
                    new Filter("year", FilterOperator.EQ, sYear),
                    new Filter("month", FilterOperator.EQ, sMonth),
                ],
                and: true
            })
            let aDateData = await this._getData("/if_pl", dateFilter)
            this.getView().setModel(new JSONModel(aDateData), "actualModel");
            this.getView().getModel("searchModel").setProperty("/count", aDateData.length);

            this._dateSetting(aDateData[0]);
            oTable.removeAllColumns();

            this._drawActualTable(oTable, "actualModel");

            oTable.setBusy(false);
        },

        /**
        * 검색창 검색 이벤트
        * @param {Event} oEvent 
        * @param {String} sFlag search : 검색, refresh : 초기화 
        */
        onSearch: async function (oEvent, sFlag) {
            let oToday = new Date();
            let lastYear = oToday.getFullYear() - 1
            const oTable = this.byId("actualTable");
            const oDatePicker = this.byId("searchMonthYear");
            const oDate = oDatePicker.getDateValue();
            let aFilters = [];

            // 초기화 시
            if (sFlag === "refresh") {
                await this._setTable();

                this.byId("searchMonthYear").setValueState("None")
                MessageToast.show("검색조건이 초기화되었습니다.")

            } else if (sFlag === "search") {
                let sYear = oDate.getFullYear();
                let sMonth = String(oDate.getMonth() + 1).padStart(2, "0");
                if (sYear === lastYear) {
                    sMonth = "13"
                }

                aFilters.push(new Filter([
                    new Filter("year", FilterOperator.EQ, sYear),
                    new Filter("month", FilterOperator.EQ, sMonth),
                ], true))

                let aDateData = await this._getData("/if_pl", aFilters)
                this.getView().setModel(new JSONModel(aDateData), "actualModel");
                this.getView().getModel("searchModel").setProperty("/count", aDateData.length);
                MessageToast.show("검색이 완료되었습니다.")
            }
        },
        /**
         * 엑셀 Export
         */
        _excelExport: async function (sFlag) {
            let aTableData = [];
            if (sFlag === 'export') {
                let aSelectedTable = this._excelDownloadDialog.getControlsByFieldGroupId("downloadTable").filter(oControl => oControl.isA("sap.ui.table.Table"))[0].getSelectedIndices()
                let aList = this.getView().getModel("excelList").getData()

                for (const oSelected of aSelectedTable) {
                    let dateFilter
                    let oToday = new Date();
                    let oDate = aList[oSelected]
                    let lastYear = oToday.getFullYear() - 1

                    if (oDate.year === lastYear) {
                        dateFilter = new Filter({
                            filters: [
                                new Filter("year", FilterOperator.EQ, `${oDate.year}`)
                            ]
                        })
                    } else {
                        dateFilter = new Filter({
                            filters: [
                                new Filter("year", FilterOperator.EQ, `${oDate.year}`),
                                new Filter("month", FilterOperator.EQ, `${String(oDate.month).padStart(2, "0")}`),
                            ],
                            and: true
                        })
                    }

                    let aRequestData = await this._getData("/if_pl", dateFilter);
                    aTableData = aTableData.concat(aRequestData)
                }
            }
            let workbook = new ExcelJS.Workbook();
            let worksheet = workbook.addWorksheet("sheet");

            let aHeader = [];
            let aHeader2 = [];
            let colIndex = 1;

            const aSingleCols = [
                { label: "년도", property: "year", width: "4rem" },
                { label: "월", property: "month", width: "4rem" },
                { label: "프로젝트번호", property: "prj_no", width: "8rem" },
                { label: "프로젝트DESC", property: "prj_desc", width: "8rem" },
                { label: "고객사코드", property: "cstco_cd", width: "8rem" },
                { label: "고객사명", property: "cstco_nm", width: "8rem" },
                { label: "수주조직코드", property: "rodr_ccorg_cd", width: "8rem" },
                { label: "매출조직코드", property: "sale_ccorg_cd", width: "8rem" },
            ]

            aSingleCols.forEach((col) => {
                aHeader.push(col.label)
                aHeader2.push("")
                worksheet.mergeCells(1, colIndex, 2, colIndex) // 세로 병합
                worksheet.getCell(1, colIndex).value = col.label
                worksheet.getCell(1, colIndex).alignment = { vertical: "middle", horizontal: "center" };
                colIndex++
            })

            const aGroups = [
                { group: "매출", key: "sale_" },
                { group: "수행", key: "prj_prfm_" },
                { group: "마진", key: "margin_" }
            ]
            const aMonths = [
                "1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월",
            ];
            aGroups.forEach((group) => {
                const startCol = colIndex;
                aMonths.forEach((month) => {
                    aHeader.push(group.group);
                    aHeader2.push(month);

                    worksheet.getCell(2, colIndex).value = month;
                    worksheet.getCell(2, colIndex).alignment = { vertical: "middle", horizontal: "center" };
                    colIndex++
                })
                const endCol = colIndex - 1;
                worksheet.mergeCells(1, startCol, 1, endCol);
                worksheet.getCell(1, startCol).value = group.group;
                worksheet.getCell(1, startCol).alignment = { vertical: "middle", horizontal: "center" };
            })

            const aKeys = [
                ...aSingleCols.map(col => col.property),
                ...aGroups.flatMap(group => aMonths.map((_, idx) => group.key + "m" + (idx + 1) + "_amt"))
            ]
            worksheet.columns = aKeys.map(() => ({ width: 15 }));

            if (sFlag === "Export") {
                let startRow = 3;
                aTableData.forEach((row, idx) => {
                    const aRow = aKeys.map(k => row[k])
                    worksheet.insertRow(startRow + idx, aRow);
                })
            }

            workbook.xlsx.writeBuffer().then((buffer) => {
                let blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
                let link = document.createElement("a");
                link.href = URL.createObjectURL(blob);
                if (sFlag === "Export") {
                    link.download = `자회사 관리 리스트.xlsx`;
                } else {
                    link.download = `자회사 관리 양식.xlsx`;
                }
                link.click();
            });
            if (sFlag === "Export") {
                this._excelDownloadDialog.close();
            }
        },
        onExcelImport: function (oEvent) {
            let aFile = oEvent.getParameters()["files"];
            let oFile = aFile && aFile[0];

            if (oFile && window.FileReader) {
                let reader = new FileReader();

                reader.onload = function (oEvent) {
                    let data = new Uint8Array(oEvent.target.result);
                    let workbook = XLSX.read(data, { type: 'array' });

                    workbook.SheetNames.forEach(async function (sheetName) {
                        let header = ['year', 'month', 'prj_no', 'prj_desc', 'cstco_cd', 'cstco_nm', 'rodr_ccorg_cd', 'sale_ccorg_cd']
                        let prefixes = ['sale_', 'prj_prfm_', 'margin_'];
                        for (let p = 0; p < prefixes.length; p++) {
                            for (let i = 1; i <= 12; i++) {
                                header.push(`${prefixes[p]}m${i}_amt`);
                            }
                        }
                        let aExcelData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
                            header: header,
                            range: 1
                        });

                        // 비교 기준용 데이터 
                        let aBaseData = this.getView().getModel("actualModel").getData();

                        let aNewData = [];
                        let aChangeData = [];

                        // 데이터 비교를 통해 key값 비교 ccorg_cd, gl_account, commitment_item, seq 등을 통하여 신규 혹은 업데이트를 비교한다.
                        // aExcelData.forEach((oExcelData) => {
                        //     //엑셀 데이터에 적용된 포멧터 해제
                        //     for (let i = 1; i < 13; i++) {
                        //         Object(oExcelData)[`co_m${i}_amt`] = Object(oExcelData)[`co_m${i}_amt`].replace("₩", "")
                        //         Object(oExcelData)[`co_m${i}_amt`] = Object(oExcelData)[`co_m${i}_amt`].replace("\\", "")
                        //         Object(oExcelData)[`co_m${i}_amt`] = String(Object(oExcelData)[`co_m${i}_amt`]).replaceAll(",", "");
                        //     }

                        //     // 데이터베이스의 데이터에 엑셀의 데이터와 교차하는 데이터 여부 확인
                        //     let isSameData = aBaseData.find(data =>
                        //         data.ccorg_cd === oExcelData.ccorg_cd && data.gl_account === oExcelData.gl_account && data.commitment_item === oExcelData.commitment_item && String(data.seq) === oExcelData.seq
                        //     )
                        //     if (!isSameData) {
                        //         oExcelData.state = "Information"; //신규 데이터 
                        //         aNewData.push(oExcelData)
                        //     } else {
                        //         // update 여부 확인을 위해 co_m1_amt ~ co_m12_amt 값을 비교 동시에 
                        //         let bUpdateFlag = true;
                        //         for (let i = 1; i < 13; i++) {
                        //             if (bUpdateFlag === true) {
                        //                 bUpdateFlag = (Object(oExcelData)[`co_m${i}_amt`] === Object(isSameData)[`co_m${i}_amt`])
                        //             }
                        //         }

                        //         if (bUpdateFlag) {
                        //             oExcelData.state = "None" // 변경 없음                                
                        //         } else {
                        //             oExcelData.state = "Error" // 데이터 변경됨
                        //             aChangeData.push(oExcelData)
                        //         }
                        //     }
                        // })

                        // //삭제된 데이터도 확인
                        // let aDeleteData = [];
                        // aBaseData.forEach((oBaseData) => {
                        //     // 데이터베이스의 데이터에 엑셀의 데이터와 교차하는 데이터 여부 확인
                        //     let isSameData = aExcelData.find(data =>
                        //         data.ccorg_cd === oBaseData.ccorg_cd && data.gl_account === oBaseData.gl_account && data.commitment_item === oBaseData.commitment_item && data.seq === String(oBaseData.seq)
                        //     )

                        //     if (isSameData) {
                        //         oBaseData.state = "None"
                        //     } else {
                        //         oBaseData.state = "Warning"
                        //         aDeleteData.push(oBaseData)
                        //     }
                        // })

                        // // 데이터 업데이트
                        // let dSearchDate = this.getView().getModel("searchModel").getProperty("/yearMonth");
                        // let flag = true;
                        // aExcelData.forEach((oExcelData) => {
                        //     if (oExcelData.year === String(dSearchDate.getFullYear()) && oExcelData.month === String(dSearchDate.getMonth() + 1).padStart(2, "0")) {
                        //         oExcelData.ver = this.getView().getModel("searchModel").getProperty("/ver");
                        //     } else {
                        //         MessageToast.show("데이터 마감년월 형식이 \n 맞지 않습니다.");
                        //         flag = false;
                        //         return;
                        //     }
                        // }
                        // )

                        // if (!flag) return;

                        // aExcelData = aExcelData.concat(aDeleteData)
                        if (aExcelData.length > 0) {
                            if (!this._excelUploadDialog) {
                                let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();

                                await this.loadFragment({
                                    id: "uploadDialog",
                                    name: `${sComponentName}.view.fragment.Upload`,
                                    controller: this,
                                }).then(function (oDialog) {
                                    this._excelUploadDialog = oDialog;
                                }.bind(this));
                            }

                            this.getView().setModel(new JSONModel(aNewData), "excelUploadModel_new") //추가 관련
                            this.getView().getModel("UiModel").setProperty("/excelUploadNewCount", aNewData.length)
                            this.getView().setModel(new JSONModel(aChangeData), "excelUploadModel_update") //변경 관련                                    
                            this.getView().getModel("UiModel").setProperty("/excelUploadUpdateCount", aChangeData.length)
                            // this.getView().setModel(new JSONModel(aDeleteData), "excelUploadModel_delete") //삭제 관련                                    
                            // this.getView().getModel("UiModel").setProperty("/excelUploadDeleteCount", aDeleteData.length)
                            this.getView().getModel("UiModel").setProperty("/excelUpload", "new") //탭 변경 관련된 visible
                            this.getView().getModel("UiModel").setProperty("/excelUploadTotalCount", aBaseData.length) //기존 데이터 갯수
                            this.getView().getModel("UiModel").setProperty("/excelUploadChangeCount", aExcelData.length) //업로드될 데이터 갯수                          
                            this._excelUploadDialog.open()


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

        onOpenExcelExport: async function () {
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
            this._excelDownloadDialog.open();
        },

        onExcelDownloadDialogButton: async function (oEvent, sFlag) {
            if (sFlag === "Export") {
                this._excelExport("Export");
            } else if (sFlag === "Close") {
                this._excelDownloadDialog.close();
            } else if (sFlag === "sheetExport") {
                this._excelExport("sheetExport")
            }
        },
        onFooterButton: async function (oEvent, sFlag) {
            if (sFlag === "edit") {
                await this.onSearch();
                this.getView().getModel("UiModel").setProperty("/edit", true)
                let oTable = this.byId("actualTable")
                oTable.setSelectionMode("Multi") // 선택 모드 해제
            } else if (sFlag === "save") {

                let bConfirm = await Module.messageBoxConfirm('information', '저장하시겠습니까?', '데이터 저장');
                if (!bConfirm) return;

                // 삭제와 생성 데이터 추출
                let aData = this.getView().getModel("expenseCoModel").getData();
                let aDelete = [];
                let aCreate = [];

                aData.forEach((oData) => {
                    if (oData.state === "Information") {
                        delete oData.state
                        for (let i = 1; i < 13; i++) {
                            delete Object(oData)[`co_m${i}_amt_base`]
                        }
                        aCreate.push(oData)
                    } else if (oData.state === "Warning") {
                        delete oData.state
                        for (let i = 1; i < 13; i++) {
                            delete Object(oData)[`co_m${i}_amt_base`]
                        }
                        aDelete.push(oData)
                    }
                })

                let oModel = await this.getView().getModel("sga")


                // 삭제 실행
                // 바인딩 context delete
                if (aDelete.length > 0) {
                    aDelete.forEach(async (oData) => {
                        let oContext = oModel.bindContext(`/if_expense_co(ver='${oData.ver}',seq='${oData.seq}',year='${oData.year}',month='${oData.month}',ccorg_cd='${oData.ccorg_cd}',gl_account='${oData.gl_account}')`)
                        let oRequest = await oContext.getBoundContext();
                        await oRequest.requestObject()
                        oRequest.delete()
                    })
                }

                //바인딩 context new
                if (aCreate.length > 0) {
                    aCreate.forEach(async (oNewData) => {
                        oNewData.flag = "";
                        let oListBinding = await oModel.bindList("/if_expense_co", undefined, undefined, undefined, {
                            $$updateGroupId: "insertList"
                        })
                        oListBinding.create(oNewData)
                    })
                }
                //submitBatch
                Promise.all([
                    oModel.submitBatch("insertList")
                ]).then(() => {
                    MessageToast.show("저장되었습니다.");
                    this.onSearch();

                }).catch((oError) => {
                    MessageToast.show("오류가 발생했습니다.");
                    console.error(oError)
                })

            } else if (sFlag === "cancel") {
                let bConfirm = await Module.messageBoxConfirm('information', '취소하시겠습니까?', '수정 취소');
                if (!bConfirm) return;
                this.onSearch();
                this.getView().getModel("UiModel").setProperty("/edit", false) //수정 불가하게 변경
                this.getView().getModel("UiModel").setProperty("/deleteSet", false) //삭제 불가하게 변경
                let oTable = this.byId("actualTable")
                oTable.setSelectionMode("None") // 선택 모드 해제
            }
        },

        onMenuAction: async function (oEvent) {
            let sFlagKeyword = oEvent.getParameter("item").mProperties.text
            let oView = this.getView();
            if (sFlagKeyword.includes("수정")) {
                let sYear = oView.getModel("UiModel").getProperty("/thisYear")
                let sMonth = oView.getModel("UiModel").getProperty("/thisMonth")
                oView.getModel("searchModel").setProperty("/yearMonth", new Date(sYear, sMonth - 1))


                this._setTable(); //현재 월과 설정값으로 테이블 설정
                let oFileUploader = this.byId("fileUploader");
                let oFileFinder = oFileUploader.getFocusDomRef();
                oFileFinder.click();

            } else if (sFlagKeyword.includes("신규")) {
                let sYear = oView.getModel("UiModel").getProperty("/thisYear")
                let sMonth = oView.getModel("UiModel").getProperty("/nextMonth")
                oView.getModel("searchModel").setProperty("/yearMonth", new Date(sYear, sMonth - 1))

                this._setTable(); //현재 월과 설정값으로 테이블 설정
                let oFileUploader = this.byId("fileUploader");
                let oFileFinder = oFileUploader.getFocusDomRef();
                oFileFinder.click();
            }
        },

        onPress: function () {
            let oView = this.getView();
            let oButton = oView.byId("importButton");
            let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();

            if (!this._oMenuFragment) {
                this._oMenuFragment = Fragment.load({
                    id: "excelMenuFragment",
                    name: `${sComponentName}.view.fragment.ExcelMenu`,
                    controller: this
                }).then(function (oMenu) {
                    oMenu.openBy(oButton);
                    this._oMenuFragment = oMenu;
                    Fragment.byId("excelMenuFragment", "excelmenu").getItems()[0].setText(`${oView.getModel("UiModel").getProperty("/thisMonth")}월 수정`)
                    Fragment.byId("excelMenuFragment", "excelmenu").getItems()[1].setText(`${oView.getModel("UiModel").getProperty("/nextMonth")}월 신규`)
                    return this._oMenuFragment;
                }.bind(this));
            } else {
                this._oMenuFragment.openBy(oButton);
            }
        },
        onAdd: async function () {
            let oModel = await this.getView().getModel("actualModel")
            let oYearMonth = this.getView().getModel("searchModel").getProperty("/yearMonth")
            let oMonth = String(oYearMonth.getMonth() + 1).padStart(2, "0")

            let oData = {
                'state': "Information",
                'year': String(oYearMonth.getFullYear()),
                'month': oMonth
            }

            for (let i = 1; i < 13; i++) {
                Object(oData)[`co_m${i}_amt`] = 0;
            }

            oModel.getData().push(oData)

            oModel.refresh(true)

        },
        onDelete: async function (oEvent) {
            let oTable = this.byId("actualTable")

            let aSelectedList = oTable.getSelectedIndices();
            if (aSelectedList.length > 0) {
                let oModel = this.getView().getModel("actualModel")
                let i = 0;
                aSelectedList.forEach((iSelectIndex) => {
                    if (oModel.getData()[iSelectIndex - i].state === "Information") {
                        oModel.getData().splice(iSelectIndex - i, 1)
                        i++
                    } else {
                        oModel.getData()[iSelectIndex].state = "Warning"
                    }
                })
                oModel.refresh(true)
            }
            this.getView().getModel("UiModel").setProperty("/deleteSet", false)
        },

        _drawActualTable: function (oTable, sModelName) {
            const aSingleCols = [
                { label: "년도", property: "year", width: "4rem", alignItems: 'Center' },
                { label: "월", property: "month", width: "4rem", alignItems: 'Center' },
                { label: "프로젝트번호", property: "prj_no", width: "8rem", alignItems: 'Center' },
                { label: "프로젝트DESC", property: "prj_desc", width: "8rem", alignItems: 'Start' },
                { label: "고객사코드", property: "cstco_cd", width: "8rem", alignItems: 'Center' },
                { label: "고객사명", property: "cstco_nm", width: "8rem", alignItems: 'Start' },
                { label: "수주조직코드", property: "rodr_ccorg_cd", width: "8rem", alignItems: 'Center' },
                { label: "매출조직코드", property: "sale_ccorg_cd", width: "8rem", alignItems: 'Center' },
            ]

            aSingleCols.forEach((col) => {
                oTable.addColumn(new Column({
                    multiLabels: [
                        new Label({ text: col.label }),
                        new Label({ text: "" }),
                    ],
                    template: new VBox({
                        items: [
                            new Text({ text: `${sModelName}>${col.property}` }),
                        ],
                        alignItems: col.alignItems
                    }),
                    width: col.width,
                    hAlign: 'Center'
                }))
            })

            const aGroups = [
                { group: "매출", key: "sale_" },
                { group: "수행", key: "prj_prfm_" },
                { group: "마진", key: "margin_" }
            ]
            const aMonths = [
                "1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월",
            ];
            aGroups.forEach((group) => {
                aMonths.forEach((month, idx) => {
                    oTable.addColumn(new Column({
                        multiLabels: [
                            new Label({ text: group.group }),
                            new Label({ text: month }),
                        ],
                        headerSpan: "12",
                        hAlign: "Center",
                        template: new VBox({
                            items: [
                                new Text({ text: `${sModelName}>` + group.key + "m" + (idx + 1) + "_amt", visible: "{= !${UiModel>/edit}}" }),
                                new Input({ value: `${sModelName}>` + group.key + "m" + (idx + 1) + "_amt", visible: "{= ${ UiModel>/edit}}", width: "100%" }),
                            ],
                            alignItems: 'End'
                        }),
                        width: "4rem",
                    }))
                })
            })
        },
    });
});