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
], (Controller, JSONModel, OrgSingleSelect, MessageToast, Filter, FilterOperator, Modules, Label, Text, Column, VBox, Input, MessageBox, coreLib, Fragment) => {
    "use strict";

    return Controller.extend("bix.master.billingos.controller.BillingOs", {
        // Information: 추가, Warning: 삭제, Error: 변경, None : 일반
        _monthlyValue: [{ name: "매출", col: "sale_m" }, { name: "수행", col: "prj_prfm_m" }, { name: "마진", col: "margin_m" }],
        _requiredCol: ["year", "month", "prj_no", "rodr_ccorg_cd"],
        _changableCol: ["rodr_ccorg_cd", "sale_ccorg_cd", "cstco_cd"],
        onInit() {
            this._tableColSetting();
            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteBillingOs");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        onMyRoutePatternMatched: function () {
            this.byId("addTargetTable").setBusy(true);

            this._setModel(); //초기 모델 셋팅
        },
        //테이블 컬럼 세팅
        _tableColSetting: function () {
            let oTable = this.byId("addTargetTable");
            this._monthlyValue.forEach((oVal) => {
                for (let i = 1; i < 13; i++) {
                    let oColumn
                    //수행의 경우 입력 x 
                    if (oVal.name === "수행") {
                        oColumn = new Column({
                            multiLabels: [
                                new Label({ text: oVal.name, width: "100%", textAlign: "Center", wrapping: true, }),
                                new Label({
                                    text: `${i}월`, width: "100%", textAlign: "Center", wrapping: true,
                                    customData: new sap.ui.core.CustomData({
                                        key: "line",
                                        value: (i < 12).toString(),
                                        writeToDom: true
                                    })
                                }),
                            ],
                            template: new VBox({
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
                                        textAlign: "End"
                                    })
                                ]
                            }),
                            width: "9rem"
                        })
                    } else { //매출마진의 경우 추정월 기준으로  Text Input visible 로 분기
                        oColumn = new Column({
                            multiLabels: [
                                new Label({ text: oVal.name, width: "100%", textAlign: "Center", wrapping: true, }),
                                new Label({
                                    text: `${i}월`, width: "100%", textAlign: "Center", wrapping: true,
                                    required: {
                                        parts: [
                                            { path: "UiModel>/edit" },
                                            { path: "searchModel>/yearMonth" }
                                        ],
                                        //추정월 초과 인 경우에만 required true
                                        formatter: function (bEdit, sYearMonth) {
                                            if (!sYearMonth) {
                                                return false
                                            }
                                            let oMonth = String(sYearMonth.getMonth() + 1).padStart(2, "0")
                                            const iMonth = parseInt(oMonth, 10);
                                            return bEdit && i > iMonth;
                                        }
                                    },
                                    customData: new sap.ui.core.CustomData({
                                        key: "line",
                                        value: (i < 12).toString(),
                                        writeToDom: true
                                    })
                                }),
                            ],
                            template: new VBox({
                                items: [
                                    new Text({
                                        text: {
                                            parts: [{ path: `expenseCoModel>${oVal.col}${i}_amt` }],
                                            //3자리마다 , 추가 
                                            formatter: function (sValue) {
                                                if (!sValue) return 0;
                                                let nVal = Number(sValue.toString().replace(/,/g, ""));
                                                return new Intl.NumberFormat("ko-KR").format(nVal);
                                            }
                                        },
                                        tooltip: {
                                            parts: [{ path: `expenseCoModel>${oVal.col}${i}_amt` }],
                                            //3자리마다 , 추가 
                                            formatter: function (sValue) {
                                                if (!sValue) return 0;
                                                let nVal = Number(sValue.toString().replace(/,/g, ""));
                                                return new Intl.NumberFormat("ko-KR").format(nVal);
                                            }
                                        },
                                        wrapping: false,
                                        width: "100%",
                                        visible: {
                                            parts: [
                                                { path: "UiModel>/edit" },
                                                { path: "expenseCoModel>month" }
                                            ],
                                            //해당 추정월 이하인 경우에는 text visible true
                                            formatter: function (bEdit, sMonth) {
                                                const iMonth = parseInt(sMonth, 10);
                                                return !bEdit || i <= iMonth;
                                            }
                                        },
                                        textAlign: "End"
                                    }),
                                    new Input({
                                        liveChange: this.onChange.bind(this),
                                        value: `{expenseCoModel>${oVal.col}${i}_amt}`,
                                        visible: {
                                            parts: [
                                                { path: "UiModel>/edit" },
                                                { path: "expenseCoModel>month" }
                                            ],
                                            //추정월 초과 인 경우에만 input visible true
                                            formatter: function (bEdit, sMonth) {
                                                const iMonth = parseInt(sMonth, 10);
                                                return bEdit && i > iMonth;
                                            }
                                        },
                                        valueStateText: "필수 값입니다. ",
                                        textAlign: "End",
                                        width: "100%"
                                    })
                                ]
                            }),
                            width: "9rem"
                        })
                    }
                    if (i === 1) {
                        oColumn.setHeaderSpan(12);
                    }
                    // 컬럼추가
                    oTable.addColumn(oColumn)
                    // 변경가능컬럼 추가설정
                }
            })
        },
        /**
         * GL 계정 셋팅
         * 검색창 모델
         */
        _setModel: async function () {
            this.getView().setModel(new JSONModel(), "searchModel"); // 검색 초기모델
            this.getView().setModel(new JSONModel({ edit: false, able: true, deleteSet: false, deleteAble: true, deleteRowAble: false }), "UiModel"); // Ui 초기모델                      
            await this._dateSetting(); // 날짜 제한 셋팅

            let oModel = this.getOwnerComponent().getModel("cm");
            let oOrgContext = oModel.bindContext("/OrgTypeView");
            let oOrgData = await oOrgContext.requestObject();
            this.getView().setModel(new JSONModel(oOrgData.value), "orgModel");

            const aData = await Modules.getBindListData(oModel, "/Customer")

            this._tableSetting();
        },

        onSearch: async function () {
            //수정중일경우 검색할시
            let bEditFlag = this.getView().getModel("UiModel").getProperty("/edit")
            if (bEditFlag) {
                let bConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 검색하시겠습니까?', '검색');
                if (!bConfirm) return;
            }
            // 마감년월 없을시 
            if (!this.byId("searchMonthYear").isValidValue() || !this.byId("searchMonthYear").getDateValue()) {
                MessageToast.show("마감년월이 알맞지 않습니다");
                return;
            }
            await this._Search();
            MessageToast.show("검색이 완료되었습니다.");
        },

        // 검색기능
        _Search: async function () {
            await this._tableSetting();
            this.getView().getModel("UiModel").setProperty("/acceptYMTable", this.getView().getModel("searchModel").getProperty("/yearMonth"));
            this.getView().getModel("UiModel").setProperty("/edit", false) //수정 불가하게 변경
            this.getView().getModel("UiModel").setProperty("/deleteSet", false) //삭제 불가하게 변경
            let oTable = this.byId("addTargetTable")
            oTable.setSelectionMode("None") // 선택 모드 해제
            Modules.resetTableScroll(oTable)    //테이블 스크롤 초기화
            this.getView().getModel("UiModel").setProperty("/saveAble", true)
        },
        // 테이블 데이터 연결
        _tableSetting: async function () {
            this.byId("addTargetTable").setBusy(true);

            // 테이블 prj_no 분기모델 설정
            let oAcceptDate = this.getView().getModel("UiModel").getProperty("/acceptYMTable");
            let sYear = oAcceptDate.getFullYear();
            let sMonth = (oAcceptDate.getMonth() + 1)?.toString().padStart(2, "0");
            let oModel = this.getView().getModel("pl")
            oModel.setSizeLimit(20000);
            let oBinding = oModel.bindList("/wideview_view", undefined, undefined, undefined, {
                $filter: `year eq '${sYear}' and month eq '${sMonth}'`,
                $select: "prj_no"
            });

            //프로젝트 넘버 데이터 가져괴
            let oProData = await oBinding.requestContexts()
            let aProNo = oProData.map(oCtx => oCtx.getObject());
            let aDisableProNo = []; //제외할 프로젝트 넘버 배열
            let i = 0;
            while (i < aProNo.length) { //  src typ 기준으로 WA 포함된 프로젝트넘버들은 배열에 저장
                if (aProNo[i]["src_type"] !== "WA") {
                    aDisableProNo.push(...aProNo.splice(i, 1));
                } else {
                    i++;
                }
            }
            this.getView().setModel(new JSONModel(aProNo), "prjNoModel");
            this.getView().setModel(new JSONModel(aDisableProNo), "disablePrjNoModel");

            this.byId("addTargetTable").setFirstVisibleRow(0); //첫 행으로 움직임
            let aTableData = await this._tableDataRequest();
            aTableData.forEach(oTableData => {
                oTableData.state = "None"
                this._changableCol.forEach((sCCol) => {
                    if (sCCol.includes("_amt")) {
                        Object(oTableData)[`${sCCol}_base`] = Modules.valueFormat('delExpense', Object(oTableData)[`${sCCol}`])
                        Object(oTableData)[`${sCCol}`] = Modules.valueFormat('delExpense', Object(oTableData)[`${sCCol}`])
                    } else {
                        Object(oTableData)[`${sCCol}_base`] = Object(oTableData)[`${sCCol}`]
                    }
                })
            })


            this.getView().getModel("searchModel").setProperty("/count", aTableData.length);
            this.getView().setModel(new JSONModel(aTableData), "expenseCoModel");
            this.byId("addTargetTable").setBusy(false);
        },
        // 테이블용 데이터 요청
        _tableDataRequest: async function () {
            // Filter 종합
            let totalFilter = [];

            // search Model data 가져오기
            let oSearchData = this.getView().getModel("searchModel").getData();

            //마감년월 Filter
            let dateFilter;
            if (oSearchData.yearMonth) {
                dateFilter = new Filter({
                    filters: [
                        new Filter("year", FilterOperator.EQ, `${oSearchData.yearMonth.getFullYear()}`),
                        new Filter("month", FilterOperator.EQ, `${String(oSearchData.yearMonth.getMonth() + 1).padStart(2, "0")}`),
                    ],
                    and: true
                })
                totalFilter.push(dateFilter)
            }

            let andFilter = new Filter({
                filters: totalFilter,
                and: true
            })
            let aSorters = [new sap.ui.model.Sorter('prj_no', false)]
            let aTableData = await this._getData("pl", "/os_upload_view", andFilter, aSorters)
            let oUiModel = this.getView().getModel("UiModel");

            if (oSearchData.yearMonth.getMonth() + 1 === oUiModel.getData().thisMonth || oSearchData.yearMonth.getMonth() + 1 === oUiModel.getData().nextMonth) {
                oUiModel.setProperty("/able", true)
            } else {
                oUiModel.setProperty("/able", false)
            }
            return aTableData
        },

        /**
         * tag : c의 날짜 갖고오기
         */
        _dateSetting: async function () {
            let aDateData = await this._getData("cm", "/Version") // cm Model path Version
            let oFindData = aDateData.find((oDate) => oDate.tag === 'C')

            let dMaxDate = new Date(oFindData.year, oFindData.month) // 데이터 해당 연의 월 + 1
            let dMinDate = new Date(oFindData.year - 1, 0) // 데이터 전년도의 1월

            this.byId("searchMonthYear").setMaxDate(dMaxDate)
            this.byId("searchMonthYear").setMinDate(dMinDate)
            this.getView().getModel("searchModel").setProperty("/ver", oFindData.ver)
            this.getView().getModel("searchModel").setProperty("/yearMonth", new Date(oFindData.year, oFindData.month - 1))
            this.getView().getModel("UiModel").setProperty("/acceptYMTable", new Date(oFindData.year, oFindData.month - 1))
            this.getView().getModel("UiModel").setProperty("/thisMonth", new Date(dMaxDate.getFullYear(), dMaxDate.getMonth() - 1).getMonth() + 1)
            this.getView().getModel("UiModel").setProperty("/nextMonth", new Date(dMaxDate.getFullYear(), dMaxDate.getMonth()).getMonth() + 1)
            this.getView().getModel("UiModel").setProperty("/thisYear", dMaxDate.getFullYear())

            this.getOwnerComponent().getModel("cm").setSizeLimit(50000);
            let aCustomerData = await this._getData("cm", "/Customer_view", null, null, 50000);
            this.getView().setModel(new JSONModel(aCustomerData), "CustModel");
            // let aExcelList = []
            // let dStartDate = new Date(oFindData.year - 1, 12 - 1)
            // while(dStartDate <= dMaxDate){
            //     let year = dStartDate.getFullYear();
            //     let month  = dStartDate.getMonth() +1;
            //     // aExcelList.push({date:year+"년 "+month + "월" , year:year, month:month});

            //     dStartDate.setMonth(dStartDate.getMonth()+1);
            // }

            this._requiredCol = ["year", "month", "prj_no", "rodr_ccorg_cd"];
            this._changableCol = ["rodr_ccorg_cd", "sale_ccorg_cd", "cstco_cd"];

            for (let i = Number(oFindData.month) + 1; i <= 12; i++) {
                this._requiredCol.push(`sale_m${i}_amt`);
                this._requiredCol.push(`margin_m${i}_amt`);
                this._changableCol.push(`sale_m${i}_amt`);
                this._changableCol.push(`margin_m${i}_amt`);
            }
        },


        /**
         * 데이터 불러오기
         * @param {String} sUrl 
         * @returns 
         */
        _getData: async function (sModel, sUrl, filter, oSorters, iSize) {
            let oModel = this.getOwnerComponent().getModel(sModel); //manifest의 모델 바인딩
            let aContexts = await oModel.bindList(sUrl, null, oSorters, filter).requestContexts(0, iSize ? iSize : 1000);
            let aData = await Promise.all(aContexts.map(oContext => oContext.requestObject())); // 요청한 데이터 배열 데이터로 변환
            return aData;
        },

        //엑셀 다운로드 목록 플라그먼트 오픈
        onOpenExcelExport: async function () {
            let aDateData = await this._getData("cm", "/Version") // cm Model path Version
            let oFindData = aDateData.find((oDate) => oDate.tag === 'C')
            let aExcelList = await this._getData("pl", `/get_os_upload(year='${oFindData.year}',month='${oFindData.month}')`)
            this.getView().setModel(new JSONModel(aExcelList), "excelList")
            if (!this._excelDownloadDialog) {
                let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();

                await this.loadFragment({
                    id: "excelDownloadDialog",
                    name: `${sComponentName}.view.fragment.ExcelExportSelect`,
                    controller: this,
                }).then(function (oDialog) {
                    this._excelDownloadDialog = oDialog;
                    // let aDownloadTable = this._excelDownloadDialog.getControlsByFieldGroupId("downloadTable").filter(oControl => oControl.isA("sap.ui.table.Table"))
                    // aDownloadTable.forEach((oTabInTable) => {
                    //     oTabInTable.clearSelection();
                    // })
                }.bind(this));
            }
            this.byId("addTargetTable").setFirstVisibleRow(0); //첫 행으로 움직임
            //선택 초기화
            let aDownloadTable = this._excelDownloadDialog.getControlsByFieldGroupId("downloadTable").filter(oControl => oControl.isA("sap.ui.table.Table"))
            aDownloadTable.forEach((oTabInTable) => { oTabInTable.clearSelection(); })
            //버튼 초기화
            this.getView().getModel("UiModel").setProperty("/excelExport", false)

            this._excelDownloadDialog.open();
        },
        //fragment 내의 버튼 
        onExcelDownloadDialogButton: async function (oEvent, sFlag) {
            if (sFlag === "Export") {
                this._excelExport();
            } else if (sFlag === "Close") {
                this._excelDownloadDialog.close();
            }
        },
        /**
         * 엑셀 Export
         */
        _excelExport: async function () {
            let aSelectedTable = this._excelDownloadDialog.getControlsByFieldGroupId("downloadTable").filter(oControl => oControl.isA("sap.ui.table.Table"))[0].getSelectedIndices()
            let aList = this.getView().getModel("excelList").getData()

            let aTableData = [];
            let aYear = [];
            let aMonth = [];
            for (const oSelected of aSelectedTable) {
                let oData = aList[oSelected]
                aTableData = aTableData.concat(oData.value)

                //파일 이름 제조 로직
                if (!aYear[0]) {
                    aYear.push(oData.name.split('년')[0])
                } else {
                    if (aYear[0] !== oData.name.split('년')[0]) {
                        if (!aYear[1]) {
                            aYear.push(oData.name.split('년')[0])
                        }
                    }
                }
                aMonth.push(oData.name.split('년')[1].split('월')[0].replace(" ", ""))
            }

            let sFileName;
            // 파일명 이름 제조
            for (let i = 0; i < aMonth.length; i++) {
                if (i === 0) {
                    sFileName = aYear[i] + '년 ' + aMonth[i] + '월'
                } else {
                    let sAddName
                    if (aYear[i - 1] === aYear[i]) {
                        sAddName = ", " + aMonth[i] + '월'
                    } else {
                        sAddName = ", " + aYear[i] + '년 ' + aMonth[i] + '월'
                    }
                    sFileName += sAddName
                }
            }
            let workbook = new ExcelJS.Workbook();
            let worksheet = workbook.addWorksheet("sheet");

            let aBindingModel = aTableData
            // 헤더 추가
            let aColumns = ['회계연도', '마감월', '프로젝트번호', '수주조직코드', '매출조직코드', '고객사코드'];
            let aBindingKeys = ["year", "month", "prj_no", "rodr_ccorg_cd", "sale_ccorg_cd", "cstco_cd"]
            let aWidth = [8.6, 8.6, 18, 18, 18, 18] //너비 설정
            // 월 추가
            this._monthlyValue.forEach((oVal) => {
                for (let i = 1; i < 13; i++) {
                    aBindingKeys.push(`${oVal.col}${i}_amt`);
                    aColumns.push(`${oVal.name} ${i}월`);
                    aWidth.push(18)
                }
            })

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

            //프로젝트 넘버를 기준으로 sort
            aBindingModel.sort((a, b) => {
                const valA = a.prj_no || "";
                const valB = b.prj_no || "";
                return valA.localeCompare(valB);
            })
            aBindingModel.forEach(function (oContext) {
                let oExcelRow = [];
                //내용 추가
                aBindingKeys.forEach((sBindingKeys) => {
                    if (sBindingKeys.includes("amt")) {
                        oExcelRow.push(Number(oContext[sBindingKeys]))
                    } else {
                        if (sBindingKeys === "month") {
                            oExcelRow.push(oContext[sBindingKeys].padStart(2, '0'))
                        } else if (sBindingKeys === "new_yn") {
                            oExcelRow.push(oContext[sBindingKeys] ? "신규" : "기존")
                        } else {
                            oExcelRow.push(oContext[sBindingKeys])
                        }

                    }

                })
                worksheet.addRow(oExcelRow);
            }.bind(this));
            //정렬 맞추기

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
            // A~F 가운데 정렬 1~6
            // G~R 뒤에 붙이기 6~마지막
            for (let i = 1; i < aHeader.length + 1; i++) {
                if (i < 8) {
                    worksheet.getColumn(numberToColumn(i)).eachCell(cell => {
                        cell.alignment = { horizontal: 'center', vertical: 'middle' }
                    })
                } else {
                    worksheet.getColumn(numberToColumn(i)).eachCell(cell => {
                        cell.alignment = { horizontal: 'right', vertical: 'middle' }
                    })
                    worksheet.getColumn(numberToColumn(i)).numFmt = `#,##0.#0;-#,##0.#0`;
                }

            }
            //엑셀 양식 고객사 코드  10자리 숫자 0으로 세팅 
            worksheet.getColumn(numberToColumn(6)).numFmt = `0000000000`;
            // 헤더 가운데 정렬
            worksheet.getRow('1').eachCell(cell => {
                cell.alignment = { horizontal: 'center', vertical: 'middle' }
            })
            workbook.xlsx.writeBuffer().then((buffer) => {
                let blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
                let link = document.createElement("a");
                link.href = URL.createObjectURL(blob);
                link.download = `BillingOs_${sFileName}.xlsx`;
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
                    let aColumns = ['회계연도', '마감월', '프로젝트번호', '수주조직코드', '매출조직코드', '고객사코드'];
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
                    let aBindingKeys = ["year", "month", "prj_no", "rodr_ccorg_cd", "sale_ccorg_cd", "cstco_cd"]
                    this._monthlyValue.forEach((oVal) => {
                        for (let i = 1; i < 13; i++) {
                            aBindingKeys.push(`${oVal.col}${i}_amt`);
                        }
                    })
                    let aDiableProData = this.getView().getModel("disablePrjNoModel").getData();
                    let aCustCdData = this.getView().getModel("CustModel").getData();
                    workbook.SheetNames.forEach(async function (sheetName) {

                        let aExcelData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
                            header: aBindingKeys,
                            range: 1
                        });

                        // 중복데이터 체크
                        let aDuplicatecheckArr = new Set();
                        let bDisablePrjFlag = false;
                        let bCustFlag = false;

                        aExcelData.forEach((oExcelData) => {
                            aDuplicatecheckArr.add(oExcelData["prj_no"].trim());
                            if (!bDisablePrjFlag && aDiableProData.some(oProData => oProData["prj_no"] === oExcelData["prj_no"])) {
                                bDisablePrjFlag = true;
                            }
                            if (!bCustFlag && oExcelData["cstco_cd"] && !aCustCdData.some(oCustData => (oCustData["code"] === oExcelData["cstco_cd"].padStart(10, "0")))) {
                                bCustFlag = true;
                            }
                        });

                        if (aDuplicatecheckArr.size !== aExcelData.length) {
                            MessageBox.error("중복되는 데이터가 존재합니다.\n회계연도,마감월,프로젝트번호를 확인해 주세요.", {
                                title: "엑셀 형식 오류"
                            });
                            return;
                        }
                        if (bDisablePrjFlag) {
                            MessageBox.error("등록 불가능한 프로젝트 번호가 있습니다.", {
                                title: "엑셀 형식 오류"
                            });
                            return;
                        }
                        if (bCustFlag) {
                            MessageBox.error("존재하지 않는 고객사 코드가 있습니다", {
                                title: "엑셀 형식 오류"
                            });
                            return;
                        }
                        // 비교 기준용 데이터 
                        let aBaseData = await this._tableDataRequest();
                        let aNewData = [];
                        let aChangeData = [];

                        // 데이터 유효성 검증
                        let flag = true;

                        //데이터 가공
                        for (let oExcelData of aExcelData) {
                            for (const sCCol of this._changableCol) {
                                if (sCCol.includes("_amt")) {
                                    let rawValue = Object(oExcelData)[`${sCCol}`]
                                    let value = rawValue !== undefined && rawValue !== null ? String(rawValue).trim() : "";
                                    if (value === "") {
                                        MessageBox.error("데이터의 형식이 맞지 않습니다.", {
                                            title: "엑셀 형식 오류"
                                        });
                                        flag = false
                                        return;
                                    }
                                    // 데이터가 0값일 경우에 처리('-' '' null, undefiend 상태 존재 가능 그 상황에서 음수 상황도 체크해야함)
                                    let bZeroFlag = false;
                                    if (Object(oExcelData)[`${sCCol}`] === undefined || Object(oExcelData)[`${sCCol}`] === null || Object(oExcelData)[`${sCCol}`] === '') {
                                        bZeroFlag = true;
                                    } else if (Object(oExcelData)[`${sCCol}`].includes('-')) { // - 상태로 들어오나 음수는 제외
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
                                } else if (Object(oExcelData)[`${sCCol}`] === undefined && sCCol !== "sale_ccorg_cd" && sCCol !== "cstco_cd") {
                                    MessageBox.error("데이터의 형식이 맞지 않습니다.", {
                                        title: "엑셀 형식 오류"
                                    });
                                    flag = false
                                    return;
                                }
                                if (sCCol === "cstco_cd") { //고객사 코드의 경우
                                    if (Number(Object(oExcelData)[sCCol]) === 0) {
                                        Object(oExcelData)[sCCol] = ""
                                    } else if (Object(oExcelData)[sCCol] && 0 < Object(oExcelData)[sCCol].length) {
                                        Object(oExcelData)[sCCol] = Object(oExcelData)[sCCol].padStart(10, "0")
                                    }
                                }
                                ["sale_ccorg_cd", "cstco_cd"].forEach((key) => {
                                    if (Object(oExcelData)[key] === undefined) {
                                        Object(oExcelData)[key] = null;
                                    }
                                })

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
                                            //console.log(sCCol, oExcelData, isSameData);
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
                            let isSameData = aExcelData.find(data =>
                                data.prj_no === oBaseData.prj_no
                            )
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
                        // aExcelData = aExcelData.concat(aDeleteData)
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

                            this.getView().setModel(new JSONModel(aNewData), "excelUploadModel_new") //추가 관련
                            this.getView().getModel("UiModel").setProperty("/excelUploadNewCount", aNewData.length)
                            this.getView().setModel(new JSONModel(aChangeData), "excelUploadModel_update") //변경 관련                                    
                            this.getView().getModel("UiModel").setProperty("/excelUploadUpdateCount", aChangeData.length)
                            this.getView().setModel(new JSONModel(aDeleteData), "excelUploadModel_delete") //삭제 관련                                    
                            this.getView().getModel("UiModel").setProperty("/excelUploadDeleteCount", aDeleteData.length)
                            this.getView().getModel("UiModel").setProperty("/excelUpload", "new") //탭 변경 관련된 visible
                            this.getView().getModel("UiModel").setProperty("/excelUploadTotalCount", aBaseData.length) //기존 데이터 갯수
                            this.getView().getModel("UiModel").setProperty("/excelUploadChangeCount", aExcelData.length) //업로드될 데이터 갯수                          
                            this._excelUploadDialog.open()

                            let aTabInTable = this._excelUploadDialog.getControlsByFieldGroupId("tabinTable").filter(oControl => oControl.isA("sap.ui.table.Table"))
                            aTabInTable.forEach((oTabInTable) => {
                                oTabInTable.clearSelection();
                                if (oTabInTable.getColumns().length < 10) {
                                    this._excelTableColSetting(oTabInTable, oTabInTable.getBindingInfo("rows").model);
                                }
                                Modules.resetTableScroll(oTabInTable);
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
        onFilterSelect: function (oEvent) {
            this.getView().getModel("UiModel").setProperty("/excelUpload", oEvent.getSource().getSelectedKey());
            this.onUploadButtonChange("$event", this._excelUploadDialog.getControlsByFieldGroupId("tabinTable").filter(oControl => oControl.isA("sap.ui.table.Table") && oControl.getParent().getVisible())[0]);

            let aTabInTable = this._excelUploadDialog.getControlsByFieldGroupId("tabinTable").filter(oControl => oControl.isA("sap.ui.table.Table"))
            aTabInTable.forEach((oTabInTable) => {
                setTimeout(() => {
                    Modules.resetTableScroll(oTabInTable);
                }, 0);
            })
        },
        onUploadButtonChange: function (oEvent, bTable) {
            let aSelected
            if (bTable) {
                aSelected = bTable.getSelectedIndices().length;
            } else {
                aSelected = oEvent.getSource().getSelectedIndices().length
            }
            if (aSelected > 0) {
                this.getView().getModel("UiModel").setProperty("/deleteAble", false)
            } else {
                this.getView().getModel("UiModel").setProperty("/deleteAble", true)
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
                let bConfirm = await Modules.messageBoxConfirm('information', sAddText + "\n실적 반영하시겠습니까?", "실적 반영");
                if (!bConfirm) return;
                this._excelUploadDialog.setBusy(true);

                let sYear
                let sMonth
                aUpdateData.forEach((oData) => {
                    sYear = oData.year
                    sMonth = oData.month
                    delete oData.state
                    delete oData.new_yn
                })
                aNewData.forEach((oData) => {
                    sYear = oData.year
                    sMonth = oData.month
                    delete oData.state
                    delete oData.new_yn
                })
                aDeleteData.forEach((oData) => {
                    sYear = oData.year
                    sMonth = oData.month
                    delete oData.state
                    delete oData.new_yn
                })
                let oModel = await this.getView().getModel("pl")
                // 바인딩 context update
                if (aUpdateData.length > 0) {
                    aUpdateData.forEach(async (oData) => {
                        let oContext = await oModel.bindContext(`/if_os(year='${oData.year}',month='${oData.month}',prj_no='${oData.prj_no.trim().replaceAll(" ", "%20")}')`, undefined, {
                            $$updateGroupId: "addList"
                        })

                        let oRequest = await oContext.getBoundContext();

                        this._changableCol.forEach((oCol) => {
                            if (oCol.includes("_amt")) {
                                oRequest.setProperty(oCol, parseFloat(Object(oData)[oCol].trim()));
                            } else {
                                oRequest.setProperty(oCol, Object(oData)[oCol].trim());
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
                                await this._Search();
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
                        await this._Search();
                    }

                    async function deleteRequest(aDeleteData) {
                        let deletePromises = aDeleteData.map(async (oData) => {
                            let oContext = oModel.bindContext(`/if_os(year='${oData.year}',month='${oData.month}',prj_no='${oData.prj_no.trim().replaceAll(" ", "%20")}')`)
                            let oRequest = await oContext.getBoundContext();
                            await oRequest.requestObject()
                            await oRequest.delete()
                        });
                        await Promise.all(deletePromises)
                    }
                }

                //바인딩 context new
                if (aNewData.length > 0) {
                    aNewData.forEach(async (oNewData) => {
                        oNewData.flag = "";
                        if (oNewData.sale_ccorg_cd === "") {
                            oNewData.sale_ccorg_cd = null;
                        }
                        let oListBinding = await oModel.bindList("/if_os", undefined, undefined, undefined, {
                            $$updateGroupId: "addList"
                        })
                        this.filterByMonth(oNewData)
                        oListBinding.create(oNewData)
                    })
                }
                //submitBatch
                Promise.all([
                    oModel.submitBatch("addList")
                ]).then(async () => {

                    this._excelUploadDialog.setBusy(false);
                    let oIfModel = this.getOwnerComponent().getModel("if");
                    let oIfBinding = oIfModel.bindContext(`/execute_pl_os_batch(year='${sYear}',month='${sMonth}')`);
                    let oIfResult = await oIfBinding.requestObject()

                    if (oIfResult["code"] === "ok") {
                        MessageToast.show("업로드되었습니다.");
                    } else {
                        MessageToast.show("이관 처리에 실패했습니다.\n관리자에게 문의해주세요");
                    }

                    this._excelUploadDialog.close();
                    this._tableSetting();
                }).catch((oError) => {
                    this._excelUploadDialog.setBusy(false);
                    MessageToast.show("오류가 발생했습니다.");
                    console.error(oError)
                })
            } else if (sFlag === "Close") {
                this._excelUploadDialog.close();
            } else if (sFlag === "Delete") {
                //신규
                let aSelectedTable1 = this._excelUploadDialog.getControlsByFieldGroupId("tabinTable").filter(oControl => oControl.isA("sap.ui.table.Table"))[0].getSelectedIndices()
                let oNewModel = this.getView().getModel("excelUploadModel_new")
                let i = 0;
                aSelectedTable1.forEach((target) => {
                    oNewModel.getData().splice(target - i, 1)
                    i++
                })
                this.getView().getModel("UiModel").setProperty("/excelUploadNewCount", oNewModel.getData().length)
                oNewModel.refresh(true)

                //업데이트

                let iUpdateCount = this.getView().getModel("UiModel").getProperty("/excelUploadChangeCount") //업로드될 데이터 갯수                          
                iUpdateCount = iUpdateCount - aSelectedTable1.length;
                this.getView().getModel("UiModel").setProperty("/excelUploadChangeCount", iUpdateCount) //업로드될 데이터 갯수                                          

                let aSelectedTable2 = this._excelUploadDialog.getControlsByFieldGroupId("tabinTable").filter(oControl => oControl.isA("sap.ui.table.Table"))[1].getSelectedIndices()
                let oUpdateModel = this.getView().getModel("excelUploadModel_update")
                aSelectedTable2.forEach((target) => {
                    oUpdateModel.getData().splice(target, 1)
                })
                this.getView().getModel("UiModel").setProperty("/excelUploadUpdateCount", oUpdateModel.getData().length)
                oUpdateModel.refresh(true)

                let aSelectedTable3 = this._excelUploadDialog.getControlsByFieldGroupId("tabinTable").filter(oControl => oControl.isA("sap.ui.table.Table"))[2].getSelectedIndices()
                let oDeleteModel = this.getView().getModel("excelUploadModel_delete")
                aSelectedTable3.forEach((target) => {
                    oDeleteModel.getData().splice(target, 1)
                })
                this.getView().getModel("UiModel").setProperty("/excelUploadDeleteCount", oDeleteModel.getData().length)
                oDeleteModel.refresh(true)

                this.getView().getModel("UiModel").refresh(true)
            }
        },
        _getYMFormat: function (oDate) {
            let sYear = oDate.getFullYear();
            let sMonth = (oDate.getMonth() + 1).toString().padStart(2, "0")
            return { year: sYear, month: sMonth }
        },
        onPress: async function () {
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
                    oMenu.getAggregation("items")[0].setText(`${oView.getModel("UiModel").getProperty("/thisMonth")}월 수정`)
                    oMenu.getAggregation("items")[1].setText(`${oView.getModel("UiModel").getProperty("/nextMonth")}월 신규`)
                    return this._oMenuFragment;
                }.bind(this));
            } else {
                this._oMenuFragment.openBy(oButton);
            }
        },

        onMenuAction: async function (oEvent) {
            let sFlagKeyword = oEvent.getParameter("item").mProperties.text
            let oView = this.getView();
            if (sFlagKeyword.includes("수정")) {
                let sYear = oView.getModel("UiModel").getProperty("/thisYear")
                let sMonth = oView.getModel("UiModel").getProperty("/thisMonth")
                oView.getModel("searchModel").setProperty("/yearMonth", new Date(sYear, sMonth - 1))
                oView.getModel("UiModel").setProperty("/acceptYMTable", new Date(sYear, sMonth - 1))

                // this._tableSetting(); //현재 월과 설정값으로 테이블 설정
                let oFileUploader = this.byId("fileUploader");
                let oFileFinder = oFileUploader.getFocusDomRef();
                oFileFinder.click();

            } else if (sFlagKeyword.includes("신규")) {
                let sYear = oView.getModel("UiModel").getProperty("/thisYear")
                let sMonth = oView.getModel("UiModel").getProperty("/nextMonth")
                oView.getModel("searchModel").setProperty("/yearMonth", new Date(sYear, sMonth - 1));
                oView.getModel("UiModel").setProperty("/acceptYMTable", new Date(sYear, sMonth - 1))

                this._tableSetting(); //현재 월과 설정값으로 테이블 설정
                let oFileUploader = this.byId("fileUploader");
                let oFileFinder = oFileUploader.getFocusDomRef();
                oFileFinder.click();
            }
        },
        onFooterButton: async function (oEvent, sFlag) {
            if (sFlag === "edit") {
                this.getView().getModel("searchModel").setProperty("/yearMonth", this.getView().getModel("UiModel").getProperty("/acceptYMTable"))
                this._tableSetting();
                this.getView().getModel("UiModel").setProperty("/edit", true)
                let oTable = this.byId("addTargetTable")
                oTable.setSelectionMode("Multi") // 선택 모드 해제
            } else if (sFlag === "save") {
                let aData = this.getView().getModel("expenseCoModel").getData();
                let oUiModel = this.getView().getModel("UiModel");

                let sAddText = this._ymTextMaking(aData.filter((oData) => oData.state === "Information").length,
                    aData.filter((oData) => oData.state === "Error").length,
                    aData.filter((oData) => oData.state === "Warning").length);
                let bConfirm = await Modules.messageBoxConfirm('information', sAddText + "\n실적 반영하시겠습니까?", "실적 반영");
                if (!bConfirm) return;

                // 삭제 추가 변경점 있는지 확인
                let oFindData = aData.find((oData) => oData.state !== "None")
                if (!oFindData) {
                    MessageToast.show("변경된 데이터가 없습니다.")
                    return;
                }
                //new_yn 제거하고 값 전송
                aData.forEach(obj => delete obj.new_yn);
                // 삭제와 생성 데이터 추출
                let aDelete = [];
                let aCreate = [];
                let aUpdate = [];

                aData.forEach((oData) => {
                    if (oData.state === "Information") {
                        delete oData.state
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
                                await this._Search();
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
                        await this._Search();
                    }

                    async function deleteRequest(aDeleteData) {
                        let deletePromises = aDeleteData.map(async (oData) => {
                            let oContext = oModel.bindContext(`/if_os(year='${oData.year}',month='${oData.month}',prj_no='${oData.prj_no.trim().replaceAll(" ", "%20")}')`)
                            let oRequest = await oContext.getBoundContext();
                            await oRequest.requestObject()
                            await oRequest.delete()
                        });
                        await Promise.all(deletePromises)
                    }
                }
                //바인딩 context new
                if (aCreate.length > 0) {
                    aCreate.forEach(async (oNewData) => {
                        oNewData.flag = "";
                        oNewData.prj_no = oNewData.prj_no.trim();
                        let oListBinding = await oModel.bindList("/if_os", undefined, undefined, undefined, {
                            $$updateGroupId: "insertList"
                        })
                        oListBinding.create(oNewData)
                    })
                }

                //바인딩 context update
                if (aUpdate.length > 0) {
                    aUpdate.forEach(async (oData) => {
                        let oContext = await oModel.bindContext(`/if_os(year='${oData.year}',month='${oData.month}',prj_no='${oData.prj_no.trim().replaceAll(" ", "%20")}')`, undefined, {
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

                    let oIfModel = this.getOwnerComponent().getModel("if");
                    let oIfBinding = oIfModel.bindContext(`/execute_pl_os_batch(year='${sYear}',month='${sMonth}')`);
                    let oIfResult = await oIfBinding.requestObject()

                    if (oIfResult["code"] === "ok") {
                        MessageToast.show("저장이 완료되었습니다.");
                    } else {
                        MessageToast.show("이관 처리에 실패했습니다.\n관리자에게 문의해주세요");
                    }
                    this.getView().getModel("searchModel").setProperty("/yearMonth", new Date(sYear, sMonth - 1))
                    this._Search();
                }).catch((oError) => {
                    MessageToast.show("저장에 실패하였습니다.");
                    console.error(oError)
                })

            } else if (sFlag === "cancel") {
                //변경점 있는지 확인
                let aData = this.getView().getModel("expenseCoModel").getData()
                let oFindData = aData.find((oData) => oData.state !== "None")
                if (oFindData) {
                    let bConfirm = await Modules.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 취소하시겠습니까?', '취소 확인');
                    if (!bConfirm) return;
                }

                this._Search();

            }
        },
        //입력창 선택 및 포커스 아웃할때 이벤트 설정
        onAfterRendering: function () {
            this.getView().$().on("click", "input", function (oEvent) {
                if ($(oEvent.target).attr("id").includes("prjNo")) { return; }
                if ($(oEvent.target).attr("id").includes("rodrCode")) { return; }
                if ($(oEvent.target).attr("id").includes("saleCode")) { return; }
                if ($(oEvent.target).attr("id").includes("searchMonthYear")) { return; }
                if ($(oEvent.target).attr("id").includes("cstco_cd")) { return; }

                let value = oEvent.target.value;
                if (Number(value) === 0) {
                    oEvent.target.value = "";
                }
            })
            this.getView().$().on("focusout", "input", function (oEvent) {
                if ($(oEvent.target).attr("id").includes("prjNo")) { return; }
                if ($(oEvent.target).attr("id").includes("rodrCode")) { return; }
                if ($(oEvent.target).attr("id").includes("saleCode")) { return; }
                if ($(oEvent.target).attr("id").includes("searchMonthYear")) { return; }
                if ($(oEvent.target).attr("id").includes("cstco_cd")) { return; }
                let value = oEvent.target.value;

                if (value === '' || Number(value) === 0) {
                    oEvent.target.value = "0";
                }
            })
        },
        //input change 이벤트 
        onChange: async function (oEvent, sFlag, sValue) {
            //데이터 소스
            let oSource = oEvent.getSource()
            //변경된 데이터값
            let newValue = oEvent.getParameter("value")
            if (sValue) {
                newValue = sValue
            }
            //컬럼 값
            let column = oSource.getBinding("value").sPath
            let oCtx = oSource.getBindingContext("expenseCoModel");
            let oModel = oCtx.getModel();
            let sPath = oCtx.getPath();
            //행 데이터
            let oData = oSource.getParent().getParent().oBindingContexts.expenseCoModel.getObject();

            let sResult = oEvent.getParameter('value')
            // 중복 entity 데이터 회피용
            let aAllData = this.getView().getModel("expenseCoModel").getData();

            // 신규 데이터의 요구 데이터 확인하여 버튼 활성화
            let bFlag = true;
            //매출조직코드, 수주조직코드 live valuestate 체크 
            if (sFlag === "rodr_ccorg_cd") {
                if (oData.rodr_ccorg_cd !== oData.rodr_ccorg_cd_base) {

                    if (oData.state !== "Information" && oData.state !== "Warning") {
                        oData.state = "Error";
                    }
                }
            } else if (sFlag === "sale_ccorg_cd") {
                if (oData.sale_ccorg_cd !== oData.sale_ccorg_cd_base) {

                    if (oData.state !== "Information" && oData.state !== "Warning") {
                        oData.state = "Error";
                    }
                }
            } else if (sFlag === "prj_no") {
                let aProData = this.getView().getModel("prjNoModel").getData();
                let aDiableProData = this.getView().getModel("disablePrjNoModel").getData();

                Object.keys(oData).forEach((key) => {
                    if (key.endsWith("_amt"))
                        oModel.setProperty(sPath + "/" + key, 0)
                })

                const bExists = aProData.some(oItem => oItem.prj_no === newValue);
                const bDiableExists = aDiableProData.some(oItem => oItem.prj_no === newValue);
                if (!bExists && !bDiableExists) {//프로젝트 넘버가 존재하지않으며 제외대상이 아닌경우 신규
                    oModel.setProperty(sPath + "/new_yn", true)
                    // oSource.setValueState(coreLib.ValueState.None);
                } else if (bDiableExists) {//제외대상인경우  new_yn 을 null로 하고 유효성 false
                    oModel.setProperty(sPath + "/new_yn", null)
                    bFlag = false;
                } else {
                    //유효한 프로젝트의 경우 중복 확인
                    let aFindTarget = aAllData.filter(oAllProNo => {
                        return (
                            newValue.trim() === oAllProNo.prj_no &&
                            !(
                                oAllProNo.year === oData.year &&
                                oAllProNo.month === oData.month &&
                                oAllProNo.prj_no === oData.prj_no
                            )
                        )
                    })
                    if (aFindTarget.length >= 1) { //중복체크
                        oModel.setProperty(sPath + "/new_yn", null)
                        bFlag = false;
                    } else {
                        oModel.setProperty(sPath + "/new_yn", false)
                        // oSource.setValueState(coreLib.ValueState.None);

                        let aDateData = await this._getData("cm", "/Version") // cm Model path Version
                        let oFindData = aDateData.find((oDate) => oDate.tag === 'C')
                        let oPLModel = this.getView().getModel("pl")
                        //입력된 값을 포함한 필터 로 prj_no 가져오기
                        let oBinding = oPLModel.bindList("/wideview_view", undefined, undefined, undefined, {
                            $filter: `contains(prj_no,'${newValue}') and year eq '${oFindData.year}' and month eq '${oFindData.month}' and src_type eq 'WA'`
                        });
                        //가져온 데이터 suggestion 에 모델로 바인딩
                        const oData = await oBinding.requestContexts();
                        const aResult = oData.map(oCtx => oCtx.getObject());
                        Object.keys(aResult[0]).forEach((key) => {
                            //모델에 동일한 proporty가 있는 경우에만 setProperty 실행
                            if (Object.prototype.hasOwnProperty.call(oModel.getProperty(sPath), key) && key !== "rodr_ccorg_cd") {
                                oModel.setProperty(sPath + "/" + key, aResult[0][key])
                            }
                        })
                        //기존 프로젝트넘버의 경우 매출조직코드와 고객사코드는 입력 안되기때문에 초기화 
                        oModel.setProperty(sPath + "/sale_ccorg_cd", null)
                        oModel.setProperty(sPath + "/cstco_cd", null)
                    }
                }
            } else if (this._changableCol.includes(column)) {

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

                } else if (column === "cstco_cd") {
                    //고객사 코드 10줄 제한 , 숫자만 입력  조건
                    if (10 < sResult.length || /[^0-9\.,-]/g.test(sResult)) {
                        bFlag = false;
                    } else {
                        if (Number(sResult) === 0) {
                            sResult = "";
                        } else if (0 < sResult.length) {
                            sResult = sResult.padStart(10, "0");
                        }
                        oEvent.getSource().setValue(sResult)
                    }
                } else {
                    oEvent.getSource().setValue(sResult)
                }

                if (oData.state !== "Information" && oData.state !== "Warning") {
                    oData.state = "None"
                    for (const sCCol of this._changableCol) {
                        if (sCCol.includes("rodr_ccorg_cd") || sCCol.includes("sale_ccorg_cd")) {
                            oData.state = "Error"
                        } else if (sCCol.includes("_amt") && Number(Object(oData)[`${sCCol}`].replace(",", "")) !== Number(Object(oData)[`${sCCol}_base`].replace(",", ""))) {
                            oData.state = "Error"
                        } else if (!sCCol.includes("_amt") && Object(oData)[`${sCCol}`] !== Object(oData)[`${sCCol}_base`]) {
                            oData.state = "Error"
                        }
                    }
                }
            }

            this.getView().getModel("UiModel").setProperty("/saveAble", false)
            let aCustCdData = this.getView().getModel("CustModel").getData();

            //테이블 전체 데이터를 기준으로 유효성 검사후 저장버튼 활성화 
            aAllData.forEach((oAllData) => {
                if (this._requiredCol.some(sColName => oAllData[sColName] === undefined || oAllData[sColName] === null || oAllData[sColName] === '')) {//데이터 비어있는지 확인
                    bFlag = false;
                }
                //중복확인
                if (aAllData.filter((oTargetAllData) => oAllData.prj_no === oTargetAllData.prj_no).length >= 2) {
                    bFlag = false;
                }
                //고객사 코드 유효성 검사 
                if (oAllData.cstco_cd) {
                    const bExists = aCustCdData.some(oItem => oItem.code === oAllData.cstco_cd);
                    if (!bExists) {
                        bFlag = false;
                    }
                }
            })
            this.getView().getModel("UiModel").setProperty("/saveAble", bFlag)
        },
        //삭제 
        onDelete: async function (oEvent) {
            let oTable = this.byId("addTargetTable")
            let oModel = this.getView().getModel("expenseCoModel")

            let aSelectedList = oTable.getSelectedIndices();

            if (aSelectedList.length === 0) {
                let bConfirm = await Modules.messageBox('warning', '삭제할 행을 선택해주세요.', '행 삭제 오류');
                if (!bConfirm) return;
            } else if (aSelectedList.length > 0) {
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
                this.getView().getModel("searchModel").setProperty("/count", oModel.getData().length);
            }

            // 신규 데이터의 요구 데이터 확인하여 버튼 활성화
            let bFlag = true;
            oModel.getData().forEach((oAllData) => {
                if (this._requiredCol.some(sColName => oAllData[sColName] === undefined || oAllData[sColName] === null || oAllData[sColName] === '')) {
                    //  if(!oAllData.seq === undefined || !oAllData.seq === null ||  !oAllData.ccorg_cd || !oAllData.gl_account || !oAllData.commitment_item){
                    bFlag = false;
                    return;
                }
            })

            this.getView().getModel("UiModel").setProperty("/saveAble", bFlag)

            this.getView().getModel("UiModel").setProperty("/deleteSet", false)
        },
        //변경 및 삭제 된 행 데이터 리셋 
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

        //행추가 
        onAdd: async function () {
            let oTable = this.byId("addTargetTable");
            let iBindingLength = oTable.getBinding("rows").getLength();
            let oModel = await this.getView().getModel("expenseCoModel")
            let oYearMonth = this.getView().getModel("searchModel").getProperty("/yearMonth")
            let oMonth = String(oYearMonth.getMonth() + 1).padStart(2, "0")

            let oData = {
                'state': "Information", //신규
                'year': String(oYearMonth.getFullYear()),
                'month': oMonth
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

            this.getView().getModel("UiModel").setProperty("/saveAble", false)
        },
        onFormatPerformance: function (iValue, sType) {
            return iValue//Modules.valueFormat(sType, iValue)
        },
        //텍스트 문구 설정 
        _ymTextMaking: function (iCreate, iUpdate, iDelete) {
            let sAcceptYM = this.getView().getModel("UiModel").getProperty("/acceptYMTable");
            let sYear = sAcceptYM.getFullYear();
            let sMonth = sAcceptYM.getMonth() + 1;
            let sBaseText = `${sYear}년 ${sMonth}월`;
            if (iCreate > 0 || iUpdate > 0 || iDelete > 0) {
                // sBaseText += "\n"      
                sBaseText += "("
            } else {
                sBaseText += " 기존데이터와 동일합니다."
            }
            if (iCreate > 0) { sBaseText += `추가 ${iCreate}건` }
            if (iCreate > 0 && iUpdate > 0) { sBaseText += `, ` }
            if (iUpdate > 0) { sBaseText += `변경 ${iUpdate}건` }
            if (iDelete > 0 && iUpdate > 0) { sBaseText += `, ` }
            if (iCreate > 0 && iDelete > 0) { sBaseText += `, ` }
            if (iDelete > 0) { sBaseText += `삭제 ${iDelete}건` }
            if (iCreate > 0 || iUpdate > 0 || iDelete > 0) { sBaseText += ")" }
            return sBaseText;
        },

        _numberToExcelColumn: function (n) {
            let result = '';
            while (n > 0) {
                const mod = (n - 1) % 26;
                result = String.fromCharCode(65 + mod) + result;
                n = Math.floor((n - 1) / 26);
            }
            return result;
        },

        _checkExcelColumnExists: function (n, targetColumn) {
            const columns = [];
            for (let i = 1; i <= n; i++) {
                columns.push(this._numberToExcelColumn(i));
            }

            return columns.includes(targetColumn.toUpperCase());
        },

        _generateExcelColumns: function (n) {
            const list = [];
            for (let i = 1; i <= n; i++) {
                list.push(this._numberToExcelColumn(i))
            }
            return list;
        },
        onRowSelect: function (oEvent) {
            let iSelected = oEvent.getSource().getSelectedIndices().length

            if (iSelected > 0) {
                this.getView().getModel("UiModel").setProperty("/excelExport", true)
            } else {
                this.getView().getModel("UiModel").setProperty("/excelExport", false)
            }

        },
        onRowSelect2: function (oEvent) {
            let iSelected = oEvent.getSource().getSelectedIndices().length

            if (iSelected > 0) {
                this.getView().getModel("UiModel").setProperty("/deleteRowAble", true)
            } else {
                this.getView().getModel("UiModel").setProperty("/deleteRowAble", false)
            }

        },

        //엑셀 임포트시 새로 추가되는 데이터의 경우 추정월 기준 이하의 데이터 제거
        filterByMonth: function (oData) {

            //month 값은 string 이므로 int로 전환
            const iMonth = parseInt(oData.month, 10);

            //매출 마진은 month 이하의 값 보내지않기 위해 제거 
            for (let i = 1; i <= iMonth; i++) {
                delete oData[`sale_m${i}_amt`];
                delete oData[`margin_m${i}_amt`];
            }
            //수행값은 항상 0 
            for (let i = 1; i <= 12; i++) {
                delete oData[`prj_prfm_m${i}_amt`];
            }

            return oData;
        },

        //수주조직코드 매출조직코드  suggestion  선택시 이벤트 
        onSuggestionItemSelected: function (oEvent, sFlag) {
            let oInput = /** @type {Input} */ (oEvent.getSource());
            let oSelectedItem = oEvent.getParameters()["selectedRow"];
            const oCtx = oSelectedItem.getBindingContext("suggestCstModel");
            const oData = oCtx.getObject();
            oInput.setValue(oData.prj_no);
            oInput.fireChange({ value: oData.prj_no })
            this.onChange(oEvent, 'prj_no', oData.prj_no)

        },
        //고객사 코드 suggest  커스텀
        onSuggestionCstco: async function (oEvent) {
            const sValue = oEvent.getParameter("suggestValue");
            // startSuggestion를 8로 설정
            if (sValue.length < 8) { return }

            let aDateData = await this._getData("cm", "/Version") // cm Model path Version
            let oFindData = aDateData.find((oDate) => oDate.tag === 'C')
            let oModel = this.getView().getModel("pl")
            //입력된 값을 포함한 필터 로 prj_no 가져오기
            let oBinding = oModel.bindList("/wideview_view", undefined, undefined, undefined, {
                $filter: `contains(prj_no,'${sValue}') and year eq '${oFindData.year}' and month eq '${oFindData.month}' and src_type eq 'WA'`,
                $select: "prj_no"
            });

            //가져온 데이터 suggestion 에 모델로 바인딩
            const oData = await oBinding.requestContexts();
            const aResult = oData.map(oCtx => oCtx.getObject());
            this.getView().setModel(new JSONModel(aResult), "suggestCstModel")

        },

        //고객사 코드 fragment  valuehelp
        resgisterCust: async function (oEvent) {
            this._custField = oEvent.getSource();
            let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
            if (!this._registerCustDialog) {
                this._registerCustDialog = await this.loadFragment({
                    id: "registerCust",
                    name: `${sComponentName}.view.fragment.registerCust`,
                    controller: this,
                });
            }
            this.getView().setModel(new JSONModel({
                codeName: "",
            }), "searchRegisterCustModel");
            this._registerCustDialog.open();
            this.onCustSearchDialog(oEvent, 'refresh');
        },
        //고객사 코드 fragment 오픈
        onCustSearchDialog: function (oEvent, sFlag) {
            if (sFlag === "refresh") {
                this.getView().setModel(new JSONModel([]), "searchRegisterCustModel");
            }
            let sRegisterTableId = Fragment.createId("registerCust", "registerTable");
            let oTable = this.byId(sRegisterTableId);
            let aFilters = [];

            let oRegisterSearchData = this.getView().getModel("searchRegisterCustModel").getData();
            // 프로젝트 번호로 검색
            if (oRegisterSearchData.codeName) {
                aFilters.push(
                    new Filter({
                        filters: [
                            new Filter({
                                path: "code",
                                operator: FilterOperator.Contains,
                                variable: "code",
                                value1: oRegisterSearchData.codeName,
                                caseSensitive: false,
                            }),
                            new Filter({
                                path: "name",
                                operator: FilterOperator.Contains,
                                variable: "name",
                                value1: oRegisterSearchData.codeName,
                                caseSensitive: false,
                            })
                        ],
                        and: false
                    })
                );
            }
            oTable.bindRows({
                path: "/Customer_view",
                model: "cm",
                filters: aFilters,
                parameters: {
                    $count: true,
                },
                events: {
                    dataRequested: function () {
                        oTable.setBusy(true);
                    }.bind(this),
                    dataReceived: async function (oEvent) {
                        const iDataLength = oTable.getBinding("rows").getContexts().length;

                        //데이터 수에 맞게끔 rowCount 변경
                        if (iDataLength > 10) {
                            oTable.setVisibleRowCount(10)
                        } else if (iDataLength === 0) {
                            oTable.setVisibleRowCount(1)
                        } else {
                            oTable.setVisibleRowCount(iDataLength)
                        }

                        oTable.setNoData("데이터가 없습니다.");
                        oTable.setBusy(false);
                    }.bind(this),
                },
            });
            //테이블 스크롤 초기화
            Modules.resetTableScroll(oTable);
            // 세로스크롤 초기화
            oTable.setFirstVisibleRow(0)
        },
        // 고객사 코드 다이얼로그 버튼 
        onCustRegisterButton: function (oEvent, sFlag) {
            if (sFlag === "Save") {
                let sRegisterTableId = Fragment.createId("registerCust", "registerTable");
                let oTable = this.byId(sRegisterTableId);

                let aSelectedRows = oTable.getSelectedIndices();
                let sCode;
                if (aSelectedRows.length > 0) {
                    let oSelectedData = oTable.getBinding("rows").getContexts(0, Infinity)[aSelectedRows[0]].getObject();
                    sCode = oSelectedData.code;
                    this._custField.fireChange({ value: sCode });
                }
                this._registerCustDialog.close();
            } else if (sFlag === "Close") {
                this._registerCustDialog.close();
            }
        },

        //프로젝트 넘버 유효성 검사 
        checkProNoValueState: function (sYear, sMonth, sValue) {
            let aAllData = this.getView().getModel("expenseCoModel").getData();
            let aDiableProData = this.getView().getModel("disablePrjNoModel").getData();
            if (!sValue || sValue === "") {
                return "Error"
            }
            const bExists = aDiableProData.some(oItem => oItem.prj_no === sValue);

            if (bExists) {
                return "Error"
            } else {
                //유효한 프로젝트의 경우 중복 확인
                let aFindTarget = aAllData.filter((oAllProNo) => sValue.trim() === oAllProNo.prj_no)
                if (aFindTarget.length >= 2) {
                    return "Error"
                } else {
                    return "None"
                }
            }
        },
        //프로젝트 넘버 유효성에 따른 text 분기 처리 
        checkProNoValueStateText: function (sYear, sMonth, sValue) {
            let aAllData = this.getView().getModel("expenseCoModel").getData();
            let aDiableProData = this.getView().getModel("disablePrjNoModel").getData();
            const bExists = aDiableProData.some(oItem => oItem.prj_no === sValue);
            if (!sValue || sValue === "") {
                return "필수값 입니다."
            }
            if (bExists) {
                return "등록 불가능한 프로젝트 번호입니다."
            } else {
                //유효한 프로젝트의 경우 중복 확인
                let aFindTarget = aAllData.filter((oAllProNo) => sValue.trim() === oAllProNo.prj_no)
                if (aFindTarget.length >= 2) {
                    return "중복데이터가 존재합니다. 수정이 필요합니다."

                } else {
                    return ""
                }
            }
        },
        // 수주조직코드 유효성 검사 
        checkOrgIdValueState: function (sValue) {
            const oOrgData = this.getView().getModel("orgModel").getData();

            //orgModel 비교하여 유효성 체크 
            const bExists = sValue
            if (bExists) {
                return "None"
            } else {
                return "Error"
            }
        },
        //신규 기존 포매터
        formatNewYn: function (bValue) {
            if (bValue === true) {
                return "신규"
            } else if (bValue === false) {
                return "기존"
            }
        },

        //고객사 코드 포매터
        onFormatCustCd: function (sValue, sType) {
            let aCustCdData = this.getView().getModel("CustModel").getData();
            if (sValue === undefined || sValue === null || sValue === "") return;

            let bExists = aCustCdData.some((oCustData) => oCustData["code"] === sValue);

            if (!bExists) {
                if (sType === "text") {
                    return "존재하지 않는 고객사 코드입니다."
                } else {
                    return "Error"
                }
            } else {
                if (sType === "text") {
                    return ""
                } else {
                    return "None"
                }
            }
        },
        //신규면 수정가능 기존 프로젝트의 경우 매출조직코드 고객사코드 입력 막기
        checkEditable: function (sValue, bNew) {
            let aProData = this.getView().getModel("prjNoModel").getData();
            let aDisableProData = this.getView().getModel("disablePrjNoModel").getData();
            const bExists = [...aProData, ...aDisableProData].some(oItem => oItem.prj_no === sValue);
            return !bExists || bNew === true;
        }
    });
});