
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "bix/common/library/control/Modules",
    "sap/m/MessageBox",
    "sap/ui/core/library",
    "sap/ui/core/Fragment",
], (BaseController, JSONModel, MessageToast, Filter, FilterOperator, Sorter, Module, MessageBox, coreLib, Fragment) => {
    "use strict";

    return BaseController.extend("bix.master.delexpense.controller.delexpense", {
        onInit: function () {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteDelExpense");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        onMyRoutePatternMatched: async function () {
            this.byId("addTargetTable").setBusy(true);
            await this._setModel(); //초기 모델 셋팅
            this._tableSetting();
        },

        /**
         * GL 계정 셋팅
         * 검색창 모델
         */
        _setModel: async function () {
            this.getView().setModel(new JSONModel(), "searchModel"); // 검색 초기모델
            this.getView().setModel(new JSONModel({ edit: false, able: true, deleteSet: false, deleteAble: true, deleteRowAble: false, excelExport: false }), "uiModel"); // Ui 초기모델                      
            await this._cmCodeSetting(); // gl계정 Setting
            await this._dateSetting(); // 날짜 제한 셋팅
            await this._categorySetting(); // 카테고리 데이터 모델 설정 (여러번 호출해 로드가 많아서 JSONModel로 변경)
        },

        /**
         * commonCode - exp_co_gl_account
         */
        _cmCodeSetting: async function () {
            let oModel = this.getOwnerComponent().getModel("cm");
            let aCodeSetting = await Module.getBindListData(oModel, "/code_item_view(\'exp_co_gl_account\')/Set")
            let aGlModel = []; 
            let initData = []; // 초반 전체 선택을 위한 배열
            aCodeSetting.forEach((oCode) => 
                {
                let oCodeData = {name: oCode.name, value: oCode.value}
                aGlModel.push(oCodeData)
                initData.push(oCode.name)
                }
            )

            this.getView().setModel(new JSONModel(aGlModel), "GLModel") //멀티콤보 박스 모델 설정
            let oMultiComboBox = this.byId("GlSelect")
            oMultiComboBox.setSelectedKeys(initData) //전체 선택
            oMultiComboBox.addEventDelegate({ 
                onkeydown: function (oEvent) {
                    oEvent.preventDefault(); // Gl 계정 키보드 입력 막기
                }
            })
        },

        /**
         * tag : c의 날짜 갖고오기
         */
        _dateSetting: async function () {
            let oSearchModel = this.getView().getModel("searchModel") // 검색 조건 모델
            let oUiModel = this.getView().getModel("uiModel")
            let oModel = this.getOwnerComponent().getModel("cm");
            let aDateData = await Module.getBindListData(oModel, "/Version")
            let oFindData = aDateData.find((oDate) => oDate.tag === 'C')
            let dMaxDate = new Date(oFindData.year, oFindData.month) // 데이터 해당 연의 월 + 1
            let dMinDate = new Date(oFindData.year - 1, 0) // 데이터 전년도의 1월

            this.byId("searchMonthYear").setMaxDate(dMaxDate) // 데이트피커 최대일
            this.byId("searchMonthYear").setMinDate(dMinDate) // 데이트피커 최소일

            oSearchModel.setProperty("/ver", oFindData.ver)
            oSearchModel.setProperty("/yearMonth", new Date(oFindData.year, oFindData.month - 1))
            oUiModel.setProperty("/acceptYMTable", new Date(oFindData.year, oFindData.month - 1))
            oUiModel.setProperty("/thisMonth", dMaxDate.getMonth())
            oUiModel.setProperty("/nextMonth", dMaxDate.getMonth() + 1)
            oUiModel.setProperty("/thisYear", dMaxDate.getFullYear())
        },

        /**
         * ccorg_cd category 추가
         */
        _categorySetting: async function(){
            let oModel = this.getOwnerComponent().getModel("cm");
            let aFilter = new Filter("org_tag", FilterOperator.EQ, 'C')
            let aData = await Module.getBindListData(oModel, "/org_full_level", null, null, aFilter, {$select:'org_ccorg_cd,org_name'})         
            this.getOwnerComponent().setModel(new JSONModel(aData), "orgModel");
        },

        /**
         * 테이블에 데이터 연결
         */
        _tableSetting: async function () {
            let oTable = this.byId("addTargetTable")
            oTable.setBusy(true);
            oTable.setFirstVisibleRow(0); //첫 행으로 움직임
            let aTableData = await this._tableDataRequest(); //데이터 요청
            aTableData.forEach(oTableData => {
                oTableData.state = "None" // highlight용 컬럼
                for (let i = 1; i < 13; i++) {
                    Object(oTableData)[`co_m${i}_amt_base`] = Module.valueFormat('delExpense', Object(oTableData)[`co_m${i}_amt`]) // 데이터 변경 유무를 위한 비교용 데이터
                    Object(oTableData)[`co_m${i}_amt`] = Module.valueFormat('delExpense', Object(oTableData)[`co_m${i}_amt`]) //초기 string화
                }
            })
            this.getView().getModel("searchModel").setProperty("/count", aTableData.length); //테이블 갯수 총 000개 
            this.getView().setModel(new JSONModel(aTableData), "expenseCoModel");
            oTable.setBusy(false);
        },

        /**
         * 테이블용 데이터 요청
         * @returns Array
         */
        _tableDataRequest: async function () {
            // Filter 종합
            let totalFilter = [];

            // gl 계정 필터
            let aSelectGL = this.byId("GlSelect").getSelectedKeys();
            let aGLFilter = [];
            aSelectGL.forEach((sSelectGL) => {aGLFilter.push(new Filter("gl_account", FilterOperator.EQ, sSelectGL))})
            let GLFilter = new Filter({filters: aGLFilter,and: false})
            totalFilter.push(GLFilter);

            // ccorg_cd 필터
            let oSearchData = this.getView().getModel("searchModel").getData();
            let ccorgFilter;
            if (oSearchData.orgId) {
                ccorgFilter = new Filter("ccorg_cd", FilterOperator.Contains, oSearchData.orgId)
                totalFilter.push(ccorgFilter)
            }

            // 마감년월 필터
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

            // 필터 종합
            let andFilter = new Filter({
                filters: totalFilter,
                and: true
            })

            // 정렬 생성
            let aSorters = [
                new Sorter('gl_account', false),
                new Sorter('ccorg_cd', false),
            ]

            // 데이터 요청
            let oModel = this.getOwnerComponent().getModel("sga")
            let aTableData = await Module.getBindListData(oModel, "/if_expense_co", null, aSorters, andFilter)

            let oUiModel = this.getView().getModel("uiModel");
            //검색한 연월에 따라서 수정 버튼 활성 및 비활성화
            if (oSearchData.yearMonth.getFullYear() === oUiModel.getData().thisYear && oSearchData.yearMonth.getMonth() + 1 === oUiModel.getData().thisMonth || oSearchData.yearMonth.getFullYear() === oUiModel.getData().thisYear && oSearchData.yearMonth.getMonth() + 1 === oUiModel.getData().nextMonth) {
                oUiModel.setProperty("/able", true)
            } else {
                oUiModel.setProperty("/able", false)
            }

            return aTableData
        },

        /**
         * 검색 로직
         */
        onSearch: async function () {
            //수정중일경우 검색할시
            let bEditFlag = this.getView().getModel("uiModel").getProperty("/edit")
            if (bEditFlag) {
                let bConfirm = await Module.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 검색하시겠습니까?', '검색');
                if (!bConfirm) return;
            }

            let sFlag = false;
            let Message = [];

            // 마감년월 없을시 
            let searchMonthYear = this.byId("searchMonthYear")
            if (!searchMonthYear.isValidValue() || !searchMonthYear.getDateValue()) {
                sFlag = true;
                searchMonthYear.setValueState("Error")
                searchMonthYear.setValueStateText("마감년월의 형식이 맞지 않습니다.")
                Message.push("올바른 형식의 마감년월을 \n입력해주세요.");
            } 

            //glAccount 빈칸일때 검색할시
            let searchGlSelect = this.byId("GlSelect")
            let aSelectGL = searchGlSelect.getSelectedKeys();
            if (aSelectGL.length === 0) {
                sFlag = true;
                searchGlSelect.setValueState("Error")
                searchGlSelect.setValueStateText("한 개 이상의 GL 계정이 필요합니다.")
                Message.push("한 개 이상의 GL 계정을 \n선택해주세요.");
            }

            //코스트 센터 검색 값이 없을 경우
            let searchCostCenter = this.byId("orgId")
            let aOrgModel = this.getView().getModel("orgModel").getData()
            if(searchCostCenter.getValue()){
                if(!aOrgModel.find(oData => oData.org_ccorg_cd === searchCostCenter.getValue())){
                    sFlag = true
                    searchCostCenter.setValueState("Error")
                    searchCostCenter.setValueStateText("해당되는 코스트센터 코드가 없습니다.")
                    Message.push("해당되는 코스트센터 코드를 \n선택해주세요.")
                }
            }

            // 빈칸 조건 종합해서 MessageToast
            if (sFlag) {
                let sMessage
                for (let i = 0; i < Message.length; i++) {
                    if (i === 0) {
                        sMessage = Message[i]
                    } else {
                        sMessage = sMessage + "\n" + Message[i]
                    }
                }
                MessageToast.show(sMessage);
                return
            }
            await this._Search()
            MessageToast.show("검색이 완료되었습니다.");
        },
        

        /**
         * 검색기능
         */
        _Search: async function () {
            await this._tableSetting();
            let oUiModel = this.getView().getModel("uiModel")
            oUiModel.setProperty("/acceptYMTable", this.getView().getModel("searchModel").getProperty("/yearMonth"));
            oUiModel.setProperty("/edit", false) //수정 불가하게 변경
            oUiModel.setProperty("/deleteSet", false) //삭제 불가하게 변경
            let oTable = this.byId("addTargetTable")
            oTable.setSelectionMode("None") // 선택 모드 해제
            oUiModel.setProperty("/saveAble", true)
        },

        /**
         * searchModel 데이터 입력시 valuestate 해제
         */
        onChangeSearch: function (oEvent){
            oEvent.getSource().setValueState("None")
        },
        /**
         * 엑셀 다운로드를 위한 frgment 로드
         */
        onOpenExcelExport: async function () {
            let oModel = this.getOwnerComponent().getModel("cm");
            let aDateData = await Module.getBindListData(oModel, "/Version")
            let oFindData = aDateData.find((oDate) => oDate.tag === 'C')

            let oSgaModel = this.getOwnerComponent().getModel("sga");
            let aExcelList = await Module.getBindListData(oSgaModel, `/get_if_expense_co(year='${oFindData.year}',month='${oFindData.month}')`)
            this.getView().setModel(new JSONModel(aExcelList), "excelList")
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


            this.byId("addTargetTable").setFirstVisibleRow(0); //첫 행으로 움직임

            //선택 초기화
            let aDownloadTable = this._excelDownloadDialog.getControlsByFieldGroupId("downloadTable").filter(oControl => oControl.isA("sap.ui.table.Table"))
            aDownloadTable.forEach((oTabInTable) => { oTabInTable.clearSelection(); })

            //버튼 초기화
            this.getView().getModel("uiModel").setProperty("/excelExport", false)
            this._excelDownloadDialog.open();
        },
        /**
         * excel export menu 분기
         * @param {*} oEvent 
         * @param {String} sFlag 
         */
        onExcelDownloadDialogButton: async function (oEvent, sFlag) {
            if (sFlag === "Export") {
                this._excelExport(oEvent);
            } else if (sFlag === "Close") {
                this._excelDownloadDialog.close();
            }
        },

        /**
         * 엑셀 Export
         */
        _excelExport: async function (oEvent) {            
            let aSelectedTable = this.byId(Fragment.createId("excelDownloadDialog", "excelExportSelect")).getSelectedIndices()
            let aList = this.getView().getModel("excelList").getData()
            let aTableData = [];
            let aDateList = [];

            for (const oSelected of aSelectedTable) {
                let oData = aList[oSelected]
                aTableData = aTableData.concat(oData.value) // 엑셀화를 위한 선택된 데이터 종합 자료 생성
                // 파일명을 위한 배열 생성용
                // 연도와 월에 대한 데이터를 각자 관리 0000년 0월, 0월, 0월을 사용하기 위함
                let oTarget = `${oData.year}년`
                if(!aDateList[oTarget]){                    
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

            let workbook = new ExcelJS.Workbook();
            let worksheet = workbook.addWorksheet("sheet");

            let aBindingModel = aTableData
            // 헤더 추가
            let aColumns = ['회계연도', '마감월', 'Cost Center', '계정코드', '1월 위임 비용', '2월 위임 비용', '3월 위임 비용', '4월 위임 비용', '5월 위임 비용', '6월 위임 비용', '7월 위임 비용', '8월 위임 비용', '9월 위임 비용', '10월 위임 비용', '11월 위임 비용', '12월 위임 비용']
            let aBindingKeys = ['year', 'month', 'ccorg_cd', 'gl_account', 'co_m1_amt', 'co_m2_amt', 'co_m3_amt', 'co_m4_amt', 'co_m5_amt', 'co_m6_amt', 'co_m7_amt', 'co_m8_amt', 'co_m9_amt', 'co_m10_amt', 'co_m11_amt', 'co_m12_amt']
            let aWidth = [8.6, 8.6, 14.9, 14.9, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18]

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

            aBindingModel.forEach(function (oContext) {
                let oExcelRow = [];
                //내용 추가
                aBindingKeys.forEach((sBindingKeys) => {
                    if (sBindingKeys === 'ver' || sBindingKeys === 'flag') {
                        return;
                    }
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
            // 정렬 맞추기 숫자에서 문자 변환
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
                if (i < 5) {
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
                link.download = `위임성비용_${sFileName}.xlsx`;
                link.click();
            });

            this._excelDownloadDialog.close();
        },

        /**
         * 엑셀 Import
         * @param {*} oEvent 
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
                    // 워크북의 시트중에 첫번째 시트 불러오기
                    let aHeaderKey = Object.keys(workbook.Sheets[Object.keys(workbook.Sheets)[0]]).filter((sKey) => !sKey.startsWith("!") && sKey.replace(/[^0-9]/g, "") === "1");
                    let aAlpha = aHeaderKey.map((oHeader) => oHeader.replace(/[^A-Z]/g, ""));
                    let aCalAlpha = this._generateExcelColumns(aAlpha.length);
                    let aHeaderName = aHeaderKey.map((sKey) => workbook.Sheets[Object.keys(workbook.Sheets)[0]][sKey]["v"].trim());
                    let aColumns = ['회계연도', '마감월', 'Cost Center', '계정코드', '1월 위임 비용', '2월 위임 비용', '3월 위임 비용', '4월 위임 비용', '5월 위임 비용', '6월 위임 비용', '7월 위임 비용', '8월 위임 비용', '9월 위임 비용', '10월 위임 비용', '11월 위임 비용', '12월 위임 비용']
                    if ((JSON.stringify(aAlpha) !== JSON.stringify(aCalAlpha)) || (JSON.stringify(aHeaderName) !== JSON.stringify(aColumns))) {
                        MessageBox.error("데이터의 형식이 맞지 않습니다.", {title: "엑셀 형식 오류"});
                        return;
                    }

                    workbook.SheetNames.forEach(async function (sheetName) {
                        let aExcelData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
                            header: ['year', 'month', 'ccorg_cd', 'gl_account', 'co_m1_amt', 'co_m2_amt', 'co_m3_amt', 'co_m4_amt', 'co_m5_amt', 'co_m6_amt', 'co_m7_amt', 'co_m8_amt', 'co_m9_amt', 'co_m10_amt', 'co_m11_amt', 'co_m12_amt'],
                            range: 1
                        });

                        // 비교 기준용 데이터 
                        let aBaseData = await this._tableDataRequest();
                        let aNewData = [];
                        let aChangeData = [];

                        // 데이터 유효성 검증
                        let flag = true;

                        // 데이터 업데이트
                        let dSearchDate = this.getView().getModel("searchModel").getProperty("/yearMonth");

                        // 코스트센터 코드 해당 데이터 있는지 여부 조회용 데이터
                        let aOrgData = this.getView().getModel("orgModel").getData()

                        //데이터 가공
                        for (let oExcelData of aExcelData) {
                            //엑셀 데이터에 적용된 포멧터 해제
                            for (let i = 1; i < 13; i++) {
                                // 데이터가 0값일 경우에 처리('-' '' null, undefiend 상태 존재 가능 그 상황에서 음수 상황도 체크해야함)
                                let bZeroFlag = false;
                                if (Object(oExcelData)[`co_m${i}_amt`] === undefined || Object(oExcelData)[`co_m${i}_amt`] === null || Object(oExcelData)[`co_m${i}_amt`] === '') { bZeroFlag = true; } else if (Object(oExcelData)[`co_m${i}_amt`].includes('-')) { // - 상태로 들어오나 음수는 제외
                                    if (Object(oExcelData)[`co_m${i}_amt`].split('-')[1] === ' ') {
                                        bZeroFlag = true
                                    }
                                }
                                if (bZeroFlag) { Object(oExcelData)[`co_m${i}_amt`] = "0.00" }

                                // 받아간 형식에 채워넣었을때 형식 변경
                                Object(oExcelData)[`co_m${i}_amt`] = Object(oExcelData)[`co_m${i}_amt`].replace("₩", "")
                                Object(oExcelData)[`co_m${i}_amt`] = Object(oExcelData)[`co_m${i}_amt`].replace("\\", "")
                                Object(oExcelData)[`co_m${i}_amt`] = String(Object(oExcelData)[`co_m${i}_amt`]).replaceAll(",", "");
                                Object(oExcelData)[`co_m${i}_amt`] = Object(oExcelData)[`co_m${i}_amt`].replaceAll(' ', '') //빈칸 제거 

                                //형식 받아간것에 -형식
                                Object(oExcelData)[`co_m${i}_amt`] = Object(oExcelData)[`co_m${i}_amt`].replaceAll('(', '-')
                                Object(oExcelData)[`co_m${i}_amt`] = Object(oExcelData)[`co_m${i}_amt`].replaceAll(')', '')

                                // 숫자 아닌게 있을 경우 return
                                if (isNaN(Object(oExcelData)[`co_m${i}_amt`])) {
                                    flag = false
                                    break;
                                }

                                // 소숫점 이하 자릿수 확인           
                                if (Object(oExcelData)[`co_m${i}_amt`].includes(`.`)) {
                                    let decimalPart = Object(oExcelData)[`co_m${i}_amt`].split(`.`)[1];
                                    if (decimalPart.length > 2) {
                                        flag = false
                                        break;
                                    }
                                    else if (decimalPart.length === 1) {
                                        Object(oExcelData)[`co_m${i}_amt`] = Object(oExcelData)[`co_m${i}_amt`] + "0"
                                    }
                                } else {
                                    Object(oExcelData)[`co_m${i}_amt`] = Object(oExcelData)[`co_m${i}_amt`] + ".00"
                                }
                            }
                           
                            //년도 월 판별
                            if (flag) {
                                if (oExcelData.year === String(dSearchDate.getFullYear()) && String(oExcelData.month).padStart(2, "0") === String(dSearchDate.getMonth() + 1).padStart(2, "0") && !oExcelData.ccorg_cd.includes(" ") && !oExcelData.ccorg_cd.includes(" ")) {
                                    oExcelData.month = String(oExcelData.month).padStart(2, "0");
                                    oExcelData.ver = this.getView().getModel("searchModel").getProperty("/ver"); //버전 삽입
                                } else {
                                    flag = false;
                                    break;
                                }
                            }

                            //gl_account 판별
                            if (flag) {
                                if (oExcelData.gl_account !== '900000' && oExcelData.gl_account !== '702201' && oExcelData.gl_account !== '702202') {
                                    flag = false;
                                    break;
                                }
                            }
                            oExcelData.state = "Information"; //신규 데이터 
                            aNewData.push(oExcelData)
                        }

                        //원 데이터 삭제처리
                        let aDeleteData = [];
                        aBaseData.forEach((oBaseData) => {
                            oBaseData.state = "Warning"
                            aDeleteData.push(oBaseData)
                        })

                        if (!flag) {
                            MessageBox.error("데이터의 형식이 맞지 않습니다.", { title: "엑셀 형식 오류" });
                            return;
                        }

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

                            let aTabInTable = this._excelUploadDialog.getControlsByFieldGroupId("tabinTable").filter(oControl => oControl.isA("sap.ui.table.Table"))
                            aTabInTable.forEach((oTabInTable) => {
                                oTabInTable.clearSelection();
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
         * 테이블의 행 선택이벤트에 따른 삭제 버튼 활성화
         * @param {*} oEvent 
         */
        onUploadButtonChange: function (oEvent) {
            let aSelected = oEvent.getSource().getSelectedIndices().length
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
                let aNewData = this.getView().getModel("excelUploadModel_new").getData()
                let aDeleteData = this.getView().getModel("excelUploadModel_delete").getData()
                let sAddText = this._ymTextMaking(aNewData.length, 0, aDeleteData.length);
                let bConfirm = await Module.messageBoxConfirm('information', sAddText + "\n실적 반영하시겠습니까?", "실적 반영");

                if (!bConfirm) {
                    this._excelUploadDialog.setBusy(false);
                    return
                }

                await this._excelUploadDialog.setBusy(true);


                aNewData.forEach((oData) => {
                    //데이터 요청에 필요없는 컬럼 삭제
                    delete oData.state

                    //중계정 데이터 null값을 허용안하기에 사용
                    oData.commitment_item= ''

                    //seq 부여
                    let aFliterData = aNewData.filter((oNewData) => {
                        if (
                            oNewData.seq === undefined
                            && oNewData.year === oData.year
                            && oNewData.month === oData.month
                            && oNewData.ccorg_cd === oData.ccorg_cd
                            && oNewData.gl_account === oData.gl_account
                        )
                        return oNewData
                    })

                    if (aFliterData.length > 0) {
                        let i = 0
                        aFliterData.forEach((oFilterData) => {
                            oFilterData.seq = i
                            i++
                        })
                    }
                })

                aDeleteData.forEach((oData) => {
                    //데이터 요청에 필요없는 컬럼 삭제
                    delete oData.state
                })

                let oModel = await this.getOwnerComponent().getModel("sga")
                // 삭제 실행
                // 바인딩 context delete
                let fSuccess = true;
                if (aDeleteData.length > 0) {
                    await deleteRequest(aDeleteData).then(async () => { await this._Search(); }
                    ).catch((oError) => {
                        this._excelUploadDialog.setBusy(false);
                        oModel.resetChanges()
                        MessageToast.show("업로드에 오류가 발생했습니다.");
                        console.error(oError)
                        fSuccess = false
                        return;
                    })

                    //삭제 실행을 위한 batch
                    async function deleteRequest(aDeleteData) {
                        aDeleteData.map(async (oData) => {
                            let oContext = oModel.bindContext(`/if_expense_co(ver='${oData.ver}',seq='${oData.seq}',year='${oData.year}',month='${oData.month}',ccorg_cd='${oData.ccorg_cd}',gl_account='${oData.gl_account}')`, undefined, {
                                $$updateGroupId: "addList"
                            })
                            let oRequest = await oContext.getBoundContext();
                            await oRequest.requestObject()
                            await oRequest.delete()
                        });
                    }
                }

                if (!fSuccess) return;

                //바인딩 context new
                if (aNewData.length > 0) {
                    aNewData.forEach(async (oNewData) => {
                        oNewData.flag = "";
                        let oListBinding = await oModel.bindList("/if_expense_co", undefined, undefined, undefined, {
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
                    let oIfBinding = oIfModel.bindContext(`/execute_expense_co_batch(year='${oAccpetYM.year}',month='${oAccpetYM.month}')`);
                    let oIfResult = await oIfBinding.requestObject()
                    this._excelUploadDialog.setBusy(false);
                    if (oIfResult["code"] === "ok") {
                        MessageToast.show("업로드되었습니다.");
                    } else {
                        MessageToast.show("이관 처리에 실패했습니다.\n관리자에게 문의해주세요");
                    }
                    MessageToast.show("업로드되었습니다.");
                    this._excelUploadDialog.close();
                    this._tableSetting();
                }).catch((oError) => {
                    this._excelUploadDialog.setBusy(false);
                    oModel.resetChanges(); // 변경사항 초기화
                    MessageToast.show("오류가 발생했습니다.");
                    console.error(oError)
                })

            } else if (sFlag === "Close") {
                this._excelUploadDialog.close();
            } else if (sFlag === "Delete") {
                //신규 테이블
                let aSelectedTable1 = this.byId(Fragment.createId("excelUploadDialog", "Table")).getSelectedIndices() // 선택된 index
                let oNewModel = this.getView().getModel("excelUploadModel_new") // 테이블 모델
                let oUiModel = this.getView().getModel("uiModel") // 데이터 갯수 위한 uiModel
                let i = 0;
                 //선택된 index 제거
                aSelectedTable1.forEach((target) => {
                    oNewModel.getData().splice(target - i, 1)
                    i++
                })
                oUiModel.setProperty("/excelUploadNewCount", oNewModel.getData().length) //최종 갯수 셋팅

                //모델 새로고침
                oNewModel.refresh(true)                
                oUiModel.refresh(true)

            }
        },
        /** 이관처리용 path 주소 관련 */
        _getYMFormat: function (oDate) {
            let sYear = oDate.getFullYear();
            let sMonth = (oDate.getMonth() + 1).toString().padStart(2, "0")
            return { year: sYear, month: sMonth }
        },
        /**
         * excelImport시의 menu Fragment 관련 
         */
        onImportMenuOpen: async function () {
            let oView = this.getView();
            let oButton = oView.byId("menuButton");
            let sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
            let oUiModel = this.getView().getModel("uiModel")

            if (!this._oMenuFragment) {
                this._oMenuFragment = await this.loadFragment({
                    id: "menuFragment",
                    name: `${sComponentName}.view.fragment.Menu`,
                    controller: this
                }).then(function (oMenu) {
                    oMenu.openBy(oButton);
                    this._oMenuFragment = oMenu;

                    let aItems = oMenu.getItems()
                    //유동적으로 text 조정
                    aItems.find(oItem=>oItem.getId().includes("currentMonth")).setText(`${oUiModel.getProperty("/thisMonth")}월 수정`)
                    aItems.find(oItem=>oItem.getId().includes("nextMonth")).setText(`${oUiModel.getProperty("/nextMonth")}월 신규`)
                    
                    return this._oMenuFragment;
                }.bind(this));
            } else {
                this._oMenuFragment.openBy(oButton);
            }
        },

        /**
         * import Menu 클릭 이벤트
         * @param {*} oEvent 
         */
        onMenuAction: async function (oEvent) {
            let sFlagKeyword = oEvent.getParameter("item").getId();
            let oSearchModel = this.getView().getModel("searchModel")
            let oUiModel = this.getView().getModel("uiModel")

            let sYear = oSearchModel.getProperty("/yearMonth").getFullYear()
            let sMonth;
            if (sFlagKeyword.includes("currentMonth")) {
                sMonth = oUiModel.getProperty("/thisMonth")
            } else if (sFlagKeyword.includes("nextMonth")) {
                sMonth = oUiModel.getProperty("/nextMonth")                
            }

            oSearchModel.setProperty("/yearMonth", new Date(sYear, sMonth - 1))
            oUiModel.setProperty("/acceptYMTable", new Date(sYear, sMonth - 1))
            let oFileUploader = this.byId("fileUploader");
            let oFileFinder = oFileUploader.getFocusDomRef();
            oFileFinder.click();

        },

        /**
         * 개별 변경점 테이블 하단 버튼
         * @param {*} oEvent 
         * @param {String} sFlag 
         * @returns 
         */
        onFooterButton: async function (oEvent, sFlag) {
            let oUiModel = this.getView().getModel("uiModel")
            if (sFlag === "edit") { //수정버튼
                this.getView().getModel("searchModel").setProperty("/yearMonth", this.getView().getModel("uiModel").getProperty("/acceptYMTable"))
                await this._tableSetting();
                oUiModel.setProperty("/edit", true)
                oUiModel.setProperty("/saveAble", false)
                let oTable = this.byId("addTargetTable")
                oTable.setSelectionMode("Multi") // 선택 모드 해제
            } else if (sFlag === "save") {
                let aData = this.getView().getModel("expenseCoModel").getData();
                // 삭제 추가 변경점 있는지 확인
                let bFindData = aData.find((oData) => oData.state !== "None")
                if (!bFindData) {
                    MessageToast.show("변경된 데이터가 없습니다.")
                    return;
                }

                let sAddText = this._ymTextMaking(
                    aData.filter((oData) => oData.state === "Information").length,
                    aData.filter((oData) => oData.state === "Error").length,
                    aData.filter((oData) => oData.state === "Warning").length);
                let bConfirm = await Module.messageBoxConfirm('information', sAddText + "\n실적 반영하시겠습니까?", "실적 반영");
                if (!bConfirm) return;

                // 삭제와 생성 데이터 추출
                let aDelete = [];
                let aCreate = [];
                let aUpdate = [];

                aData.forEach((oData) => {
                    if (oData.state === "Information") {
                        delete oData.state
                        for (let i = 1; i < 13; i++) {
                            delete Object(oData)[`co_m${i}_amt_base`]
                            Object(oData)[`co_m${i}_amt`] = String(Object(oData)[`co_m${i}_amt`]) // string화
                            if (Object(oData)[`co_m${i}_amt`].includes(',')) { //,제거
                                Object(oData)[`co_m${i}_amt`] = Object(oData)[`co_m${i}_amt`].replaceAll(',', "")
                            }
                            //소숫점 다음이 없을 경우 처리
                            if (Object(oData)[`co_m${i}_amt`].includes('.')) {
                                let aSplit = Object(oData)[`co_m${i}_amt`].split('.')
                                if (aSplit[1].length === 0) {
                                    Object(oData)[`co_m${i}_amt`] = Object(oData)[`co_m${i}_amt`] + "00"
                                }
                            }
                        }
                        aCreate.push(oData)
                    } else if (oData.state === "Warning") {
                        delete oData.state
                        for (let i = 1; i < 13; i++) {
                            delete Object(oData)[`co_m${i}_amt_base`]
                        }
                        aDelete.push(oData)
                    } else if (oData.state === "Error") {
                        delete oData.state
                        for (let i = 1; i < 13; i++) {
                            delete Object(oData)[`co_m${i}_amt_base`]
                            Object(oData)[`co_m${i}_amt`] = String(Object(oData)[`co_m${i}_amt`])
                            if (Object(oData)[`co_m${i}_amt`].includes(',')) { // string화
                                Object(oData)[`co_m${i}_amt`] = Object(oData)[`co_m${i}_amt`].replaceAll(',', "")
                            }
                            //소숫점 다음이 없을 경우 처리
                            if (Object(oData)[`co_m${i}_amt`].includes('.')) {
                                let aSplit = Object(oData)[`co_m${i}_amt`].split('.')
                                if (aSplit[1].length === 0) {
                                    Object(oData)[`co_m${i}_amt`] = Object(oData)[`co_m${i}_amt`] + "00"
                                }
                            }
                        }
                        aUpdate.push(oData)
                    }
                })
                let oModel = await this.getOwnerComponent().getModel("sga")

                // 삭제 실행
                // 바인딩 context delete
                let fSuccess = true;
                if (aDelete.length > 0) {
                    await deleteRequest(aDelete).catch((oError) => {
                        MessageToast.show("저장에 실패하였습니다.");
                        oModel.resetChanges();
                        console.error(oError)
                        fSuccess = false
                        return;
                    })
                    await this._Search();

                    async function deleteRequest(aDeleteData) {
                        let deletePromises = aDeleteData.map(async (oData) => {
                            let oContext = oModel.bindContext(`/if_expense_co(ver='${oData.ver}',seq='${oData.seq}',year='${oData.year}',month='${oData.month}',ccorg_cd='${oData.ccorg_cd}',gl_account='${oData.gl_account}')`, undefined, {
                                $$updateGroupId : "insertList"
                            })
                            let oRequest = await oContext.getBoundContext();
                            await oRequest.requestObject()
                            await oRequest.delete()
                        });
                        // await Promise.all(deletePromises)
                    }
                }

                if (!fSuccess) return;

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

                //바인딩 context update
                if (aUpdate.length > 0) {
                    aUpdate.forEach(async (oData) => {
                        let oContext = await oModel.bindContext(`/if_expense_co(ver='${oData.ver}',seq='${oData.seq}',year='${oData.year}',month='${oData.month}',ccorg_cd='${oData.ccorg_cd}',gl_account='${oData.gl_account}')`, undefined, {
                            $$updateGroupId: "insertList"
                        })
                        let oRequest = await oContext.getBoundContext();
                        for (let i = 1; i < 13; i++) { //데이터 수정
                            oRequest.setProperty(`co_m${i}_amt`, Object(oData)[`co_m${i}_amt`]);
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
                    let oIfBinding = oIfModel.bindContext(`/execute_expense_co_batch(year='${oAccpetYM.year}',month='${oAccpetYM.month}')`);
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
                    let bConfirm = await Module.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 취소하시겠습니까?', '취소 확인');
                    if (!bConfirm) return;
                }
                this._Search();
            }
        },

        onAfterRendering: function () {
            // 0인 데이터를 눌렀을때 빈칸이 되게 해서 사용자 편의성 향상
            this.getView().$().on("click", "input", function (oEvent) {
                if ($(oEvent.target).attr("id").includes("orgId")) { return; }
                if ($(oEvent.target).attr("id").includes("GlSelect")) { return; }
                if ($(oEvent.target).attr("id").includes("searchMonthYear")) { return; }
                let value = oEvent.target.value;
                if (Number(value) === 0) {
                    oEvent.target.value = "";
                }
            })

            // 데이터 없이 빈칸으로 다른 곳을 갈때, 0으로 인식
            this.getView().$().on("focusout", "input", function (oEvent) {
                if ($(oEvent.target).attr("id").includes("orgId")) { return; }
                if ($(oEvent.target).attr("id").includes("GlSelect")) { return; }
                if ($(oEvent.target).attr("id").includes("searchMonthYear")) { return; }
                if ($(oEvent.target).attr("id").includes("ccorg_cd")) { return; }
                if ($(oEvent.target).attr("id").includes("gl_account")) { return; }
                let value = oEvent.target.value;
                if (value === '' || Number(value) === 0) {
                    oEvent.target.value = "0";
                }
            })
        },

        onChange: async function (oEvent) {
            //컬럼 값
            let column = oEvent.getSource().getBinding("value")?.sPath

            //행 데이터
            let oData = oEvent.getSource().getParent().getParent().oBindingContexts.expenseCoModel.getObject();
            //데이터 소스
            let oSource = oEvent.getSource()
            oSource.attachBrowserEvent("focusout", function () {
                oSource.setValueState(coreLib.ValueState.None);
            }.bind(this));

            if (column?.includes("_amt")) {
                //데이터 형식 변경                 
                let sResult = oEvent.getParameter('value')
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
                        sResult = sResult.slice(0, (cursorLocation - 1)) + sResult.slice(cursorLocation)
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
                        sResult = sResult.slice(0, (cursorLocation - 1)) + sResult.slice(cursorLocation)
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

                if (oData.state !== "Information" && oData.state !== "Warning") {
                    oData.state = "None"
                    for (let i = 1; i < 13; i++) {
                        if (Number(Object(oData)[`co_m${i}_amt`]) !== Number(Object(oData)[`co_m${i}_amt_base`])) {
                            oData.state = "Error"
                        }
                    }
                }
            }
            // 행추가 혹은 삭제가 아닐 경우 작동
            if (oData.state !== "Information" && oData.state !== "Warning") {
            } else if (oData.state === "Information") {
                oData.seq = "" //초기화
                this.getView().getModel("uiModel").setProperty("/saveAble", false)
                // 중복 entity 데이터 회피용
                let aAllData = this.getView().getModel("expenseCoModel").getData();
                if (oData.ccorg_cd && oData.gl_account) {
                    let aFindTarget = aAllData.filter((oAllData) => oData.ccorg_cd === oAllData.ccorg_cd && oData.gl_account === oAllData.gl_account)
                    if (aFindTarget.length > 2) {//데이터 중복 3개 이상
                        // seq가장 끝 번호 찾기
                        let oTargetData = aAllData.filter((oAllData) => !!oAllData.seq || oAllData.seq === 0).reduce((a, b) => {
                            return (a.seq > b.seq) ? a : b
                        })
                        //seq 부여
                        aAllData.find((oAllData) => oAllData.state === 'Information' && !oAllData.seq).seq = oTargetData?.seq + 1
                    } else if (aFindTarget.length === 2) {// 데이터 중복 2개짜리
                        // seq 가지고 있는
                        let oTargetData = aAllData.filter((oAllData) => !!oAllData.seq || oAllData.seq === 0)
                        //seq 부여
                        aAllData.find((oAllData) => oAllData.state === 'Information' && !oAllData.seq ).seq = oTargetData[0]?.seq + 1
                    } else {
                        aFindTarget[0].seq = 0
                    }
                }

                //중계정 추가 로직
                if (!!oData.gl_account) {
                    switch (oData.gl_account) {
                        case '900000':
                            oData.commitment_item = 'C900000'
                            this.getView().getModel("expenseCoModel").refresh(true)
                            break;
                        case '702202':
                            oData.commitment_item = 'C701101'
                            this.getView().getModel("expenseCoModel").refresh(true)
                            break;
                        case '702201':
                            oData.commitment_item = 'C701101'
                            this.getView().getModel("expenseCoModel").refresh(true)
                            break;
                        default:
                            MessageToast.show("해당하는 코드가 없습니다. 관리자에게 문의해주시기 바랍니다.");
                    }

                }
                
                await this.getView().getModel("expenseCoModel").refresh(true)
                this._checkValidation();
            }
        },

        /**
         * 유효성 검사
         */
        _checkValidation: function () {
        // 신규 데이터의 요구 데이터 확인하여 버튼 활성화
            let bFlag = true;
            let aAllData = this.getView().getModel("expenseCoModel").getData();
            aAllData.forEach((oAllData) => {
                if (!oAllData.ccorg_cd || !oAllData.gl_account) {//데이터 비어있는지 확인
                    bFlag = false;
                }
            })
            this.getView().getModel("uiModel").setProperty("/saveAble", bFlag)
        },

        /**
         * 행 삭제 이벤트
         * @param {*} oEvent 
         * @returns 
         */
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
                        // 행추가이벤트를 통해 추가된 이벤트
                        oModel.getData().splice(iSelectIndex - i, 1)
                        // 행자체를 삭제
                        i++
                    } else {
                        // 일반데이터 삭제 요청을 보내기 위한 state 지정
                        oModel.getData()[iSelectIndex - i].state = "Warning"
                    }

                })

                await oModel.refresh(true)                
                this._checkValidation();
                this.getView().getModel("searchModel").setProperty("/count", oModel.getData().length);
            }

            
            this.getView().getModel("uiModel").setProperty("/deleteSet", false)
        },

        /**
         * 변경 초기화 이벤트
         * @param {*} oEvent 
         */
        onResetData: async function (oEvent) {
            let iIndex = oEvent.getSource().getParent().getParent().getIndex()
            let oModel = this.getView().getModel("expenseCoModel")
            let oData = oModel.getData()[iIndex]
            // 데이터 읽어올때 지정해놓은 base 데이터로 되돌리는 로직
            for (let i = 1; i < 13; i++) {
                Object(oData)[`co_m${i}_amt`] = Object(oData)[`co_m${i}_amt_base`]
            }
            // state 초기화
            oData.state = "None"
            oModel.refresh(true);
        },

        /**
         * 행추가 이벤트
         */
        onAdd: async function () {
            let oModel = await this.getView().getModel("expenseCoModel")
            let oYearMonth = this.getView().getModel("searchModel").getProperty("/yearMonth")
            let sVer = this.getView().getModel("searchModel").getProperty("/ver")
            let oMonth = String(oYearMonth.getMonth() + 1).padStart(2, "0")

            //행에 추가할 데이터 
            let oData = {
                'ver': sVer,
                'state': "Information",
                'year': String(oYearMonth.getFullYear()),
                'month': oMonth,
                'seq': ''
            }

            for (let i = 1; i < 13; i++) {
                Object(oData)[`co_m${i}_amt`] = 0;
            }

            oModel.getData().push(oData)
            oModel.refresh(true)

            this.getView().getModel("searchModel").setProperty("/count", oModel.getData().length);
            this.byId("addTargetTable").setFirstVisibleRow(oModel.getData().length - 1);
            this.getView().getModel("uiModel").setProperty("/saveAble", false)

        },
        
        /**
         * 포멧터
         * @param {*} iValue 
         * @param {String} sType 
         * @returns 
         */
        onExcelFormatPerformance: function (iValue, sType) {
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
            let aText = []

            if (iCreate > 0 || iUpdate > 0 || iDelete > 0) {
                sBaseText += "("
            } else {
                sBaseText += " 기존데이터와 동일합니다."
            }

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
         * @param {String} sFlag 
         */
        onRowSelect: function (oEvent, sFlag) {
            let iSelected = oEvent.getSource().getSelectedIndices().length
            let oUiModel = this.getView().getModel("uiModel")

            if(sFlag === 'exportSelect'){
                if (iSelected > 0) {
                    oUiModel.setProperty("/excelExport", true)
                } else {
                    oUiModel.setProperty("/excelExport", false)
                }
            } else {
                if (iSelected > 0) {
                    oUiModel.setProperty("/deleteRowAble", true)
                } else {
                    oUiModel.setProperty("/deleteRowAble", false)
                }
            }
            

        },
        /**
         * 코스트센터 suggestion 선택 이벤트
         * @param {*} oEvent 
         */
        onSuggestionItemSelected: function (oEvent) {
            let oInput = (oEvent.getSource());

            // 선택한 suggestionRow의 정보
            let oSelectedRow = oEvent.getParameters()["selectedRow"];
            let oBindingContext = oSelectedRow.getBindingContext("orgModel");
            let oBindingObject = oBindingContext.getObject();

            // parts에 바인딩된 path로 헤더옵션 (1,2) 구분
            let aBindings = oInput.getBinding("value");

            // 아이템 이름 (카테고리)로 텍스트 설정
            oInput.setValue(`${oBindingObject.org_ccorg_cd}`);
            oInput.setValueState(coreLib.ValueState.None);
            oInput.closeSuggestions()

        },

        //코스트센터코드 
        onCheckSuggestionMatch: function (inputValue, suggestionRows) {
            this.getView().getModel("uiModel").setProperty("/saveAble", false)
            let sValueState = "None";
            if (!inputValue) {
                return sValueState
            }
            //suggestion 과 동일한 값인 경우에는 true
            const match = suggestionRows?.some(row =>
                row.org_ccorg_cd === inputValue
            )

            //suggestion 과 동일한 값이 아닌 경우 valuestate Error
            if (!match) {
                sValueState = "Error"
            } else {
                this._checkValidation();
            }

            return sValueState
        },
    });
});