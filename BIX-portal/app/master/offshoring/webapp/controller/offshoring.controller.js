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
  ], (Controller, JSONModel, OrgSingleSelect, MessageToast, Filter, FilterOperator, Module, Label, Text, Column, VBox,Input,MessageBox,coreLib) => {
    "use strict";
  
    return Controller.extend("bix.master.offshoring.controller.offshoring", {
        // Information: 추가, Warning: 삭제, Error: 변경, None : 일반
        _monthlyValue: [{name:"MM",col:"mm_m"},{name:"OI효과",col:"oi_m"}],
        _requiredCol: ["year","month", "rodr_ccorg_cd", "sale_ccorg_cd"],
        _changableCol: ["division"],
        onInit() {
            this._tableColSetting();
            const myRoute = this.getOwnerComponent().getRouter().getRoute("Routeoffshoring");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        onMyRoutePatternMatched: function () {
            this.byId("addTargetTable").setBusy(true);

            this._setModel(); //초기 모델 셋팅
        },
        _tableColSetting: function () {
            let oTable = this.byId("addTargetTable");

            this._monthlyValue.forEach((oVal) => {
                for(let i=1; i<13; i++) {
                    let oColumn = new Column({
                        multiLabels: [
                            new Label({ text: oVal.name, width:"100%", textAlign: "Center", wrapping: true,}),
                            new Label({ text: `${i}월`, width:"100%", textAlign: "Center", wrapping: true, 
                                customData: new sap.ui.core.CustomData({
                                    key : "line",
                                    value : (i < 12).toString(),
                                    writeToDom: true
                                })}),
                        ],
                        template: new VBox({
                            items: [
                                new Text({
                                    text: {
                                        path:`expenseCoModel>${oVal.col}${i}_amt`
                                    },
                                    tooltip: {
                                        path:`expenseCoModel>${oVal.col}${i}_amt`
                                    },
                                    wrapping: false,
                                    width: "100%",
                                    visible: "{= !${UiModel>/edit}}",
                                    textAlign: "End" }),
                                new Input({
                                    liveChange: this.onChange.bind(this),
                                    value:`{expenseCoModel>${oVal.col}${i}_amt}`,
                                    visible:"{= ${UiModel>/edit}}",
                                    textAlign:"End",
                                    width:"100%",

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
                    // 변경가능컬럼 추가설정
                    this._changableCol.push(`${oVal.col}${i}_amt`);
                }
            })
        },
        /**
         * GL 계정 셋팅
         * 검색창 모델
         */
        _setModel: async function () {
            this.getView().setModel(new JSONModel(), "searchModel"); // 검색 초기모델
            this.getView().setModel(new JSONModel({ edit: false, able: true, deleteSet: false, deleteAble: true, deleteRowAble:false }), "UiModel"); // Ui 초기모델                      
            await this._dateSetting(); // 날짜 제한 셋팅
            await this._orgSetting(); // 유효성 검사를 위한 셋팅
            
            this._tableSetting();
        },

        _orgSetting: async function(){
             let oModel = this.getView().getModel("cm");
            let aFilter = new Filter("org_tag", FilterOperator.EQ, 'C')
            let aData = await Module.getBindListData(oModel, "/org_full_level", null, null, aFilter, {$select:'org_ccorg_cd,lv3_ccorg_cd'})         
            this.getView().setModel(new JSONModel(aData), "orgModel");
        },

        onSearch: async function (){
            //수정중일경우 검색할시
            let bEditFlag = this.getView().getModel("UiModel").getProperty("/edit")
            if(bEditFlag){
                    let bConfirm = await Module.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 검색하시겠습니까?', '검색');                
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
            this.getView().getModel("UiModel").setProperty("/saveAble", true)
        },
        // 테이블 데이터 연결
        _tableSetting: async function () {
            this.byId("addTargetTable").setBusy(true);
            this.byId("addTargetTable").setFirstVisibleRow(0); //첫 행으로 움직임
            let aTableData = await this._tableDataRequest();
            aTableData.forEach(oTableData => {
                oTableData.division = oTableData.division === 1 ? true : false
                oTableData.state = "None"
                if(oTableData.rodr_ccorg_cd === "deselect") oTableData.rodr_ccorg_cd = ""
                if(oTableData.sale_ccorg_cd === "deselect") oTableData.sale_ccorg_cd = ""
                this._changableCol.forEach((sCCol) => {
                    if (sCCol.includes("_amt")) {
                        Object(oTableData)[`${sCCol}_base`] = Module.valueFormat('delExpense', Object(oTableData)[`${sCCol}`])
                        Object(oTableData)[`${sCCol}`] = Module.valueFormat('delExpense', Object(oTableData)[`${sCCol}`])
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
                let iMonth = oSearchData.yearMonth.getMonth() + 1;
                if(oSearchData.yearMonth.getFullYear() === new Date().getFullYear()-1){
                    iMonth = 13;
                }

                dateFilter = new Filter({
                    filters: [
                        new Filter("year", FilterOperator.EQ, `${oSearchData.yearMonth.getFullYear()}`),
                        new Filter("month", FilterOperator.EQ, `${String(iMonth).padStart(2, "0")}`),
                    ],
                    and: true
                })

                totalFilter.push(dateFilter)
            }

            let andFilter = new Filter({
                filters: totalFilter,
                and: true
            })
           

            let aTableData = await this._getData("pl", "/if_offshoring", andFilter, null)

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
            let dMinDate = new Date(oFindData.year - 1, 11) // 데이터 전년도의 1월

            this.byId("searchMonthYear").setMaxDate(dMaxDate)
            this.byId("searchMonthYear").setMinDate(dMinDate)
            this.getView().getModel("searchModel").setProperty("/ver", oFindData.ver)
            this.getView().getModel("searchModel").setProperty("/yearMonth", new Date(oFindData.year, oFindData.month - 1))
            this.getView().getModel("UiModel").setProperty("/acceptYMTable", new Date(oFindData.year, oFindData.month - 1))
            this.getView().getModel("UiModel").setProperty("/thisMonth", new Date(dMaxDate.getFullYear(), dMaxDate.getMonth()-1).getMonth()+1)
            this.getView().getModel("UiModel").setProperty("/nextMonth", new Date(dMaxDate.getFullYear(), dMaxDate.getMonth()).getMonth()+1)
            this.getView().getModel("UiModel").setProperty("/thisYear", dMaxDate.getFullYear())
            
        },


        /**
         * 데이터 불러오기
         * @param {String} sUrl 
         * @returns 
         */
        _getData: async function (sModel, sUrl, filter) {
            let oModel = this.getOwnerComponent().getModel(sModel); //manifest의 모델 바인딩
            let aContexts = await oModel.bindList(sUrl,null,null,filter).requestContexts(0, 1000);
            let aData = await Promise.all(aContexts.map(oContext => oContext.requestObject())); // 요청한 데이터 배열 데이터로 변환
            return aData;
        },

        /**
         * 매출조직명 Dialog Open
         * @param {Event} oEvent 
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
        
        onOpenExcelExport: async function (){
            let aDateData = await this._getData("cm", "/Version") // cm Model path Version
            let oFindData = aDateData.find((oDate) => oDate.tag === 'C')
            let aExcelList = await this._getData("pl", `/get_if_offshoring(year='${oFindData.year}',month='${oFindData.month}')`)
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
            this.getView().getModel("UiModel").setProperty("/excelExport", false)


            this._excelDownloadDialog.open();
        },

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
            

            for(const oSelected of aSelectedTable) {
                let oData = aList[oSelected]
                aTableData = aTableData.concat(oData.value)                                

                //파일 이름 제조 로직
                if(!aYear[0]){
                    aYear.push(oData.name.split('년')[0])
                } else {
                    if(aYear[0] !== oData.name.split('년')[0]){
                        if(!aYear[1]){
                            aYear.push(oData.name.split('년')[0])
                        }                        
                    }
                }               

                aMonth.push(oData.name.split('년')[1].split('월')[0].replace(" ", ""))

            }

            aTableData.forEach((oData) => {
                if(oData.rodr_ccorg_cd === "deselect") oData.rodr_ccorg_cd = ""
                if(oData.sale_ccorg_cd === "deselect") oData.sale_ccorg_cd = ""
            }
            )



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
                let aColumns = ['회계연도', '마감월', '수주조직코드', '매출조직코드','구분'];
                // 월 추가
                let aBindingKeys = [...this._requiredCol,...this._changableCol]
                let aWidth = [8.6, 8.6, 18, 18, 18]
                this._monthlyValue.forEach((oVal) => {
                    for (let i=1;  i<13; i++) {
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

                aBindingModel.forEach(function (oContext) {
                    let oExcelRow = [];
                    //내용 추가
                    aBindingKeys.forEach((sBindingKeys) => {
                        if (sBindingKeys.includes("amt")) {
                            oExcelRow.push(oContext[sBindingKeys])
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
                // A~F 가운데 정렬 1~4
                // G~R 뒤에 붙이기 5~마지막
                for (let i = 1; i < aHeader.length + 1; i++) {
                    if (i < 6) {
                        worksheet.getColumn(numberToColumn(i)).eachCell(cell => {
                            cell.alignment = { horizontal: 'center', vertical: 'middle' }
                        })
                    } else if(i<18){
                        worksheet.getColumn(numberToColumn(i)).eachCell(cell => {
                            cell.alignment = { horizontal: 'right', vertical: 'middle' }
                        })
                        worksheet.getColumn(numberToColumn(i)).numFmt = `#,##0.0;-#,##0.0`;
                    } else {
                        worksheet.getColumn(numberToColumn(i)).eachCell(cell => {
                            cell.alignment = { horizontal: 'right', vertical: 'middle' }
                        })
                        worksheet.getColumn(numberToColumn(i)).numFmt = `#,##0.00;-#,##0.00`;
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
                    link.download = `offshoring_${sFileName}.xlsx`;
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
                    let aHeaderKey = Object.keys(workbook.Sheets[Object.keys(workbook.Sheets)[0]]).filter((sKey) => !sKey.startsWith("!") && sKey.replace(/[^0-9]/g,"") === "1");

                    let aAlpha = aHeaderKey.map((oHeader) => oHeader.replace(/[^A-Z]/g,""));
                    let aCalAlpha = this._generateExcelColumns(aAlpha.length);

                    let aHeaderName = aHeaderKey.map((sKey)=> workbook.Sheets[Object.keys(workbook.Sheets)[0]][sKey]["v"].toString().trim());
                    let aColumns = ['회계연도', '마감월', '수주조직코드', '매출조직코드','구분'];
                    this._monthlyValue.forEach((oVal) => {
                        for (let i=1;  i<13; i++) {
                            aColumns.push(`${oVal.name} ${i}월`);
                        }
                    })

                    if ((JSON.stringify(aAlpha) !== JSON.stringify(aCalAlpha)) || (JSON.stringify(aHeaderName) !== JSON.stringify(aColumns))) {
                        MessageBox.error("컬럼의 형식이 맞지 않습니다.", {
                            title: "엑셀 형식 오류"
                        });
                        return;
                    }
                    let SheetName = workbook.SheetNames[0]

                    workbook.SheetNames.forEach(
                        async function (sheetName) {
                        if(sheetName !== workbook.SheetNames[0]) return;

                        let aExcelData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
                            header: [...this._requiredCol,...this._changableCol],
                            range: 1
                        });

                        let regex = /[^a-zA-Z0-9]/g;

                        // 데이터 체크
                        for(let i = 0; i<aExcelData.length; i++){

                            aExcelData[i].rodr_ccorg_cd = aExcelData[i].rodr_ccorg_cd?.trim()
                            aExcelData[i].sale_ccorg_cd = aExcelData[i].sale_ccorg_cd?.trim()

                            if(!!aExcelData[i].rodr_ccorg_cd && !!aExcelData[i].sale_ccorg_cd){
                                MessageBox.error("조직코드는 한 종류만 사용 가능합니다.", {title: "엑셀 형식 오류"});
                                return;
                            }


                            if(aExcelData[i].rodr_ccorg_cd?.length > 6 || aExcelData[i].sale_ccorg_cd?.length > 6 || regex.test(aExcelData[i].rodr_ccorg_cd) || regex.test(aExcelData[i].sale_ccorg_cd)){
                                MessageBox.error("잘못된 조직코드가 존재합니다.", {title: "엑셀 형식 오류"});
                                return;
                            }

                            if(aExcelData[i].rodr_ccorg_cd === "" || aExcelData[i].rodr_ccorg_cd === undefined || aExcelData[i].rodr_ccorg_cd === null) aExcelData[i].rodr_ccorg_cd = "deselect"
                            if(aExcelData[i].sale_ccorg_cd === "" || aExcelData[i].sale_ccorg_cd === undefined || aExcelData[i].sale_ccorg_cd === null) aExcelData[i].sale_ccorg_cd = "deselect"
                     
                            if(aExcelData[i].rodr_ccorg_cd === "deselect" && aExcelData[i].sale_ccorg_cd === "deselect"){
                                MessageBox.error("조직코드가 비어있는 데이터가 존재합니다.", {title: "엑셀 형식 오류"});
                                return;
                            }
                            
                            if((aExcelData[i].division === "" || aExcelData[i].division === undefined || aExcelData[i].division === null) || !["확보","미확보"].includes(aExcelData[i].division.trim())){
                                MessageBox.error("구분은 확보/미확보 중에 입력 가능 합니다", {title: "엑셀 형식 오류"});
                                return;
                            }
                            
                            
                            let aFilterData = aExcelData.filter((oExcelData)=>{
                                if( oExcelData.rodr_ccorg_cd?.trim() === aExcelData[i].rodr_ccorg_cd &&
                                    oExcelData.sale_ccorg_cd?.trim() === aExcelData[i].sale_ccorg_cd &&
                                    oExcelData.division?.trim() === aExcelData[i].division
                                ) return oExcelData
                            })

                            if(aFilterData.length > 1){
                                MessageBox.error("중복된 데이터가 존재합니다.", {title: "엑셀 형식 오류"});
                                return;
                            }
                        }

                        // 비교 기준용 데이터 
                        let aBaseData = await this._tableDataRequest();
                        let aNewData = [];
                        let aChangeData = [];

                        // 데이터 유효성 검증
                        let flag = true;

                        //데이터 가공
                        for(let oExcelData of aExcelData){
                            //엑셀 데이터에 적용된 포멧터 해제
                            
                            for (const sCCol of this._changableCol) {
                                if (sCCol.includes("_amt")) {
                                    // 데이터가 0값일 경우에 처리('-' '' null, undefiend 상태 존재 가능 그 상황에서 음수 상황도 체크해야함)
                                    let bZeroFlag = false;                                
                                    if(Object(oExcelData)[`${sCCol}`]===undefined|| Object(oExcelData)[`${sCCol}`]===null|| Object(oExcelData)[`${sCCol}`]==='')
                                        {bZeroFlag = true;} else if(Object(oExcelData)[`${sCCol}`].includes('-')){ // - 상태로 들어오나 음수는 제외
                                        if(Object(oExcelData)[`${sCCol}`].split('-')[1] === ' '){
                                            bZeroFlag = true
                                        }
                                    }
                                    if(bZeroFlag){Object(oExcelData)[`${sCCol}`] = "0"}

                                    // 받아간 형식에 채워넣었을때 형식 변경
                                    Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`].replace("₩", "")
                                    Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`].replace("\\", "")
                                    Object(oExcelData)[`${sCCol}`] = String(Object(oExcelData)[`${sCCol}`]).replaceAll(",", "");
                                    Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`].replaceAll(' ','') //빈칸 제거 
                                    
                                    //형식 받아간것에 -형식
                                    Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`].replaceAll('(', '-')
                                    Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`].replaceAll(')', '')

                                    // 모두 공백이였을때 가공
                                    if(Object(oExcelData)[`${sCCol}`]===''){Object(oExcelData)[`${sCCol}`] = "0"}
                                    
                                    // 숫자 아닌게 있을 경우 return
                                    if(isNaN(Object(oExcelData)[`${sCCol}`])){
                                        MessageBox.error("월 수치 데이터 형식이 맞지 않습니다.", {
                                            title: "엑셀 형식 오류"
                                        });
                                        flag = false
                                        return;
                                    }

                                    // 숫자 갯수 제한
                                    let sResult = Object(oExcelData)[`${sCCol}`]
                                    let bFlag = false
                                    sResult = sResult.replaceAll(',', '')
                                    let iLength;
                                        if(sCCol.includes('mm')){
                                            iLength = 4
                                        } else {
                                            iLength = 16
                                        }
                                    if(sResult.includes('.')){
                                        let aResult = sResult.split('.')                                        
                                        if(aResult[0].length > iLength){
                                            bFlag = true
                                            }
                                        }  else {
                                            if(sResult.length > iLength) {
                                                 bFlag = true
                                            }        
                                        }
                                    if(bFlag){
                                        MessageBox.error("월 수치 데이터의 길이가 맞지 않습니다.", {
                                            title: "엑셀 형식 오류"
                                        });
                                        flag = false
                                        return;
                                    }

                                    // 소숫점 이하 자릿수 확인           
                                    if(Object(oExcelData)[`${sCCol}`].includes(`.`)){
                                        let decimalPart = Object(oExcelData)[`${sCCol}`].split(`.`)[1];
                                        if(decimalPart.length > 2){
                                            MessageBox.error("월 수치 데이터의 길이가 맞지 않습니다.", {
                                                title: "엑셀 형식 오류"
                                            });
                                            flag = false
                                            return;
                                        } 
                                        else if(decimalPart.length === 1){
                                            Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`]
                                        }
                                    } else {
                                        Object(oExcelData)[`${sCCol}`] = Object(oExcelData)[`${sCCol}`]
                                    }                      
                                } else if (sCCol === "division") {
                                    Object(oExcelData)[`${sCCol}`] = this.onFormatExcelBoolean(Object(oExcelData)[`${sCCol}`])
                                } else if (Object(oExcelData)[`${sCCol}`] === undefined){
                                    Object(oExcelData)[`${sCCol}`] = null
                                }
                            }                      

                            oExcelData.state = "Information"; //신규 데이터 
                            aNewData.push(oExcelData)
                        }

                        //삭제된 데이터도 확인
                        let aDeleteData = [];
                        aBaseData.forEach((oBaseData) =>{
                            oBaseData.state = "Warning"
                            aDeleteData.push(oBaseData)
                        })
                        

                        // 데이터 업데이트
                        let dSearchDate = this.getView().getModel("searchModel").getProperty("/yearMonth");
                        
                        if(flag){
                            for(let oExcelData of aExcelData){
                                if(oExcelData.year === String(dSearchDate.getFullYear()) && String(oExcelData.month).padStart(2, "0") === String(dSearchDate.getMonth() + 1).padStart(2, "0")){
                                    oExcelData.month = String(oExcelData.month).padStart(2, "0");
                                } else {
                                    MessageBox.error("마감년월의 형식이 맞지 않습니다.", {
                                        title: "엑셀 형식 오류"
                                    });
                                    flag = false;
                                    return;
                                }        
                            }                      
                        }
                        

                        if(!flag) return;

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
                            
                            //deselected 일시 제거
                            aNewData.forEach( (oTableData) => {
                                if(oTableData.rodr_ccorg_cd === "deselect") oTableData.rodr_ccorg_cd = ""
                                if(oTableData.sale_ccorg_cd === "deselect") oTableData.sale_ccorg_cd = ""
                                }                                
                            )
                            aDeleteData.forEach( (oTableData) => {
                                if(oTableData.rodr_ccorg_cd === "deselect") oTableData.rodr_ccorg_cd = ""
                                if(oTableData.sale_ccorg_cd === "deselect") oTableData.sale_ccorg_cd = ""
                                }                                
                            )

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
                                    this._excelTableColSetting(oTabInTable,oTabInTable.getBindingInfo("rows").model);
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
        _excelTableColSetting: function (oTable, sModel) {
            this._monthlyValue.forEach((oVal) => {
                for(let i=1; i<13; i++) {
                    let oColumn = new Column({
                        multiLabels: [
                            new Label({ text: oVal.name, width:"100%", textAlign: "Center", wrapping: true,}),
                            new Label({ text: `${i}월`, width:"100%", textAlign: "Center", wrapping: true, }),
                        ],
                        template: new Text({
                            text: {
                                parts: [
                                    {path:`${sModel}>${oVal.col}${i}_amt`},
                                    {value:'delExpense'}
                                ],
                                formatter: this.onFormatPerformance.bind(this)
                            },
                            tooltip: {
                                parts: [
                                    {path:`${sModel}>${oVal.col}${i}_amt`},
                                    {value:'delExpense'}
                                ],
                                formatter: this.onFormatPerformance.bind(this)
                            },
                            wrapping: false,
                            width: "100%",
                            textAlign: "End" }),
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
        },
        onUploadButtonChange: function(oEvent, bTable){
            let aSelected
            if (bTable) {
                aSelected = bTable.getSelectedIndices().length;
            } else {
                aSelected = oEvent.getSource().getSelectedIndices().length
            }
            if(aSelected > 0){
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
                // let aUpdateData = this.getView().getModel("excelUploadModel_update").getData()
                let aNewData = this.getView().getModel("excelUploadModel_new").getData()
                let aDeleteData = this.getView().getModel("excelUploadModel_delete").getData()

                //deselect 부활
                aNewData.forEach( (oTableData) => {
                    if(oTableData.rodr_ccorg_cd === "") oTableData.rodr_ccorg_cd = "deselect"
                    if(oTableData.sale_ccorg_cd === "") oTableData.sale_ccorg_cd = "deselect"
                    }                                
                )
           
                aDeleteData.forEach( (oTableData) => {
                    if(oTableData.rodr_ccorg_cd === "") oTableData.rodr_ccorg_cd = "deselect"
                    if(oTableData.sale_ccorg_cd === "") oTableData.sale_ccorg_cd = "deselect"
                    }                                
                )
                
                let sAddText = this._ymTextMaking(aNewData.length,null,aDeleteData.length);
                let bConfirm = await Module.messageBoxConfirm('information', sAddText+"\n실적 반영하시겠습니까?", "실적 반영");
                if (!bConfirm) return;
                this._excelUploadDialog.setBusy(true);
     
                aNewData.forEach((oData) => {
                    delete oData.state
                })

                aDeleteData.forEach((oData) => {
                    delete oData.state
                })

                let oModel = await this.getView().getModel("pl");
                            

                // 바인딩 context delete
                if (aDeleteData.length > 0) {
                    let aDeleteCut = [];
                    if(aDeleteData.length > 100){
                        let nCycle = Number((aDeleteData.length/100).toPrecision(1)) // 100단위로 싸이클 결정 120 이면 2사이클 필요 
                        for(let nC = 0; nC<nCycle+1; nC++){
                            if(nC===0){ // 첫 사이클 0~99
                                for(let i = 0; i<100; i++){
                                    aDeleteCut.push(aDeleteData[i])                                    
                                } 
                                await deleteRequest(aDeleteCut);                                
                                aDeleteCut = []; // 초기화
                            } else if (nC === nCycle){ //마지막 싸이클
                                for(let i = nC*100; i<aDeleteData.length; i++){
                                    aDeleteCut.push(aDeleteData[i])                                    
                                } 
                                await deleteRequest(aDeleteCut);
                                await this._Search();
                                aDeleteCut = []; // 초기화
                                
                            } else { //중간 싸이클
                                for(let i = nC*100; i<(nC+1)*100-1; i++){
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
                
                    
                    async function deleteRequest(aDeleteData){
                        let deletePromises = aDeleteData.map(async (oData) => {
                            let oContext = oModel.bindContext(`/if_offshoring(division='${oData.division}',year='${oData.year}',month='${oData.month}',rodr_ccorg_cd='${oData.rodr_ccorg_cd?.trim().replaceAll(" ","")}',sale_ccorg_cd='${oData.sale_ccorg_cd?.trim().replaceAll(" ","")}')`)
                            let oRequest = await oContext.getBoundContext();
                            await oRequest.requestObject()
                            await oRequest.delete()
                        });

                        await Promise.all(deletePromises).then(()=>{}).catch((oError)=>{
                            this._excelUploadDialog.setBusy(false);
                            MessageToast.show("오류가 발생했습니다.");
                            console.error(oError)
                        })
                    } 
                }

                //바인딩 context new
                if (aNewData.length > 0) {
                    aNewData.forEach(async (oNewData) => {
                        oNewData.flag = "";
                        let oListBinding = await oModel.bindList("/if_offshoring", undefined, undefined, undefined, {
                            $$updateGroupId: "addList"
                        })
                        oListBinding.create(oNewData)
                    })

                }
                
                //submitBatch
                Promise.all([
                    oModel.submitBatch("addList")
                ]).then( async () => {
                    this._excelUploadDialog.setBusy(false);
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
                    oNewModel.getData().splice(target-i, 1)
                    i++
                })
                this.getView().getModel("UiModel").setProperty("/excelUploadNewCount", oNewModel.getData().length)
                oNewModel.refresh(true)                

                let aSelectedTable3 = this._excelUploadDialog.getControlsByFieldGroupId("tabinTable").filter(oControl => oControl.isA("sap.ui.table.Table"))[1].getSelectedIndices()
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
            let sMonth = (oDate.getMonth()+1).toString().padStart(2,"0")
            return {year : sYear ,month : sMonth}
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
                
                let sAddText = this._ymTextMaking(aData.filter((oData) =>oData.state === "Information").length,
                    aData.filter((oData) =>oData.state === "Error").length,
                    aData.filter((oData) =>oData.state === "Warning").length);
                let bConfirm = await Module.messageBoxConfirm('information', sAddText+"\n실적 반영하시겠습니까?", "실적 반영");
                if (!bConfirm) return;

                // 삭제 추가 변경점 있는지 확인
                let oFindData = aData.find((oData) => oData.state!=="None")
                if(!oFindData) {
                    MessageToast.show("변경된 데이터가 없습니다.")
                    return;
                }
                
                
                // 삭제와 생성 데이터 추출
                let aDelete = [];
                let aCreate = [];
                let aUpdate = [];

                aData.forEach((oData)=>{
                    //구분 관련 true, false 1, 2로 변환
                    oData.division = oData.division === true ? 1 : 2
                    
                    if(oData.state === "Information"){
                        if(oData.rodr_ccorg_cd === "" || oData.rodr_ccorg_cd === undefined || oData.rodr_ccorg_cd === null ) oData.rodr_ccorg_cd = "deselect"
                        if(oData.sale_ccorg_cd === "" || oData.sale_ccorg_cd === undefined || oData.sale_ccorg_cd === null) oData.sale_ccorg_cd = "deselect"
                        delete oData.state


                        for (const sCCol of this._changableCol) {
                            delete Object(oData)[`${sCCol}_base`]
                            if (sCCol.includes("_amt")) {
        
                                Object(oData)[`${sCCol}`] = String(Object(oData)[`${sCCol}`]) // string화
        
                                if(Object(oData)[`${sCCol}`].includes(',')){ //,제거
                                Object(oData)[`${sCCol}`] = Object(oData)[`${sCCol}`].replaceAll(',', "")
                                }
        
                                //소숫점 다음이 없을 경우 처리
                                if(Object(oData)[`${sCCol}`].includes('.')){
                                    let aSplit = Object(oData)[`${sCCol}`].split('.')
                                    if(aSplit[1].length === 0){                                    
                                        Object(oData)[`${sCCol}`] = Object(oData)[`${sCCol}`] + "00"
                                    }
                                }

                            }
                        }
                        aCreate.push(oData)
                    } else if(oData.state === "Warning"){
                        delete oData.state
                        if(oData.rodr_ccorg_cd === "") oData.rodr_ccorg_cd = "deselect"
                        if(oData.sale_ccorg_cd === "") oData.sale_ccorg_cd = "deselect"
                        for (const sCCol of this._changableCol) {
                        delete Object(oData)[`${sCCol}_base`]                           
                        }
                        aDelete.push(oData)
                    } else if(oData.state === "Error"){
                        delete oData.state
                        if(oData.rodr_ccorg_cd === "") oData.rodr_ccorg_cd = "deselect"
                        if(oData.sale_ccorg_cd === "") oData.sale_ccorg_cd = "deselect"
                        for (const sCCol of this._changableCol) {
                            delete Object(oData)[`${sCCol}_base`]
                            if (sCCol.includes("_amt")) {
                                Object(oData)[`${sCCol}`] = String(Object(oData)[`${sCCol}`])
    
                                if(Object(oData)[`${sCCol}`].includes(',')){ // string화
                                    Object(oData)[`${sCCol}`] = Object(oData)[`${sCCol}`].replaceAll(',', "")
                                }
    
                                //소숫점 다음이 없을 경우 처리
                                if(Object(oData)[`${sCCol}`].includes('.')){
                                    let aSplit = Object(oData)[`${sCCol}`].split('.')
                                    if(aSplit[1].length === 0){                                    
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
                        if(aDelete.length > 100){
                            let nCycle = Number((aDelete.length/100).toPrecision(1)) // 100단위로 싸이클 결정 120 이면 2사이클 필요 
                            for(let nC = 0; nC<nCycle+1; nC++){
                                if(nC===0){ // 첫 사이클 0~99
                                    for(let i = 0; i<100; i++){
                                        aDeleteCut.push(aDelete[i])                                    
                                    } 
                                    await deleteRequest(aDeleteCut);                                
                                    aDeleteCut = []; // 초기화
                                } else if (nC === nCycle){ //마지막 싸이클
                                    for(let i = nC*100; i<aDelete.length; i++){
                                        aDeleteCut.push(aDelete[i])                                    
                                    } 
                                    await deleteRequest(aDeleteCut);
                                    await this._Search();
                                    aDeleteCut = []; // 초기화
                                    
                                } else { //중간 싸이클
                                    for(let i = nC*100; i<(nC+1)*100-1; i++){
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
                    
                    
                        async function deleteRequest(aDeleteData){
                            let deletePromises = aDeleteData.map(async (oData) => {
                                let oContext = oModel.bindContext(`/if_offshoring(division='${oData.division}',year='${oData.year}',month='${oData.month}',rodr_ccorg_cd='${oData.rodr_ccorg_cd?.trim().replaceAll(" ","%20")}',sale_ccorg_cd='${oData.sale_ccorg_cd?.trim().replaceAll(" ","%20")}')`)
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
                        oNewData.rodr_ccorg_cd = oNewData.rodr_ccorg_cd? oNewData.rodr_ccorg_cd.trim() : "";
                        oNewData.sale_ccorg_cd = oNewData.sale_ccorg_cd? oNewData.sale_ccorg_cd.trim() : "";
                        let oListBinding = await oModel.bindList("/if_offshoring", undefined, undefined, undefined, {
                            $$updateGroupId: "insertList"
                        })
                        oListBinding.create(oNewData)
                    })

                }

                //바인딩 context update
                if (aUpdate.length > 0) {
                    aUpdate.forEach(async (oData) => {
                        let oContext = await oModel.bindContext(`/if_offshoring(division='${oData.division}',year='${oData.year}',month='${oData.month}',rodr_ccorg_cd='${oData.rodr_ccorg_cd?.trim().replaceAll(" ","%20")}',sale_ccorg_cd='${oData.sale_ccorg_cd?.trim().replaceAll(" ","%20")}')`, undefined, {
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
                    this.getView().getModel("searchModel").setProperty("/yearMonth", new Date(sYear, sMonth-1))
                    this._Search();
                }).catch((oError) => {
                    MessageToast.show("저장에 실패하였습니다.");
                    console.error(oError)
                })
            } else if (sFlag === "cancel") {
                //변경점 있는지 확인
                let aData = this.getView().getModel("expenseCoModel").getData()
                let oFindData = aData.find((oData) => oData.state!=="None")
                if(oFindData){
                    let bConfirm = await Module.messageBoxConfirm('warning', '작성된 내용은 저장되지 않습니다. 취소하시겠습니까?', '취소 확인');
                    if (!bConfirm) return;
                }

                this._Search();

            }
        },

        onAfterRendering: function (){           
            this.getView().$().on("click", "input", function(oEvent){
                if($(oEvent.target).attr("id").includes("rodrCode")){return;}
                if($(oEvent.target).attr("id").includes("saleCode")){return;}
                if($(oEvent.target).attr("id").includes("searchMonthYear")){return;}
                // if($(oEvent.target).attr("id").includes("tier")){return;}

                let value = oEvent.target.value;


                if(Number(value) === 0){
                    oEvent.target.value = "";
                }
            })
            
            this.getView().$().on("focusout", "input", function(oEvent){
                if($(oEvent.target).attr("id").includes("rodrCode")){return;}
                if($(oEvent.target).attr("id").includes("saleCode")){return;}
                if($(oEvent.target).attr("id").includes("searchMonthYear")){return;}

                let value = oEvent.target.value;

                if(value === '' || Number(value) ===0){
                    oEvent.target.value = "0";
                }
                
            })
        },

        onChange: async function (oEvent, sType) {
            //컬럼 값
            let column = oEvent.getSource().getBinding("value")?.sPath || oEvent.getSource().getBinding("selected")?.sPath
            
            //행 데이터
            let oData = oEvent.getSource().getParent().getParent().oBindingContexts.expenseCoModel.getObject();                          

            //데이터 소스
            let oSource = oEvent.getSource()
            
            oSource.attachBrowserEvent("focusout", function () {
                if(oSource.getId().includes("rodrCode")){return;}
                if(oSource.getId().includes("saleCode")){return;}
                oSource.setValueState(coreLib.ValueState.None);
            }.bind(this));

            let sResult = oEvent.getParameter('value')
            if (this._changableCol.includes(column)) {

                if(column.includes("_amt")){
                    //데이터 형식 변경                 
                    let sLastResult = oEvent.getSource().getLastValue()                    
                    let sChangeTarget;


                    if(column.includes("mm")){
                        // .기준 앞에 4자리 뒤에 1자리 
                        sResult = sResult.replaceAll(',', '')
                        if(sResult.includes('.')){
                            let aResult = sResult.split('.')
                            if(aResult[0].length > 4){
                                sResult = sLastResult
                            }
                        }  else {
                            if(sResult.length > 4) {
                                sResult = sLastResult
                            }        
                        }
                    } else {
                        // .기준 앞에 18자리 뒤에 1자리 
                        sResult = sResult.replaceAll(',', '')
                        if(sResult.includes('.')){
                            let aResult = sResult.split('.')
                            if(aResult[0].length > 18){
                                sResult = sLastResult
                            }
                        }  else {
                            if(sResult.length > 18) {
                                sResult = sLastResult
                            }        
                        }
                    }
                    
                
                    for(let i=0; i<sResult.length; i++){
                        if(sResult[i] !== sLastResult[i]){
                            sChangeTarget = sLastResult[i]
                            break;
                        }
                    }
                
                
                    if(sResult === null || sResult === undefined || sResult === '' ) //비어있는 데이터면 0
                    { sResult = '0' }   
                    
                    if((/[^0-9\.,-]/g).test(sResult)){
                        oSource.setValueState("Error");
                        oSource.setValueStateText("숫자를 입력해주세요.");  
                    } 
                    let iBeforLength = sResult.length // 변경전 길이

                    
                    sResult = sResult.replaceAll(/[^0-9\.-]/g, "")// 숫자 . - 를 제외한 나머지 다 제거

                    sResult = minusTest(sResult) //- 맨앞에 한번만
                    
                    if(sResult.includes('-')){ //정수의 맨 앞부분 0 제거 로직
                        if(sResult.split('-')[1] !== '0' &&  sResult.split('-')[1] !== '' ){
                            sResult = offFirstZero(sResult);
                        }
                    } else {
                        sResult = offFirstZero(sResult);
                    }
                    
                    function offFirstZero (sResult){
                        if(sResult.includes('.')){ // 소숫점 포함한 경우일 경우                    
                            sResult.split('.')[0] = String(Number(sResult.split('.')[0] ))//맨 앞에 0 제거용 로직                    
                        } else {                   
                            sResult = String(Number(sResult))//맨 앞에 0 제거용 로직
                        }
                        
                        return sResult
                    }
                    
                    
                    function minusTest (sResult){
                    // -는 1번만 사용 가능하게
                        if(sResult.includes('-')){ // - 있나 없나
                            if(sResult.split('-').length > 2){ // - 2개 이상?
                                sResult = sResult.replaceAll("-", "") //전체 - 제거
                                sResult = "-" + sResult //가장 앞에 - 삽입
                            }
                            
                            if(sResult.split('-')[0].length>0){ // 중간에 - 삽입
                                sResult = sResult.replaceAll("-", "") //전체 - 제거
                            }
                        }
                        return sResult
                    }
                    
                    function maxDecimal2(sResult, column){
                    if(sResult.includes('..')){sResult = sResult.replace('..','.')}
                    let aSplit = sResult.split('.')
                    if(aSplit[0]===""){aSplit[0]='0'}

                    if(column.includes("mm")){
                        if(aSplit[1]?.length>=1 || aSplit.length > 2){ //소숫점 다음 1자리 유지 로직
                        sResult = aSplit[0]+'.'+ aSplit[1][0]
                        } else if(aSplit[1]?.length === 1){
                            sResult = aSplit[0]+'.'+ aSplit[1]
                        } else if(!aSplit[1]){
                            sResult = aSplit[0]+'.'
                        }
                    } else {
                        if (aSplit[1]?.length >= 2 || aSplit.length > 2) { //소숫점 다음 2자리 유지 로직
                            sResult = aSplit[0] + '.' + aSplit[1][0] + aSplit[1][1]
                        } else if (aSplit[1]?.length === 1) {
                            sResult = aSplit[0] + '.' + aSplit[1]
                        } else if (!aSplit[1]) {
                            sResult = aSplit[0] + '.'
                        }
                    }
                    
                    return sResult
                    }
                    
                    let oDom = oEvent.getSource().getFocusDomRef();
                        
                    let cursorLocation = Number(oDom.selectionStart) // 커서위치
                    let cursorLocation2 = Number(oDom.selectionEnd)

                    
                    if(sResult.length > 3){ //3글자 이상일 경우
                        if(sResult.includes('.')){ // 소숫점 포함한 경우일 경우 
                            sResult = maxDecimal2(sResult, column) 
                            let aSplit = sResult.split('.')
                            aSplit[0] = aSplit[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") // 3글자 마다 ,삽입 
                            
                            sResult = aSplit[0] + '.' + aSplit[1]                                           
                        } else {
                            sResult = sResult.replace(/\B(?=(\d{3})+(?!\d))/g, ",")  // 3글자 마다 ,삽입
                        }
                    } else {
                        if(sResult.includes('.')){
                            sResult = maxDecimal2(sResult, column) 
                        }
                    }
                
                    //커서 위치 기준으로 앞에 ,가 얼마나 추가되었는지에 대한 역산

                    let afterLength = sResult.length;
                    let difference = afterLength - iBeforLength
                
                    if(sChangeTarget === ','){
                        
                        if (sResult[cursorLocation+difference] === "," && sResult[cursorLocation2+difference] === ",") {
                            sResult = sResult.slice(0, (cursorLocation - 1)) + sResult.slice(cursorLocation)
                            
                            sResult = sResult.replaceAll(/[^0-9\.-]/g, "")// 숫자 . - 를 제외한 나머지 다 제거
                            
                            if(sResult.includes('.')){ // 소숫점 포함한 경우일 경우 
                                sResult = maxDecimal2(sResult, column) 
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
        
                            if(sResult.includes('.')){ // 소숫점 포함한 경우일 경우 
                                sResult = maxDecimal2(sResult, column) 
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
                    oDom.setSelectionRange(cursorLocation+difference, cursorLocation+difference)
                    
                    
                } else if (!["checkBox"].includes(sType)) {                  
                    sResult = sResult.replaceAll(" ","")
                    oEvent.getSource().setValue(sResult)
                }

                if(oData.state !== "Information" && oData.state !== "Warning"){
                    oData.state = "None"
                    for (const sCCol of this._changableCol) {                    
                        if (sCCol.includes("_amt") && Object(oData)[`${sCCol}`].replace(",","") !== Object(oData)[`${sCCol}_base`].replace(",","")) {
                            oData.state = "Error"
                        } else if (!sCCol.includes("_amt") && Object(oData)[`${sCCol}`] !== Object(oData)[`${sCCol}_base`]) {
                            oData.state = "Error"
                        }
                    }
                }

            } else if(column === "rodr_ccorg_cd" || column === "sale_ccorg_cd"){
                 // 빈칸 제거
                sResult = sResult.replaceAll(" ","")

                // 한글 제거
                sResult = sResult.replaceAll(/[^a-zA-Z0-9]/g, "")

                // 6글자 제한
                if(sResult.length > 6){
                    sResult = sResult.slice(0,6)
                }

                oEvent.getSource().setValue(sResult)
            }

            // 행추가 혹은 삭제가 아닐 경우 작동
            if (oData.state !== "Information" && oData.state !== "Warning" ) {
            } else if(oData.state === "Information"){ //행 추가
                this.getView().getModel("UiModel").setProperty("/saveAble", false)
                let aAllData = this.getView().getModel("expenseCoModel").getData();

                let bFlag = true;
                aAllData.forEach((oAllData)=>{                          
                    // 두개의 값 비어있을때 반려
                    if(oAllData.rodr_ccorg_cd.trim() === "" && oAllData.sale_ccorg_cd.trim() === ""){
                        bFlag = false
                    }

                    //두개의 값이 다 존재할때 반려
                    if(!!oAllData.rodr_ccorg_cd && !!oAllData.sale_ccorg_cd){
                        bFlag = false
                    }
                })

                this.getView().getModel("UiModel").setProperty("/saveAble", bFlag)
            }
        },
      
        onDelete: async function (oEvent) {
            let oTable = this.byId("addTargetTable")
            let oModel = this.getView().getModel("expenseCoModel")

            let aSelectedList = oTable.getSelectedIndices();

            if (aSelectedList.length === 0) {
                let bConfirm = await Module.messageBox('warning', '삭제할 행을 선택해주세요.', '행 삭제 오류');
                if (!bConfirm) return;
            } else if(aSelectedList.length>0){
                let i = 0;
                aSelectedList.forEach((iSelectIndex)=>{
                    if(oModel.getData()[iSelectIndex-i].state === "Information"){
                        oModel.getData().splice(iSelectIndex-i, 1)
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

             this.getView().getModel("UiModel").setProperty("/saveAble", bFlag)
            
            this.getView().getModel("UiModel").setProperty("/deleteSet", false)
            
        },

        onResetData: async function(oEvent){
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
                'rodr_ccorg_cd' : '',
                'sale_ccorg_cd' : '',
                'division' : false
            }

            this._monthlyValue.forEach((oVal) => {
            for (let i = 1; i < 13; i++) {
                    Object(oData)[`${oVal.col}${i}_amt`] = 0;
             }
            });
             
            oModel.getData().push(oData)

            oModel.refresh(true)
            oTable.setFirstVisibleRow(iBindingLength -1);
            this.getView().getModel("searchModel").setProperty("/count", oModel.getData().length);

            this.getView().getModel("UiModel").setProperty("/saveAble", false)
        },
        onFormatPerformance: function (iValue, sType) {
            return Module.valueFormat(sType,iValue)
        },

        _ymTextMaking: function (iCreate, iUpdate, iDelete) {
            let sAcceptYM = this.getView().getModel("UiModel").getProperty("/acceptYMTable");
            let sYear = sAcceptYM.getFullYear();
            let sMonth = sAcceptYM.getMonth()+1;
            let sBaseText = `${sYear}년 ${sMonth}월`;
            if (iCreate > 0 || iUpdate > 0 || iDelete > 0) {
                // sBaseText += "\n"      
                sBaseText += "("
            } else {
                sBaseText += " 기존데이터와 동일합니다."
            }

            if (iCreate > 0) {sBaseText += `추가 ${iCreate}건`}

            if (iCreate > 0 && iUpdate > 0) {sBaseText += `, `}

            if (iUpdate > 0) {sBaseText += `변경 ${iUpdate}건`}

            if (iDelete > 0 && iUpdate > 0) {sBaseText += `, `} else
                { if (iCreate > 0 && iDelete > 0) {sBaseText += `, `}}

            if (iDelete > 0) {sBaseText += `삭제 ${iDelete}건`}

            if (iCreate > 0 || iUpdate > 0 || iDelete > 0) {sBaseText += ")"}
            return sBaseText;
        },

        _numberToExcelColumn: function (n) {
            let result = '';
            while ( n > 0) {
                const mod = (n-1) %26;
                result = String.fromCharCode(65 + mod) + result;
                n = Math.floor((n-1)/26);
            }
            return result;
        },

        _checkExcelColumnExists: function (n, targetColumn) {
            const columns = [];
            for ( let i=1; i<=n; i++) {
                columns.push(this._numberToExcelColumn(i));
            }

            return columns.includes(targetColumn.toUpperCase());
        },

        _generateExcelColumns: function (n) {
            const list = [];
            for (let i=1; i <=n; i++) {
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
        onRowSelect2: function(oEvent){
            let iSelected = oEvent.getSource().getSelectedIndices().length

             if (iSelected > 0) {
                this.getView().getModel("UiModel").setProperty("/deleteRowAble", true)
            } else {
                this.getView().getModel("UiModel").setProperty("/deleteRowAble", false)
            }

        },

        // 수주조직코드 , 매출조직코드 유효성 검사
        checkOrgIdValueState: function (sValue, sValue2, sValue3) {

            // 조직 코드 필수
            if(sValue === "" && sValue2 === ""){
                return "Error"
            }
            
            // 조직 코드 택 1
            if(!!sValue && !!sValue2){
                return "Error"
            }

            // 중복 데이터 회피
            let aOrgData = this.getView().getModel("expenseCoModel").getData()
            let aFilterData = aOrgData.filter((oOrgData)=>{
                if( oOrgData.rodr_ccorg_cd === sValue &&
                    oOrgData.sale_ccorg_cd === sValue2 &&
                    oOrgData.division === sValue3
                ) return oOrgData

            })

            if(aFilterData.length > 1){
                return "Error"
            }

            
        },

        // 수주조직코드 , 매출조직코드 유효성 검사
        checkOrgIdValueStateText: function (sValue, sValue2, sValue3) {
            if(sValue === "" && sValue2 === ""){
                return "조직코드 둘중의 하나는 필요합니다."
            }

            if(!!sValue && !!sValue2){
                return "조직코드는 한종류만 입력해야합니다."
            }

            // 중복 데이터 회피
            let aOrgData = this.getView().getModel("expenseCoModel").getData()
            let aFilterData = aOrgData.filter((oOrgData)=>{
                if( oOrgData.rodr_ccorg_cd === sValue &&
                    oOrgData.sale_ccorg_cd === sValue2 &&
                    oOrgData.division === sValue3
                ) return oOrgData

            })

            if(aFilterData.length > 1){
                return "중복된 데이터가 존재합니다."
            }
          
        },

        // 확보 Boolean 처리
        onFormatExcelBoolean: function (sValue) {
            return sValue.trim() === "확보" ? 1 : 2;
        },

        // 확보 글씨 변환
        onFormatDivision : function (bFlag) {
            return bFlag ? "확보" : "미확보"
        }
    });
});