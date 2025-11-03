sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/m/MessageToast",
    "sap/ui/core/Fragment",
], (Controller, JSONModel, Modules, MessageToast, Fragment) => {
    "use strict";

    return Controller.extend("bix.master.projectorg.controller.ProjectOrg", {
        /**
         * @type {Number} 화면에 꽉 찬 테이블의 row 갯수
         */
        _iColumnCount: 15,
        onInit() {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteProjectOrg");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        onMyRoutePatternMatched: async function (oEvent) {
            Modules.setIconTab(oEvent); // hash 값 , 새로고침 시 메뉴, 사이드메뉴 select 모듈함수
            // 초기 모델 설정
            await this._setModel();

        },
        _setModel: async function () {
            const oModel = this.getOwnerComponent().getModel("cm");
            let oCondition = [
                { key: '', text: '전체' },
                { key: 'S', text: 'Service조직 = Biz조직인 경우' },
                { key: 'N', text: 'Service조직 / Biz조직 중 하나라도 비어있는 경우' },
                { key: 'D', text: 'Biz조직에 Service조직이 들어있는 경우' }
            ]
            this.getView().setModel(new JSONModel(oCondition), "conditionModel");
            this.getView().setModel(new JSONModel({
                prj_nm: "",
                prj_no: "",
                tag: "C",
                search_condition: ""
            }), "searchModel");

            let aVersion = await Modules.getBindListData(oModel, "/Version");
            let aVersionData = aVersion.filter(ver => ['C', 'P', 'Y'].includes(ver.tag)).map(ver => ({ year: ver.year, month: ver.month, tag: ver.tag }))

            aVersionData.sort((a, b) => {
                if (a.year !== b.year) {
                    return a.year - b.year
                }
                return a.month - b.month
            })
            this.getView().setModel(new JSONModel(aVersionData), "dateModel");
            this.onSetModel();
        },
        onSetModel: async function () {
            this.getView().setBusy(true);
            let oTable = this.byId("projectOrgTable");
            let oSearchData = this.getView().getModel("searchModel").getData();
            let sTag = oSearchData.tag
            let oDate = this.getView().getModel("dateModel").getData().find(data => data.tag === sTag)

            // 파라미터
            let sBindingPath = `/get_project_org(year='${oDate.year}',month='${oDate.month}')`
            const oPlModel = this.getOwnerComponent().getModel("pl");

            let aPl = await Modules.getBindListData(oPlModel, sBindingPath);
            this.getView().setModel(new JSONModel(aPl), "prjModel");
            //
            let aPlData = aPl.filter(data => data.year === oDate.year && data.month === oDate.month)

            oTable.setModel(new JSONModel(aPlData), 'prj')
            // 테이블 로우 셋팅
            this._setVisibleRowCount(aPlData);

            Modules.resetTableScroll(oTable);
            // 세로스크롤 초기화
            oTable.setFirstVisibleRow(0)

            this.getView().setBusy(false);
        },

        onFormatValue: function (iValue1) {
            return Modules.valueFormat('', iValue1, '', 'tooltip')
        },

        onSearch: async function (oEvent, sFlag) {
            this.getView().setBusy(true);

            if (sFlag === "refresh") {
                this.getView().setModel(new JSONModel({
                    prj_nm: "",
                    prj_no: "",
                    tag: "C",
                    search_condition: ""
                }), "searchModel");
                this.onSearch('', 'search')
                MessageToast.show("검색조건이 초기화되었습니다.")
            } else {

                let oTable = this.byId('projectOrgTable');
                let oData = oTable.getModel('prjModel').getData()
                let oSearchData = this.getView().getModel("searchModel").getData();
                let sTag = oSearchData.tag
                let oDateData = this.getView().getModel("dateModel").getData().find(data => data.tag === sTag)

                let aValue = oData.filter(data => data.year === oDateData.year && data.month === oDateData.month)

                // 프로젝트 번호로 검색
                if (oSearchData.prj_no) {
                    aValue = aValue.filter(data => !!data.prj_no && data.prj_no.toLowerCase().includes(oSearchData.prj_no.toLowerCase()))
                }
                //프로젝트 명
                if (oSearchData.prj_nm) {
                    aValue = aValue.filter(data => !!data.prj_nm && data.prj_nm.toLowerCase().includes(oSearchData.prj_nm.toLowerCase()))
                }
                //조건
                if (oSearchData.search_condition) {
                    aValue = aValue.filter(data => !!data.search_condition && data.search_condition === oSearchData.search_condition)
                }
                oTable.setModel(new JSONModel(aValue), 'prj')

                // 테이블 로우 셋팅
                this._setVisibleRowCount(aValue);

                Modules.resetTableScroll(oTable)
                // 세로스크롤 초기화
                oTable.setFirstVisibleRow(0)

                MessageToast.show("검색이 완료되었습니다.")
            }
            this.getView().setBusy(false);
        },

        onOpenExcelExport: async function () {
            let aExcelList = [];
            let aDateData = this.getView().getModel("dateModel").getData();

            let oTable = this.byId('projectOrgTable');
            let oData = oTable.getModel('prjModel').getData()

            for (let oDate of aDateData) {
                let aValue = oData.filter(data => data.year === oDate.year && data.month === oDate.month)
                aExcelList.push({
                    tag: oDate.tag,
                    year: oDate.year,
                    month: oDate.month,
                    count: aValue.length
                })
            }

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
            } 1
            this._excelDownloadDialog.open();

            let sExcelExportTableId = Fragment.createId("excelDownloadDialog", "excelExportSelect");
            let oExcelExportTable = this.byId(sExcelExportTableId);

            Modules.setVisibleRowCount(oExcelExportTable, aExcelList.length);
            oExcelExportTable.clearSelection();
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
            if (aSelectedTable.length === 0) {                
                MessageToast.show("선택된 항목이 없습니다. ")
                return
            }
            let aList = this.getView().getModel("excelList").getData()
            let sFileName = "";

            let oTable = this.byId('projectOrgTable');
            let oData = oTable.getModel('prjModel').getData()

            let aKeys = Object.keys(oData[0]);
            let aColumns = oTable.getColumns();
            let aHeader = []

            aColumns.forEach((oCol) => {
                let sLabel = oCol.getLabel().getText();
                let sKey = ""
                if (oCol.getTemplate().getBindingInfo("text")?.parts?.length) {
                    sKey = oCol.getTemplate().getBindingInfo("text").parts[0].path
                } else if (oCol.getTemplate().getBindingInfo("value")?.parts?.length) {
                    sKey = oCol.getTemplate().getBindingInfo("value").parts[0].path
                } else if (oCol.getTemplate().getBindingInfo("selected")?.parts?.length) {
                    sKey = oCol.getTemplate().getBindingInfo("selected").parts[0].path
                }
                aHeader.push({
                    header: sLabel,
                    key: sKey,
                    width: 15
                })
            })

            let workbook = new ExcelJS.Workbook();
            let worksheet = workbook.addWorksheet("sheet");
            worksheet.columns = aHeader;

            for (const oSelected of aSelectedTable) {
                let oSelectedData = aList[oSelected]
                if (oSelectedData.tag === "Y") {
                    sFileName += "_" + oSelectedData.year + "년"
                } else {
                    sFileName += "_" + oSelectedData.year + "년" + oSelectedData.month + "월"
                }
                let aFilterd = oData.filter((row) => row.year === oSelectedData.year && row.month === oSelectedData.month);
                worksheet.addRows(aFilterd)
            }
            workbook.xlsx.writeBuffer().then((buffer) => {
                let blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
                let link = document.createElement("a");
                link.href = URL.createObjectURL(blob);
                link.download = `프로젝트_조직정보${sFileName}.xlsx`;
                link.click();
            });
            this._excelDownloadDialog.close();

        },
        /**
         * 
         * @param {Array} aData 
         */
        _setVisibleRowCount: function (aData) {
            let oTable = this.byId("projectOrgTable");
            Modules.setVisibleRowCount(oTable, aData.length, this, "_iColumnCount");
        },
    });
});