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
    return Controller.extend("bix.sga.labor.controller.BillingRate", {
        /**
         * 
         */
        _oOrgSingleSelectDialog: undefined,

        /**
         * 초기 실행 메소드
         */
        onInit: function () {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("BillingRate");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        /**
         * 프로젝트 목록 페이지 라우팅 시 실행 코드
         */
        onMyRoutePatternMatched: async function () {
            
            // 검색창 초기화
            this.getView().getControlsByFieldGroupId("Search").forEach(function (object) {
                if (object.getFieldGroupIds().length > 0) {
                    object.setValue?.(null);        //searchField data 비우기
                    object.setValueState("None");   //searchField 에러스타일 reset
                }
            }.bind(this));

            //component에서 yearMonth 값을 가져옴
            const oInitYearMonth = this.getOwnerComponent().getModel("initYearMonth").getData();

            // 사용자가 접근 가능한 조직 목록 반환
            const oModel = this.getOwnerComponent().getModel("cm");
            const oBatchContext = oModel.bindContext(`/get_available_org_list(...)`);
            oBatchContext.setParameter("minLevel", "hdqt");
            await oBatchContext.invoke();

            // 조직 목록을 JSONModel로 설정
            const aOrgData = oBatchContext.getBoundContext().getObject()["value"];
            this.getView().setModel(new JSONModel(aOrgData), "orgModel");

            const dNow = new Date();
            this.getView().setModel(new JSONModel({
                yearMonth: oInitYearMonth.yearMonth, // 검색 칸의 월일 지정(현재 연도, 현재 월의 전 달)
                category: "인력추정",
                orgNm: aOrgData[0].org_name, // 최상위 name
                orgId: aOrgData[0].org_id    // 최상위 id                                         
            }), "searchModel");

            // 년월의 최소, 최댓값 설정
            this.byId("searchMonthYear").setMinDate(new Date(2024, 0, 1));
            this.byId("searchMonthYear").setMaxDate(new Date(dNow.getFullYear(), dNow.getMonth() - 1, 1));

            //테이블 리스트
            let aTableList = ["table", "table2"];
            aTableList.forEach(
                function (sTableId) {
                    let oTable = this.byId(sTableId);
                    // 테이블 스크롤 초기 설정 (수직, 수평)
                    let oVerticalScroll = oTable._getScrollExtension().getVerticalScrollbar();
                    oVerticalScroll?.scrollTo(0, 0);

                    let oHorizontalScroll = oTable._getScrollExtension().getHorizontalScrollbar();
                    oHorizontalScroll?.scrollTo(0, 0);

                    // 테이블에 데이터가 없을 경우 띄우는 텍스트
                    oTable.setNoData("데이터가 없습니다.");
                }.bind(this)
            )
            this.onSearch(null, "Search", true);


            // 추정치의 테이블 컬럼 설정
            this._setTableColumn();
        },

        /**
         * 검색 및 초기화 버튼 클릭 이벤트
         * @param {Event} oEvent 
         * @param {String} sFlag 
         */
        onSearch: async function (oEvent, sFlag, bInit) {
            if (sFlag === "Search") {
                // 유효성 검사
                let isValid = this.getView().getControlsByFieldGroupId("Required").filter((object) => {
                    // 검색에 해당하는 칸이 있을 경우
                    if (object.getFieldGroupIds().includes("Search")) {
                        // 검색에 해당하는 칸에 데이터가 없을 경우
                        if (!object.getDateValue?.() && !object.getValue?.().length) {
                            // 검색 칸에 에러 셋팅
                            object.setValueState("Error");
                            // 메시지 박스 호출용 isValid 값 돌려주기
                            return true;
                            // 검색에 해당하는 칸에 데이터가 둘 다 있을 경우                                         
                        } else {
                            // 검색에서 매출 조직명에 적절한 데이터일 경우
                            if (object.getValueState() === "Error") {
                                // 메시지 박스 호출용 isValid 값 돌려주기                                                                
                                return true;
                            }
                        }
                    }
                });

                // 검색칸에 데이터가 부족하던가 부적절할 경우 메시지 박스 호출
                if (isValid.length > 0) {
                    MessageBox['warning']("필수 필드값을 확인해주세요.", {
                        title: "경고",
                    })
                    return;
                };

                await this._Search();
                if (!bInit) {
                    MessageToast.show("검색이 완료되었습니다.");
                }

            } else if (sFlag === "Refresh") {
                // 초기화 버튼 실행
                MessageToast.show("검색조건이 초기화되었습니다.");

                const oInitYearMonth = this.getOwnerComponent().getModel("initYearMonth").getData();

                // 조직 목록
                const aOrgData = this.getView().getModel("orgModel").getData();
                this.getView().setModel(new JSONModel({
                    yearMonth: oInitYearMonth.yearMonth, // 검색 칸의 월일 지정(현재 연도, 현재 월의 전 달)
                    category: "인력추정",
                    orgNm: aOrgData[0].org_name,    // 최상위 조직명
                    orgId: aOrgData[0].org_id,  // 최상위 조직ID
                }), "searchModel");

                const oHeader = this.byId("toggleContainer");
                const aBtns = oHeader.getContent();
                aBtns.forEach(b => b.setPressed(b.getText() === "인력추정"))

                this.onSearch(null, "Search", true);

                this.getView().getControlsByFieldGroupId("Search").forEach(
                    function (object) {
                        if (object.getFieldGroupIds().length > 0) {
                            object.setValueState("None");   //searchField 에러스타일 reset
                        };
                    }.bind(this)
                )
            };
        },

        _Search: async function () {
            // set Busy 설정
            let oContainer = this.byId("tableContainer")
            oContainer.setBusy(true)

            // 검색 조건
            let oSearchData = this.getView().getModel("searchModel").getData();

            // 검색 관련 조건 분기 처리(년월과 orgId 없을 경우)
            if (!oSearchData.yearMonth || !oSearchData.orgNm) {
                this.getView().setModel(new JSONModel([]), "brTableModel")
                this.getView().setModel(new JSONModel([]), "detailTableModel")
                return;
            }

            // ex) 2025
            let iYear = oSearchData.yearMonth.getFullYear();
            // ex) 05
            let iMonth = String(oSearchData.yearMonth.getMonth() + 1).padStart(2, "0");

            // manifest의 pl Model : ../../odata/v4/pl_api/
            const oModel = this.getOwnerComponent().getModel("pl")
            // 인력추정 path
            const sPath = `/get_forecast_br(org_id='${oSearchData.orgId}',year='${iYear}',month='${iMonth}')`
            // 추정치 path
            const sDetailPath = `/get_forecast_br_detail(org_id='${oSearchData.orgId}',year='${iYear}',month='${iMonth}')`

            let oTable1 = this.byId("table");
            let oTable2 = this.byId("table2");
            await Promise.all([
                oModel.bindContext(sPath).requestObject(),
                oModel.bindContext(sDetailPath).requestObject()
            ]).then((aResults) => {
                //테이블의 열과 행을 병합하는 Module.setTableMerge를 사용하기 위해서 직접 바인딩이 아닌 모델 바인딩 채택
                this.getView().setModel(new JSONModel(aResults[0].value), "brTableModel")
                this.getView().setModel(new JSONModel(aResults[1].value), "detailTableModel")
                
                this._setVisibleRowCount(oTable1, aResults[0].value, this, "_iColumnCount");
                this._setVisibleRowCount(oTable2, aResults[1].value, "__iColumnCount2");

                //table 컬럼 중에 검색 조건에 따라 visible 처리용 모델
                let tableVisibleModel = {
                    hdqt: true,     // 부문 칸
                    div: true,      // 본부 칸
                    team: true,     // 조직 칸
                }

                //get_forcast_br의 데이터 첫번째에 들어오는 값에 따라 분기 설정
                //검색 id와 데이터의 어떤 id가 같은지에 따라 visible 처리 분기
                if (aResults[0].value[1]) {
                    // 검색 조건 중에 팀 검색을 진행할 경우 value 는 1개이므로 팀 대상아닌 다른 검색 대상 지정 할 경우
                    // 소계 데이터가 가장 먼저 들어가므로, value[1]로 데이터 정리
                    if (oSearchData.orgId === aResults[0].value[1].hdqt_id) {
                        tableVisibleModel.div = false
                        tableVisibleModel.hdqt = true
                        tableVisibleModel.team = true
                    }
                    // 팀대상 검색은 소계 데이터가 없으므로 첫번째 데이터 사용
                } else if (aResults[0].value[0]) {
                    if (oSearchData.orgId === aResults[0].value[0].team_id) {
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

                Module.setTableMerge(this.byId("table"), "brTableModel", iMergeCount);
                Module.setTableMerge(this.byId("table2"), "detailTableModel", iMergeCount);

                // 검색을 진행할 경우 연월에 따라 추정치 테이블 컬럼 변경
                this._setTableColumn();

                // table setBusy 해제                                  
                oContainer.setBusy(false)
            })
        },

        /**
         * 매출조직명 Dialog Open
         * @param {Event} oEvent 
         */
        onOrgSingleSelectDialogOpen: async function (oEvent) {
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
         * 검색 조건 변경 이벤트
         * @param {Event} oEvent 
         * @param {String} sFlag month(년월), org(매출조직명)
         */
        onChangeSearch: function (oEvent, sFlag) {
            let isValid, oSource;

            if (sFlag === "month") {
                oSource = /** @type {DatePicker} */ (oEvent.getSource());

                // DatePicker 유효성 검사
                let isValidValue1 = oSource.isValidValue();
                let isValidValue2 = oSource.getDateValue();
                isValid = !!isValidValue1 && !!isValidValue2;
            } else if (sFlag === "org") {
                oSource = /** @type {Input} */ (oEvent.getSource());

                // Input 유효성 검사
                let sValue = oEvent.getParameters()["value"];
                let aItems = oSource.getSuggestionItems();
                isValid = !!aItems.find(oItem => oItem.getText() === sValue);
            }

            // 유효성 검사 결과에 따른 ValueState 처리
            if (!isValid) {
                oSource.setValueState(coreLib.ValueState.Error);
            } else {
                oSource.setValueState(coreLib.ValueState.None);
            }
        },

        /**
         * BillingRateDetailFragment 닫기 버튼
         */
        onBillingRateDetailDialogButton: function () {
            this._oBillingRateDetailDialog.close();

            let oContainer = this.byId("tableContainer")
            oContainer.setBusy(false);
        },

        /**
         * 위의 카테고리 토글버튼에 따른 검색
         * @param {Event} oEvent 
         */
        onTogglePress: function (oEvent) {
            // 사용자가 선택한 버튼
            const oPressButton = /** @type {Button} */ (oEvent.getSource());        // 버튼 객체
            const sPressButtonId = oPressButton.getId();
            const sPressedKey = oPressButton.getText();     // 버튼의 text

            // 사용자가 선택한 버튼만 pressed true
            let oContainer = this.byId("toggleContainer");
            oContainer.getContent().forEach((oButton) => {
                oButton.setPressed(oButton.getId() === sPressButtonId);
            })

            // table의 visible 처리를 위한 데이터 업데이트
            let oSearchModel = this.getView().getModel("searchModel");
            oSearchModel.setProperty("/category", sPressedKey);

            // visible 해제 될때(리렌더링시) 테이블의 cell 병합이 풀리므로,
            // 버튼 누를시 검색 키를 실행시켜 병합 지키기
            if (!!oSearchModel.getProperty("/orgId")) {
                // this.byId("btnSearch").firePress()
                this._Search();
            }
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
            let oContainer = this.byId("tableContainer");
            oContainer.setBusy(true);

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
            const oSearchData = this.getView().getModel("searchModel").getData();
            const iYear = oSearchData.yearMonth.getFullYear();
            const sMonth = String(oSearchData.yearMonth.getMonth() + 1).padStart(2, "0");
            const oModel = this.getOwnerComponent().getModel("pl");
            const sOrgId = oBindingObject.team_id || oBindingObject.hdqt_id || oBindingObject.div_id;

            const sPath = `/get_forecast_opp_br(org_id='${sOrgId}',year='${iYear}',month='${sMonth}')`;
            const aResult = await oModel.bindContext(sPath).requestObject()
            this._oBillingRateDetailDialog.getModel("detailModel").setData(aResult.value);

            // Dialog Open
            this._oBillingRateDetailDialog.open();

            oContainer.setBusy(false);
        },

        /**
         * 테이블 열 구성
         */
        _setTableColumn: function () {
            let oTable = this.byId("table2");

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
                    visible: `{tableVisibleModel>/${aOrg[i - 1]}}`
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

            // 월 열 추가
            let dSelectedDate = this.getView().getModel("searchModel").getProperty("/yearMonth");
            let iSelectedMonth = dSelectedDate.getMonth() + 1;

            for (let i = 1; i <= 12; i++) {
                let oColumn = new Column({
                    hAlign: "Center",
                    width: "5rem",
                    autoResizable: true,
                    headerSpan: (i <= iSelectedMonth) ? iSelectedMonth : (12 - iSelectedMonth)  //기준 월(현재 월)에 따라 열 병합 변경
                })

                // 라벨 추가
                let oLabel1 = new Label({
                    text: (i <= iSelectedMonth) ? "실적 Billing Rate 계산" : "추정치",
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

        _setVisibleRowCount: function (oTable, aData, oThis, sParamName) {
            Module.setVisibleRowCount(oTable,aData.length,oThis, sParamName);
        },
    });
});