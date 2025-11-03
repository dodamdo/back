sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "bix/common/library/control/Modules",
    "sap/suite/ui/commons/CalculationBuilderFunction",
    "sap/ui/table/Column",
    "sap/m/Label",
    "sap/m/Text",
    "sap/ui/core/Fragment",
], (Controller, JSONModel, MessageToast, Modules, CalculationBuilderFunction, Column, Label, Text, Fragment) => {
    "use strict";

    /**
     * @typedef {sap.ui.base.Event} Event
     * @typedef {sap.ui.table.Table} table
     */
    return Controller.extend("bix.master.nonmm.controller.Main", {
        /**
         * 상세 데이터 Dialog
         */
        _oDetailDataDialog: undefined,

        /**
         * 초기 메소드
         */
        onInit: function () {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteMain");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
        },

        /**
         * 코드 관리 페이지로 라우팅했을 때
         */
        onMyRoutePatternMatched: function () {
            // 초기 모델 설정
            this._setModel();
            this._setCaluCuLationBuilder();
            this._reset();
        },

        /**
         * 초기 모델 설정
         */
        _setModel: async function () {
            const oModel = this.getOwnerComponent().getModel("cm");
            const oMetaModel = oModel.getMetaModel();


            // column model
            await oMetaModel.requestObject("/project_snapshot");
            const oMetadata = oMetaModel.getData();
            const oMetadataField = oMetadata["ComService.project_snapshot"];

            const aFields = [];
            for (const sKey in oMetadataField) {
                const oField = oMetadataField[sKey];
                if (oField["$kind"] === "Property") {
                    aFields.push({ key: sKey, label: sKey });
                }
            }
            const oSettings = {
                variables: aFields,
                expression: "",
                key: ""
            };
            this.getView().setModel(new JSONModel(oSettings), "settingModel");


            // ui model
            const oUis = { scheduleDeleteButton: false };
            this.getView().setModel(new JSONModel(oUis), "uiModel");


            // table model reset
            this._tableDataSetting();
        },

        //화면 reset
        _reset: function () {
            const oBuilder = this.byId('builder');
            const oTextArea = this.byId("calCulationTextArea");
            const oTable = this.byId('nonMMTable');

            oBuilder.setExpression("");//빌더 초기화
            oBuilder.setReadOnly(true);//빌더 리드온리
            oTextArea.setVisible(false);//빌더 textarea 비활성화
            oTable.setRowActionCount(1);//테이블 버튼 1줄
            this._sChangePath = ''; // 수정중 데이터 경로 초기화
        },

        //builder 설정
        _setCaluCuLationBuilder: function () {
            const oBuilder = this.byId('builder');
            oBuilder._oInput.setVisible(false);//현재 직접 입력 가능한 영역 한글 입력시 한글 깨지는 버그. 임시로 textarea로 연동해둠.

            //기본 제공 함수 사용 안함
            oBuilder.allowFunction("abs", false);
            oBuilder.allowFunction("round", false);
            oBuilder.allowFunction("roundDown", false);
            oBuilder.allowFunction("roundUp", false);
            oBuilder.allowFunction("sqrt", false);

            //다른 화면 갔다 돌아올 경우 함수 중복 추가 방지 위한 기존 함수 삭제
            oBuilder.destroyFunctions();

            //신규 함수 추가
            oBuilder.addFunction(new CalculationBuilderFunction({
                key: "contains",
                label: "Contains",
                description: `입력된 문자가 포함된 경우 검색 contains(field,"문자")`,
                items: [
                    { key: "" },
                    { key: "," },
                    { key: "" }
                ]
            }));

            oBuilder.addFunction(new CalculationBuilderFunction({
                key: "startswith",
                label: "Startswith",
                description: `입력된 문자로 시작된 경우 검색 startswith(field,"문자")`,
                items: [
                    { key: "" },
                    { key: "," },
                    { key: "" }
                ]
            }));

            oBuilder.addFunction(new CalculationBuilderFunction({
                key: "endswith",
                label: "Endswith",
                description: `입력된 문자로 끝날 경우 검색 endswith(field,"문자")`,
                items: [
                    { key: "" },
                    { key: "," },
                    { key: "" }
                ]
            }));
        },

        //calculationBuilder textArea change 설정
        onCalculatorTextAreaLiveChange: function (oEvent) {
            const oBuilder = this.byId('builder');
            const sValue = oEvent.getParameter('newValue');
            oBuilder.setExpression(sValue);
            oBuilder.fireChange();
        },

        //builder 커스텀 function 로직
        validateFunction: function (oEvent) {
            const oBuilder = this.byId('builder');
            const oFunction = oEvent.getParameter("definition");
            const oResult = oEvent.getParameter("result");
            const aItems = oFunction.items;
            let iCount = 1;

            const aContainFunc = ['contains', 'startswith', 'endswith'];
            if (aContainFunc.includes(oFunction.text)) {
                aItems.forEach((data, i) => {
                    if (data.item.getKey() === ",") {
                        iCount++;
                        oResult.addErrors(oBuilder.validateParts({
                            from: aItems[0].index,
                            to: aItems[i].index
                        }))
                    }
                });
                if (iCount != 2) {
                    oResult.addError({
                        index: oFunction.index,
                        title: "함수는 (필드명, 검색할 문자)를 입력해야 합니다."
                    })
                };
            }
        },

        //builder 유효성 검사
        afterValidation: function (oEvent) {
            const oBuilder = this.byId('builder');
            const aErrors = oBuilder.getErrors();

            // in 입력시 유효성 검사 제거
            if (oBuilder.getExpression().includes('in')) {
                const aIndex = [];
                if (aErrors.length > 0) {
                    aErrors.forEach((data, i) => {
                        if (oBuilder.getItems()[data.index].getKey() === ',') {
                            aIndex.push(i);
                        }
                    })
                }
                if (aIndex.length > 0) {
                    for (let i = aIndex.length - 1; i >= 0; i--) {
                        aErrors.splice(aIndex[i], 1);
                    };
                };
            };

            // null 입력시 유효성 검사 제거
            if (oBuilder.getExpression().includes('null')) {
                const aIndex = [];
                if (aErrors.length > 0) {
                    aErrors.forEach((data, i) => {
                        if (oBuilder.getItems()[data.index].getKey() === 'null' && data.title.includes('유효하지 않은 표현식입니다')) {
                            aIndex.push(i);
                        }
                    })
                }
                if (aIndex.length > 0) {
                    for (let i = aIndex.length - 1; i >= 0; i--) {
                        aErrors.splice(aIndex[i], 1);
                    };
                };
            };
        },

        // table row action
        onRowActionPress: async function (oEvent, type) {
            const oComponentModel = this.getOwnerComponent().getModel("cm");
            const oTable = this.byId('nonMMTable');
            const oModel = this.getView().getModel("nonMMTableModel");
            const sPath = oEvent.getSource().getParent().getBindingContext('nonMMTableModel').getPath();
            const oBuilder = this.byId('builder');
            const bChk = this._chkEditTree(oModel.getData());
            const oTextArea = this.byId("calCulationTextArea");

            if (type === 'edit') {
                if (!bChk) {
                    Modules.messageBox('warning', '수정 중인 데이터가 있습니다.');
                    return;
                };

                this._sChangePath = sPath;

                const iChild = sPath.split('children').length;
                let iEdit = 12;
                if (iChild === 3) {
                    iEdit = 3;
                    oBuilder.setReadOnly(false);
                    oBuilder.setExpression(oModel.getProperty(sPath).item);
                    oTextArea.setValue(oModel.getProperty(sPath).item);
                    oTextArea.setVisible(true);
                };
                //수정중 데이터가 1,2 레벨일 경우 editMode = 12, 3 레벨일 경우 editMode = 3
                oModel.setProperty(sPath + '/editMode', iEdit)
                oTable.setRowActionCount(2);

                this.onTableInputChange(oEvent);
            } else if (type === 'save') {
                //유효성 검사
                const sChk = await this._validCheckAllRows(oEvent);
                if (sChk === "false1") {
                    Modules.messageBox('warning', '비어 있는 입력란을 확인해 주십시요.');
                    return;
                } else if (sChk === "false2") {
                    Modules.messageBox('warning', '동일 레벨에 같은 순서가 있습니다.');
                    return;
                } else if (sChk === "false3") {
                    Modules.messageBox('warning', 'SQL문을 확인해 주십시요.');
                    return;
                };

                const oSaveData = oModel.getProperty(sPath);
                const oBinding = oComponentModel.bindList("/non_mm_operator", undefined, undefined, undefined, {
                    $$updateGroupId: "AddNonMM"
                });
                const aItem = oBuilder.getItems();
                if (oSaveData.ID.includes("new")) {
                    //신규 데이터 생성
                    if (oSaveData.editMode === 12) {
                        oBinding.create({
                            item: "",
                            parent_ID: oSaveData?.parent_ID,
                            part: oSaveData.part,
                            sort_order: oSaveData.sort_order
                        });
                    } else if (oSaveData.editMode === 3) {
                        const aTemp = [];
                        let iCount = 0;
                        if (aItem?.length > 0) {
                            aItem.forEach(oData => {
                                const oTemp = {
                                    item: oData.getKey(),
                                    part: "",
                                    sort_order: ++iCount
                                }
                                aTemp.push(oTemp);

                                //함수의 경우 첫번째 '('가 item으로 들어오지 않아 강제로 추가
                                if (oData.getKey() === 'contains' || oData.getKey() === 'startswith' || oData.getKey() === 'endswith') {
                                    const oTemp = {
                                        item: '(',
                                        part: "",
                                        sort_order: ++iCount
                                    }
                                    aTemp.push(oTemp);
                                }
                            });
                        }

                        oBinding.create({
                            item: '',
                            parent_ID: oSaveData.parent_ID,
                            part: oSaveData.part,
                            sort_order: oSaveData.sort_order,
                            child: aTemp
                        });
                    }
                } else {
                    const sBindingPath = `/non_mm_operator(ID='${oSaveData.ID}')`
                    const oContext = oComponentModel.bindContext(sBindingPath, undefined, { $$updateGroupId: "AddNonMM" });
                    oContext.getBoundContext().setProperty('part', oSaveData.part);

                    if (oSaveData.editMode === 3) {
                        //3레벨 데이터 수정
                        oContext.getBoundContext().setProperty('sort_order', oSaveData.sort_order);

                        //기존 조건 삭제
                        const sBindingPath = `/non_mm_operator`
                        const oDeleteBinding = oComponentModel.bindList(sBindingPath, undefined, undefined, undefined, { $$updateGroupId: "AddNonMM", $filter: `parent_ID eq ${oSaveData.ID}` });
                        const aContentContext = await oDeleteBinding.requestContexts();
                        for (const oContext of aContentContext) {
                            oContext.delete();
                        };

                        //새로운 조건 생성
                        const aItem = oBuilder.getItems();
                        if (aItem?.length > 0) {
                            // 변경된 조건 생성
                            let iCount = 0;
                            aItem.forEach(oData => {
                                oBinding.create({
                                    item: oData.getKey(),
                                    parent_ID: oSaveData.ID,
                                    part: '',
                                    sort_order: ++iCount
                                });

                                //함수의 경우 첫번째 '('가 item으로 들어오지 않아 강제로 추가
                                if (oData.getKey() === 'contains' || oData.getKey() === 'startswith' || oData.getKey() === 'endswith') {
                                    oBinding.create({
                                        item: '(',
                                        parent_ID: oSaveData.ID,
                                        part: '',
                                        sort_order: ++iCount
                                    });
                                }
                            });
                        };
                    };
                };

                //저장 요청
                oComponentModel.submitBatch("AddNonMM").then(async function () {
                    let aChanges = oComponentModel.hasPendingChanges("AddNonMM");
                    if (!aChanges) {
                        MessageToast.show("저장이 완료되었습니다.");
                        // table model reset
                        this._tableDataSetting();
                    } else {
                        Modules.messageBox('warning', '데이터 저장에 실패했습니다.');
                        return;
                    };
                }.bind(this));

                const sExpression = this.getView().getModel('settingModel').getData().expression;

                oModel.setProperty(sPath + '/item', sExpression);
                oModel.setProperty(sPath + '/editMode', 0);//테이블버튼 초기화

                this._reset();
            } else if (type === 'cancel') {
                //테이블 데이터 재로딩
                this._tableDataSetting();
                this._reset();
            };
        },

        //테이블 로우 선택 이벤트
        onNonMMTableSelect: function (oEvent) {
            const iIdx = oEvent.getSource().getSelectedIndex();
            if (iIdx === -1) {
                this.getView().getModel("uiModel").setProperty('/scheduleDeleteButton', false);
            } else {
                this.getView().getModel("uiModel").setProperty('/scheduleDeleteButton', true);
            };
        },

        //table row add, delete button
        onNonMMTableButton: async function (oEvent, type) {
            const oTable = this.byId('nonMMTable');
            const oModel = this.getView().getModel("nonMMTableModel");
            const iSelectedIdx = oTable.getSelectedIndex()
            const bCheckTable = oTable.getBinding("rows").getContexts()[iSelectedIdx];
            const sPath = bCheckTable?.getPath();
            const oData = oModel.getProperty(sPath);
            const oBuilder = this.byId('builder');
            const oTextArea = this.byId("calCulationTextArea");

            if (type === 'add') {
                const bChk = this._chkEditTree(oModel.getData());
                if (!bChk) {
                    Modules.messageBox('warning', '수정 중인 데이터가 있습니다.');
                    return;
                }

                let oTemp = {
                    ID: "new",
                    item: "",
                    parent_ID: "",
                    part: "",
                    sort_order: 1,
                    editMode: 12
                };

                if (bCheckTable) {
                    oTemp.parent_ID = oData.ID;
                    if (oData.ID.includes("new")) {
                        Modules.messageBox('warning', '새로 생성한 데이터의 하위 데이터는 저장 후 수정 가능합니다.');
                        oTable.clearSelection();
                        return;
                    };

                    const iCount = sPath.split("/").length;
                    if (iCount > 4) {
                        Modules.messageBox('warning', `3 레벨 이상 데이터는 생성할 수 없습니다.`);
                        oTable.clearSelection();
                        return;
                    };

                    if (iCount === 4) {
                        oTemp.editMode = 3;
                        oBuilder.setReadOnly(false);
                        oBuilder.setExpression("");
                        oTextArea.setValue("");
                        oTextArea.setVisible(true);
                    };
                    let iPath = 0;
                    if (oModel.getProperty(sPath + "/children")?.length) {
                        iPath = oModel.getProperty(sPath + "/children")?.length;
                    };
                    this._sChangePath = sPath + "/children/" + iPath.toString();
                    let aChildren = oModel.getProperty(sPath + "/children") || [];

                    aChildren.forEach(data => {
                        if (Number(data.sort_order) >= oTemp.sort_order) {
                            oTemp.sort_order = Number(data.sort_order) + 1;
                        };
                    });
                    oTemp.level = Number(oData.level) + 1;
                    aChildren.push(oTemp)

                    await oModel.setProperty(sPath + "/children", aChildren);
                } else {
                    let aChildren = oModel.getProperty("/")

                    aChildren.forEach(data => {
                        if (Number(data.sort_order) >= oTemp.sort_order) {
                            oTemp.sort_order = Number(data.sort_order) + 1;
                        };
                    });
                    oTemp.level = 1;
                    aChildren.push(oTemp)
                    // 1레벨 메뉴를 추가한 후 스크롤을 최하단으로 설정
                    oTable.attachEventOnce("rowsUpdated", () => {
                        const tableRow = oTable.getBinding().getLength()
                        oTable.setFirstVisibleRow(tableRow);
                    })

                    await oModel.setProperty("/", aChildren);
                }
                oTable.setRowActionCount(2);
                MessageToast.show("행을 추가 하였습니다.");
            } else if (type === 'delete') {
                const bCheckNewData = oData.ID.includes("new")
                const oComponentModel = this.getOwnerComponent().getModel("cm");

                if (bCheckNewData) {
                    //new 데이터 삭제
                    // 데이터 및 ui 리셋
                    this._tableDataSetting();
                    this._reset();
                } else {
                    //저장된 데이터 삭제
                    let bChk = await Modules.messageBoxConfirm('warning', '하위 메뉴가 존재할 경우 함께 삭제됩니다.\n삭제하시겠습니까?', '삭제');
                    if (!bChk) { return; };

                    let sBindingPath = `/non_mm_operator`
                    let oContext = oComponentModel.bindList(sBindingPath, undefined, undefined, undefined, { $$updateGroupId: "AddNonMM", $filter: `ID eq ${oData.ID}` });
                    let aContentContext = await oContext.requestContexts()
                    for (const oContext of aContentContext) {
                        oContext.delete();
                    };

                    oComponentModel.submitBatch("AddNonMM").then(async function () {
                        let aChanges = oComponentModel.hasPendingChanges("AddNonMM");
                        if (!aChanges) {
                            // table model reset
                            this._tableDataSetting();
                            MessageToast.show("삭제가 완료되었습니다.");
                        } else {
                            Modules.messageBox('warning', '데이터 저장에 실패했습니다.');
                            return;
                        };
                    }.bind(this));
                };
                this._sChangePath = ''; // 저장 후 취소 후 초기화 하기
            }
            oTable.clearSelection();
        },

        //builder change event
        onCalCuChange: function (oEvent) {
            const oModel = this.getView().getModel("nonMMTableModel");
            const sExpression = oEvent.getSource().getExpression()
            oModel.setProperty(this._sChangePath + '/item', sExpression);

            const oTextArea = this.byId("calCulationTextArea");
            oTextArea.setValue(sExpression);
        },

        //우하단 실행버튼
        onExecute: async function () {
            const oModel = this.getView().getModel("nonMMTableModel");
            const oData = oModel.getData();
            const oResult = this._collectItem(oData);

            //입력된 조건을 odata 호출에 적합하도록 형태 변환
            const aWhereResult = [];
            for (const parent in oResult) {
                let sTemp = oResult[parent].map(val => `(${val})`).join(" and ")
                    .replaceAll('"', "'").replaceAll('<=', "le").replaceAll('>=', "ge").replaceAll('!=', "ne").replaceAll('<>', "ne").replaceAll('<', "lt").replaceAll('>', "gt").replaceAll('=', "eq");
                aWhereResult.push(sTemp);
            };

            if (aWhereResult.length === 0) {
                Modules.messageBox('warning', '수행할 조건문이 없습니다');
                return;
            };

            //데이터 호출
            this.getView().setBusy(true);
            const sUrl = `/wideview_view`;
            const oPlModel = this.getOwnerComponent().getModel('pl')

            oPlModel.setSizeLimit(20000);
            const aResult = [];
            for (const data of aWhereResult) {//조건을 반복문을 통해 호출
                const oBinding = oPlModel.bindList(sUrl, undefined, undefined, undefined, { $filter: data });
                await oBinding.requestContexts().then((aContext) => {
                    const aData = aContext.map(ctx => ctx.getObject());
                    aResult.push(aData);
                });
            };

            //검색 결과 유효성 검사
            let bChk = false;
            if (aResult.length > 0) {
                aResult.forEach(data => {
                    if (data.length > 0) {
                        bChk = true;
                    };
                });
            };
            if (!bChk) {
                Modules.messageBox('warning', '검색된 데이터가 없습니다.');
                return;
            };

            // 최종 데이터 구성
            const aFinalData = await this._setFinalData(aResult);
            this.getView().setModel(new JSONModel(aFinalData), "detailDataTableModel");

            // 초기에만 상세 데이터 Dialog 호출
            if (!this._oDetailDataDialog) {
                const sComponentName = this.getOwnerComponent().getMetadata().getComponentName();
                const sDialogId = "detailDataDialog";
                await this.loadFragment({
                    id: sDialogId,
                    name: `${sComponentName}.view.fragment.detailData`,
                }).then((oDialog) => {
                    this._oDetailDataDialog = oDialog;

                    oDialog.attachBeforeOpen((oEvent) => {
                        const aFinalData = this.getView().getModel("detailDataTableModel").getData();

                        //실행 버튼 클릭시 나오는 다이얼로그 데이터 구성
                        this._calculateNonMM(aFinalData);
                        this._createFragTable(aFinalData);

                        this.getView().setBusy(false);
                    });

                    // X 버튼 클릭 이벤트 (닫기)
                    const oCloseButton = this.byId(Fragment.createId(sDialogId, "closeButton"));
                    oCloseButton.attachPress(oEvent => this._oDetailDataDialog.close());

                    // 취소 버튼 클릭 이벤트 (닫기)
                    const oCancelButton = this.byId(Fragment.createId(sDialogId, "cancelButton"));
                    oCancelButton.attachPress(oEvent => this._oDetailDataDialog.close());
                });
            }

            // 상세 데이터 Dialog Open
            this._oDetailDataDialog.open();
        },

        //최종 데이터 구성
        _setFinalData: async function (aResult) {
            //version에서 C 값을 가져옴.
            const oComponentModel = this.getOwnerComponent().getModel("cm");
            const sPlUrl = "/Version";
            const oBinding = oComponentModel.bindContext(sPlUrl, undefined, { $filter: `tag eq 'C'` });
            const oRequest = await oBinding.requestObject();
            if (!oRequest) { return; }
            const oVer = oRequest.value[0];

            // C 값의 년도와 월을 추출 Y값의 년도는 C의 년도로 계산. db에서 가져와도 됨.
            const sYear = oVer.year;
            const sLastYear = (Number(oVer.year) - 1).toString();
            const sMonth = oVer.month;

            const aFinalData = [];
            aResult.forEach(data => {
                if ((data?.length ?? 0) > 0) {
                    aFinalData.push(...data);
                }
            });

            //키 값 필드 설정
            const aKeyField = ['year', 'month', 'seq', 'prj_no', 'src_type'];
            const mUnique = new Map();

            //키 값 기준 중복 데이터 제거
            aFinalData.forEach(data => {
                const aData = JSON.stringify(aKeyField.map(key => data[key]));

                if (!mUnique.has(aData)) {
                    mUnique.set(aData, data);
                };
            });

            //최종 전체 데이터
            const aFResult = Array.from(mUnique.values());

            //최종 키값만 모은 데이터
            const aFKeyResult = aFResult.map(item => {
                return aKeyField.reduce((newObj, key) => {
                    newObj[key] = item[key];
                    return newObj;
                }, {});
            });

            //최종 키값만 모은 데이터를 전역변수에 담아 놓고, 저장시 사용.
            this._saveResult = aFKeyResult;

            //다이얼로그에 보여줄 데이터는 Version의 Y값과 C값. 실제 저장은 Y, C, P값.
            const aFResult2 = aFResult.filter(data => data.year === sLastYear || (data.year === sYear && data.month === sMonth));
            return aFResult2;
        },

        //fragment nonmm table data
        _calculateNonMM: async function (aData) {
            const oData = JSON.parse(sessionStorage.getItem("initSearchModel"));

            // 파라미터
            const dYearMonth = new Date(oData.yearMonth);
            const iYear = dYearMonth.getFullYear();
            const iLastYear = iYear - 1;
            const iMonth = dYearMonth.getMonth() + 1;

            let iCurrYMSale = 0;
            let iLastYMSale = 0;
            let iCurrYTarget = 0;
            let iLastYTarget = 0;
            // nonmm 계산을 위한 데이터 합산
            aData.forEach(data => {
                if (data.year === iYear.toString()) {
                    for (let i = 1; i <= iMonth; i++) {
                        iCurrYMSale += Number(data[`sale_m${i}_amt`]) || 0;
                    };
                } else if (data.year === iLastYear.toString()) {
                    for (let i = 1; i <= iMonth; i++) {
                        iLastYMSale += Number(data[`sale_m${i}_amt`]) || 0;
                    };
                    iLastYTarget += Number(data[`sale_year_amt`]) || 0;
                };
            });

            // 목표 값 호출
            const oComponentModel = this.getOwnerComponent().getModel("cm");
            const sPlUrl = `/get_type_target(type='org',year='${iYear}')`;
            const oBinding = oComponentModel.bindContext(sPlUrl);
            const oRequest = await oBinding.requestObject();

            iCurrYTarget = oRequest.value[0]?.B04_data ?? 0;

            // nonmm 테이블 데이터 계산 및 구성
            const iActualCurrRate = (iCurrYTarget || 0) === 0 ? 0 : (iCurrYMSale || 0) / (iCurrYTarget * 100000000);
            const iActualLastRate = (iLastYTarget || 0) === 0 ? 0 : (iLastYMSale || 0) / iLastYTarget;

            const oTemp = [{
                target: iCurrYTarget || 0,
                actualCurrAmt: iCurrYMSale || 0,
                actualLastAmt: iLastYMSale || 0,
                actualCurrRate: iActualCurrRate,
                actualLastRate: iActualLastRate,
            }];

            this.getView().setModel(new JSONModel(oTemp), "nonMMDataTableModel");
        },

        //create fragment data table
        _createFragTable: function (aData) {
            const oTable = this.byId(Fragment.createId("detailDataDialog", "table"));
            //기존 테이블 컬럼 남아 있다면 제거
            oTable.removeAllColumns();

            //컬럼 한글명 추가를 위한 데이터
            const aColName = [
                { key: 'year', header: '회계연도', sort: 0, width: 12, align: 'right' },
                { key: 'month', header: '마감월', sort: 1, width: 11, align: 'right' },
                { key: 'biz_opp_no', header: '영업기회', sort: 2, width: 18, align: 'right' },
                { key: 'prj_no', header: '수행계획코드', sort: 4, width: 22, align: 'left' },
                { key: 'prj_nm', header: '프로젝트명', sort: 5, width: 60, align: 'left' },
                { key: 'cstco_nm', header: '고객사', sort: 6, width: 46, align: 'left' },
                { key: 'cstco_cd', header: '고객코드', sort: 7, width: 14, align: 'right' },
                { key: 'prj_prfm_str_dt', header: '수행 시작일', sort: 8, width: 18, align: 'right' },
                { key: 'prj_prfm_end_dt', header: '수행 종료일', sort: 9, width: 18, align: 'right' },
                { key: 'ovse_biz_yn', header: '해외사업여부', sort: 10, width: 13, align: 'center' },
                { key: 'relsco_yn', header: '관계사여부', sort: 11, width: 11, align: 'center' },
                { key: 'prj_tp_cd', header: '프로젝트 타입 코드', sort: 12, width: 20, align: 'center' },
                { key: 'prj_tp_nm', header: '프로젝트 타입명', sort: 13, width: 22, align: 'left' },
                { key: 'itsm_div_yn', header: 'ISTM여부', sort: 14, width: 14, align: 'center' },
                { key: 'crov_div_yn', header: '이월여부', sort: 15, width: 14, align: 'center' },
                { key: 'cnvg_biz_yn', header: '융복합사업여부', sort: 16, width: 15, align: 'center' },
                { key: 'dt_tp', header: 'DT Type', sort: 17, width: 16, align: 'left' },
                { key: 'tech_nm', header: 'DP명', sort: 18, width: 35, align: 'left' },
                { key: 'brand_nm', header: '브랜드명', sort: 19, width: 31, align: 'left' },
                { key: 'quote_issue_no', header: '견적발행번호', sort: 20, width: 18, align: 'right' },
                { key: 'quote_target_no', header: '견적대상번호', sort: 21, width: 18, align: 'left' },
                { key: 'bd_n1_cd', header: '매출BD1', sort: 22, width: 16, align: 'left' },
                { key: 'bd_n2_cd', header: '매출BD2', sort: 23, width: 16, align: 'left' },
                { key: 'bd_n3_cd', header: '매출BD3', sort: 24, width: 16, align: 'left' },
                { key: 'bd_n4_cd', header: '매출BD4', sort: 25, width: 16, align: 'left' },
                { key: 'bd_n5_cd', header: '매출BD5', sort: 26, width: 16, align: 'left' },
                { key: 'bd_n6_cd', header: '매출BD6', sort: 27, width: 16, align: 'left' },
                { key: 'biz_opp_no_sfdc', header: 'SFDC 계약번호', sort: 28, width: 22, align: 'right' },
                { key: 'deal_stage_cd', header: 'Deal Stage', sort: 29, width: 17, align: 'left' },
                { key: 'deal_stage_chg_dt', header: 'Deal Stage 변경일', sort: 30, width: 20, align: 'right' },
                { key: 'dgtr_task_cd', header: 'DT과제코드', sort: 31, width: 15, align: 'left' },
                { key: 'dgtr_task_nm', header: 'DT과제명', sort: 32, width: 24, align: 'left' },
                { key: 'biz_tp_account_cd', header: 'Account구분코드', sort: 33, width: 21, align: 'left' },
                { key: 'biz_tp_account_nm', header: 'Account명', sort: 34, width: 28, align: 'left' },
                { key: 'expected_contract_date', header: '예상계약일', sort: 35, width: 28, align: 'right' },
                { key: 'gl_account', header: '계정코드', sort: 36, width: 28, align: 'left' },
                { key: 'gl_name', header: '계정명', sort: 37, width: 28, align: 'left' },
                { key: 'commitment_item', header: '중계정', sort: 38, width: 28, align: 'left' },
                { key: 'comm_name', header: '중계정 정보', sort: 39, width: 28, align: 'left' },
                { key: 'asset_yn', header: '자산화여부', sort: 40, width: 28, align: 'center' },
                { key: 'margin_rate', header: '마진율', sort: 140, width: 14, align: 'right', number: true },
                { key: 'rodr_year_amt', header: '연간 수주금액', sort: 141, width: 18, align: 'right', number: true },
                { key: 'sale_year_amt', header: '연간 매출금액', sort: 142, width: 18, align: 'right', number: true },
                { key: 'margin_year_amt', header: '연간 마진금액', sort: 143, width: 18, align: 'right', number: true },
                { key: 'prj_prfm_year_amt', header: '연간 수행금액', sort: 144, width: 18, align: 'right', number: true },
                { key: 'sfdc_sale_year_amt', header: 'SFDC 연간 매출금액', sort: 145, width: 22, align: 'right', number: true },
                { key: 'sfdc_margin_year_amt', header: 'SFDC 연간 마진금액', sort: 146, width: 22, align: 'right', number: true },
                { key: 'rodr_m1_amt', header: '수주 1월', sort: 150, width: 16, align: 'right', number: true },
                { key: 'rodr_m2_amt', header: '수주 2월', sort: 151, width: 16, align: 'right', number: true },
                { key: 'rodr_m3_amt', header: '수주 3월', sort: 152, width: 16, align: 'right', number: true },
                { key: 'rodr_m4_amt', header: '수주 4월', sort: 153, width: 16, align: 'right', number: true },
                { key: 'rodr_m5_amt', header: '수주 5월', sort: 154, width: 16, align: 'right', number: true },
                { key: 'rodr_m6_amt', header: '수주 6월', sort: 155, width: 16, align: 'right', number: true },
                { key: 'rodr_m7_amt', header: '수주 7월', sort: 156, width: 16, align: 'right', number: true },
                { key: 'rodr_m8_amt', header: '수주 8월', sort: 157, width: 16, align: 'right', number: true },
                { key: 'rodr_m9_amt', header: '수주 9월', sort: 158, width: 16, align: 'right', number: true },
                { key: 'rodr_m10_amt', header: '수주 10월', sort: 159, width: 16, align: 'right', number: true },
                { key: 'rodr_m11_amt', header: '수주 11월', sort: 160, width: 16, align: 'right', number: true },
                { key: 'rodr_m12_amt', header: '수주 12월', sort: 161, width: 16, align: 'right', number: true },
                { key: 'sale_m1_amt', header: '매출 1월', sort: 162, width: 16, align: 'right', number: true },
                { key: 'sale_m2_amt', header: '매출 2월', sort: 163, width: 16, align: 'right', number: true },
                { key: 'sale_m3_amt', header: '매출 3월', sort: 164, width: 16, align: 'right', number: true },
                { key: 'sale_m4_amt', header: '매출 4월', sort: 165, width: 16, align: 'right', number: true },
                { key: 'sale_m5_amt', header: '매출 5월', sort: 166, width: 16, align: 'right', number: true },
                { key: 'sale_m6_amt', header: '매출 6월', sort: 167, width: 16, align: 'right', number: true },
                { key: 'sale_m7_amt', header: '매출 7월', sort: 168, width: 16, align: 'right', number: true },
                { key: 'sale_m8_amt', header: '매출 8월', sort: 169, width: 16, align: 'right', number: true },
                { key: 'sale_m9_amt', header: '매출 9월', sort: 170, width: 16, align: 'right', number: true },
                { key: 'sale_m10_amt', header: '매출 10월', sort: 171, width: 16, align: 'right', number: true },
                { key: 'sale_m11_amt', header: '매출 11월', sort: 172, width: 16, align: 'right', number: true },
                { key: 'sale_m12_amt', header: '매출 12월', sort: 173, width: 16, align: 'right', number: true },
                { key: 'prj_prfm_m1_amt', header: '수행금액 1월', sort: 174, width: 22, align: 'right', number: true },
                { key: 'prj_prfm_m2_amt', header: '수행금액 2월', sort: 175, width: 22, align: 'right', number: true },
                { key: 'prj_prfm_m3_amt', header: '수행금액 3월', sort: 176, width: 22, align: 'right', number: true },
                { key: 'prj_prfm_m4_amt', header: '수행금액 4월', sort: 177, width: 22, align: 'right', number: true },
                { key: 'prj_prfm_m5_amt', header: '수행금액 5월', sort: 178, width: 22, align: 'right', number: true },
                { key: 'prj_prfm_m6_amt', header: '수행금액 6월', sort: 179, width: 22, align: 'right', number: true },
                { key: 'prj_prfm_m7_amt', header: '수행금액 7월', sort: 180, width: 22, align: 'right', number: true },
                { key: 'prj_prfm_m8_amt', header: '수행금액 8월', sort: 181, width: 22, align: 'right', number: true },
                { key: 'prj_prfm_m9_amt', header: '수행금액 9월', sort: 182, width: 22, align: 'right', number: true },
                { key: 'prj_prfm_m10_amt', header: '수행금액 10월', sort: 183, width: 22, align: 'right', number: true },
                { key: 'prj_prfm_m11_amt', header: '수행금액 11월', sort: 184, width: 22, align: 'right', number: true },
                { key: 'prj_prfm_m12_amt', header: '수행금액 12월', sort: 185, width: 22, align: 'right', number: true },
                { key: 'margin_m1_amt', header: '마진금액 1월', sort: 186, width: 16, align: 'right', number: true },
                { key: 'margin_m2_amt', header: '마진금액 2월', sort: 187, width: 16, align: 'right', number: true },
                { key: 'margin_m3_amt', header: '마진금액 3월', sort: 188, width: 16, align: 'right', number: true },
                { key: 'margin_m4_amt', header: '마진금액 4월', sort: 189, width: 16, align: 'right', number: true },
                { key: 'margin_m5_amt', header: '마진금액 5월', sort: 190, width: 16, align: 'right', number: true },
                { key: 'margin_m6_amt', header: '마진금액 6월', sort: 191, width: 16, align: 'right', number: true },
                { key: 'margin_m7_amt', header: '마진금액 7월', sort: 192, width: 16, align: 'right', number: true },
                { key: 'margin_m8_amt', header: '마진금액 8월', sort: 193, width: 16, align: 'right', number: true },
                { key: 'margin_m9_amt', header: '마진금액 9월', sort: 194, width: 16, align: 'right', number: true },
                { key: 'margin_m10_amt', header: '마진금액 10월', sort: 195, width: 16, align: 'right', number: true },
                { key: 'margin_m11_amt', header: '마진금액 11월', sort: 196, width: 16, align: 'right', number: true },
                { key: 'margin_m12_amt', header: '마진금액 12월', sort: 197, width: 16, align: 'right', number: true },
                { key: 'labor_m1_amt', header: '인건비 1월', sort: 198, width: 16, align: 'right', number: true },
                { key: 'labor_m2_amt', header: '인건비 2월', sort: 199, width: 16, align: 'right', number: true },
                { key: 'labor_m3_amt', header: '인건비 3월', sort: 200, width: 16, align: 'right', number: true },
                { key: 'labor_m4_amt', header: '인건비 4월', sort: 201, width: 16, align: 'right', number: true },
                { key: 'labor_m5_amt', header: '인건비 5월', sort: 202, width: 16, align: 'right', number: true },
                { key: 'labor_m6_amt', header: '인건비 6월', sort: 203, width: 16, align: 'right', number: true },
                { key: 'labor_m7_amt', header: '인건비 7월', sort: 204, width: 16, align: 'right', number: true },
                { key: 'labor_m8_amt', header: '인건비 8월', sort: 205, width: 16, align: 'right', number: true },
                { key: 'labor_m9_amt', header: '인건비 9월', sort: 206, width: 16, align: 'right', number: true },
                { key: 'labor_m10_amt', header: '인건비 10월', sort: 207, width: 16, align: 'right', number: true },
                { key: 'labor_m11_amt', header: '인건비 11월', sort: 208, width: 16, align: 'right', number: true },
                { key: 'labor_m12_amt', header: '인건비 12월', sort: 209, width: 16, align: 'right', number: true },
                { key: 'iv_m1_amt', header: '투자비 1월', sort: 210, width: 16, align: 'right', number: true },
                { key: 'iv_m2_amt', header: '투자비 2월', sort: 211, width: 16, align: 'right', number: true },
                { key: 'iv_m3_amt', header: '투자비 3월', sort: 212, width: 16, align: 'right', number: true },
                { key: 'iv_m4_amt', header: '투자비 4월', sort: 213, width: 16, align: 'right', number: true },
                { key: 'iv_m5_amt', header: '투자비 5월', sort: 214, width: 16, align: 'right', number: true },
                { key: 'iv_m6_amt', header: '투자비 6월', sort: 215, width: 16, align: 'right', number: true },
                { key: 'iv_m7_amt', header: '투자비 7월', sort: 216, width: 16, align: 'right', number: true },
                { key: 'iv_m8_amt', header: '투자비 8월', sort: 217, width: 16, align: 'right', number: true },
                { key: 'iv_m9_amt', header: '투자비 9월', sort: 218, width: 16, align: 'right', number: true },
                { key: 'iv_m10_amt', header: '투자비 10월', sort: 219, width: 16, align: 'right', number: true },
                { key: 'iv_m11_amt', header: '투자비 11월', sort: 220, width: 16, align: 'right', number: true },
                { key: 'iv_m12_amt', header: '투자비 12월', sort: 221, width: 16, align: 'right', number: true },
                { key: 'exp_m1_amt', header: '경비 1월', sort: 222, width: 16, align: 'right', number: true },
                { key: 'exp_m2_amt', header: '경비 2월', sort: 223, width: 16, align: 'right', number: true },
                { key: 'exp_m3_amt', header: '경비 3월', sort: 224, width: 16, align: 'right', number: true },
                { key: 'exp_m4_amt', header: '경비 4월', sort: 225, width: 16, align: 'right', number: true },
                { key: 'exp_m5_amt', header: '경비 5월', sort: 226, width: 16, align: 'right', number: true },
                { key: 'exp_m6_amt', header: '경비 6월', sort: 227, width: 16, align: 'right', number: true },
                { key: 'exp_m7_amt', header: '경비 7월', sort: 228, width: 16, align: 'right', number: true },
                { key: 'exp_m8_amt', header: '경비 8월', sort: 229, width: 16, align: 'right', number: true },
                { key: 'exp_m9_amt', header: '경비 9월', sort: 230, width: 16, align: 'right', number: true },
                { key: 'exp_m10_amt', header: '경비 10월', sort: 231, width: 16, align: 'right', number: true },
                { key: 'exp_m11_amt', header: '경비 11월', sort: 232, width: 16, align: 'right', number: true },
                { key: 'exp_m12_amt', header: '경비 12월', sort: 233, width: 16, align: 'right', number: true },
                { key: 'm1_amt', header: '1월', sort: 234, width: 16, align: 'right', number: true },
                { key: 'm2_amt', header: '2월', sort: 235, width: 16, align: 'right', number: true },
                { key: 'm3_amt', header: '3월', sort: 236, width: 16, align: 'right', number: true },
                { key: 'm4_amt', header: '4월', sort: 237, width: 16, align: 'right', number: true },
                { key: 'm5_amt', header: '5월', sort: 238, width: 16, align: 'right', number: true },
                { key: 'm6_amt', header: '6월', sort: 239, width: 16, align: 'right', number: true },
                { key: 'm7_amt', header: '7월', sort: 240, width: 16, align: 'right', number: true },
                { key: 'm8_amt', header: '8월', sort: 241, width: 16, align: 'right', number: true },
                { key: 'm9_amt', header: '9월', sort: 242, width: 16, align: 'right', number: true },
                { key: 'm10_amt', header: '10월', sort: 243, width: 16, align: 'right', number: true },
                { key: 'm11_amt', header: '11월', sort: 244, width: 16, align: 'right', number: true },
                { key: 'm12_amt', header: '12월', sort: 245, width: 16, align: 'right', number: true },
                { key: 'div_name', header: '매출부문', sort: 400, width: 25, align: 'left' },
                { key: 'div_ccorg_cd', header: '매출부문 코드', sort: 401, width: 18, align: 'right' },
                { key: 'hdqt_name', header: '매출본부', sort: 402, width: 25, align: 'left' },
                { key: 'hdqt_ccorg_cd', header: '매출본부 코드', sort: 403, width: 18, align: 'right' },
                { key: 'team_name', header: '매출팀', sort: 404, width: 27, align: 'left' },
                { key: 'team_ccorg_cd', header: '매출팀 코드', sort: 405, width: 18, align: 'right' },
                { key: 'rodr_div_name', header: '수주부문', sort: 406, width: 25, align: 'left' },
                { key: 'rodr_div_ccorg_cd', header: '수주부문 코드', sort: 407, width: 18, align: 'right' },
                { key: 'rodr_hdqt_name', header: '수주본부', sort: 408, width: 25, align: 'left' },
                { key: 'rodr_hdqt_ccorg_cd', header: '수주본부 코드', sort: 409, width: 18, align: 'right' },
                { key: 'rodr_team_name', header: '수주팀', sort: 410, width: 27, align: 'left' },
                { key: 'rodr_team_ccorg_cd', header: '수주팀 코드', sort: 411, width: 18, align: 'right' },
                { key: 'seq', header: 'SEQ', sort: 412, width: 8, align: 'center' },
                { key: 'src_type', header: '데이터 구분', sort: 413, width: 15, align: 'center' }
            ];

            //테이블 구성
            const aKeys = Object.keys(aData[0]);
            aKeys.forEach((col) => {
                const oFindKHead = aColName.find(data => data.key === col);
                if (oFindKHead) {
                    let oColumn = new Column({
                        multiLabels: [
                            new Label({ text: oFindKHead.header }),
                            new Label({ text: col }),
                        ],
                        autoResizable: true,
                        width: '10rem',
                        hAlign: "Center",
                    });

                    let oText = new Text({
                        text: { path: `detailDataTableModel>${col}` },
                        wrapping: false,
                        width: '100%',
                        textAlign: {
                            path: `detailDataTableModel>${col}`,
                            formatter: function (v) {
                                if (/^-?\d+(\.\d+)?$/.test(v)) {
                                    return 'End';
                                } else {
                                    return 'Center';
                                }
                            }
                        }
                    })

                    oColumn.setTemplate(oText);
                    oTable.addColumn(oColumn);
                };
            });
        },

        //nonmm 데이터 삭제 및 저장
        onSaveFragment: async function () {
            this._oDetailDataDialog.setBusy(true);

            const oComponentModel = this.getOwnerComponent().getModel("cm");
            let oBatchContext = oComponentModel.bindContext(`/execute_non_mm_project_update(...)`);
            await oBatchContext.invoke().then(() => {
                // 실행 결과
                const oReturn = oBatchContext.getBoundContext().getObject();
                if (oReturn.code === 'error') {
                    Modules.messageBox('warning', oReturn.message);
                } else {
                    MessageToast.show(`새로운 데이터 저장이 완료되었습니다.`);
                }
            }).catch((oError) => {
                MessageToast.show(`저장 중 오류가 발생하였습니다.`);
            });

            this._oDetailDataDialog.setBusy(false);
            
            // Dialog 닫기 버튼 Press Event
            const oCloseButton = this.byId(Fragment.createId("detailDataDialog", "closeButton"));
            oCloseButton.firePress();
        },

        //테이블 순서 input란 change event
        onTableInputChange: function (oEvent, type) {
            const oModel = this.getView().getModel("nonMMTableModel");
            const sPath = oEvent.getSource().getParent().getBindingContext('nonMMTableModel').getPath();
            const sPath2 = sPath.substring(0, sPath.lastIndexOf('/')) || '/';
            const iPath = Number(sPath.substring(sPath.lastIndexOf('/') + 1, sPath.lastIndexOf('/') + 2));
            const aDataGroup = oModel.getProperty(sPath2);

            let bChk = true;
            if (aDataGroup?.length > 0) {
                for (let i = 0; i < aDataGroup.length; i++) {
                    if ((iPath !== i) && (aDataGroup[i].sort_order === Number(oModel.getProperty(sPath).sort_order))) {
                        bChk = false;
                        break;
                    };
                };
            };
            oModel.setProperty(sPath + '/bSort', bChk);
        },

        //우하단 실행 버튼 누를시 테이블의 조건 모으는 함수
        _collectItem: function (oData, result = {}) {
            for (const node of oData) {
                if (node.children && node.children.length > 0) {
                    this._collectItem(node.children, result);
                } else {
                    if (node.item) {
                        if (!result[node.parent_ID]) {
                            result[node.parent_ID] = [];
                        }
                        result[node.parent_ID].push(node.item);
                    }
                }
            };
            return result;
        },

        //테이블 데이터 생성
        _tableDataSetting: async function () {
            const oModel = this.getOwnerComponent().getModel("cm");
            const oTableData = await oModel.bindContext("/non_mm_operator").requestObject();
            const aMerge = this._mergeItem(oTableData.value);
            const aTableData = await Modules._getTreeData(aMerge, 'ID', 'parent_ID');
            this._treeLevelchk(aTableData);
            this.getView().setModel(new JSONModel(aTableData), "nonMMTableModel");
        },

        //트리 구조 레벨 체크 함수
        _treeLevelchk: function (aData, level = 1) {
            aData.forEach(data => {
                data.level = level;
                if (data.children && Array.isArray(data.children) && data.children.length > 0) {
                    this._treeLevelchk(data.children, level + 1);
                };
            });
        },

        //유효성
        _validCheckAllRows: function (oEvent) {
            const oModel = this.getView().getModel("nonMMTableModel");
            const sPath = oEvent.getSource().getParent().getBindingContext('nonMMTableModel').getPath();
            const sPath2 = sPath.substring(0, sPath.lastIndexOf('/')) || '/';
            const oBuilder = this.byId('builder');
            const oData = oModel.getProperty(sPath);

            //input 란이 비었을 경우
            if (!oData.part || !oData.sort_order) {
                return "false1";
            };

            //순서값이 중복됐을 경우
            const aData = oModel.getProperty(sPath2);
            const aChk = [];
            let bChk = false;
            for (const data of aData) {
                if (!aChk.includes(Number(data.sort_order))) {
                    aChk.push(Number(data.sort_order));
                } else {
                    bChk = true;
                    break;
                };
            };
            if (bChk) {
                return "false2";
            };

            //sql에 오류가 있을 경우
            const iChild = sPath.split('children').length;
            if (iChild === 3) {
                if (oBuilder.getErrors().length > 0) {
                    return "false3";
                };
            };
        },

        //트리 데이터의 수정중인 데이터가 있는지 체크용
        _chkEditTree: function (nodes) {
            return nodes.every(node => {
                if (node.editMode === 12 || node.editMode === 3) return false;

                if (node.children && node.children.length > 0) {
                    return this._chkEditTree(node.children);
                };

                return true;
            })
        },

        // 여러 row로 나뉘어 들어오는 조건값 합치기
        _mergeItem: function (data) {
            //조건값 정렬
            let aSortFields = [
                { field: "parent_ID", order: "asc" },
                { field: "sort_order", order: "asc" },
            ];

            data.sort((oItem1, oItem2) => {
                for (const { field, order } of aSortFields) {
                    // 필드가 null일 때
                    if (oItem1[field] === null && oItem2[field] !== null) return -1;
                    if (oItem1[field] !== null && oItem2[field] === null) return 1;
                    if (oItem1[field] === null && oItem2[field] === null) continue;

                    if (typeof oItem1[field] === "string") {    // 문자일 때 localeCompare
                        var iResult = oItem1[field].localeCompare(oItem2[field]);
                    } else if (typeof oItem1[field] === "number") { // 숫자일 때
                        var iResult = oItem1[field] - oItem2[field];
                    }

                    if (iResult !== 0) {
                        return (order === "asc") ? iResult : -iResult;
                    }
                }
                return 0;
            })

            //조건값 모으기. in이 있을 경우 띄어쓰기 제거.
            const oMerge = {}
            const sInChk = / in \([^)]*$/;
            data.forEach(obj => {
                if (obj.item) {
                    let bSkip = false;
                    if (!oMerge[obj.parent_ID]) {
                        oMerge[obj.parent_ID] = "";
                    };

                    if (sInChk.test(oMerge[obj.parent_ID])) {
                        bSkip = true;
                    };

                    if (bSkip) {
                        oMerge[obj.parent_ID] += obj.item;
                    } else {
                        oMerge[obj.parent_ID] += obj.item + " ";
                    };
                };
            });
            const aMergeKey = Object.keys(oMerge);

            //최종 데이터
            return data.filter(obj => {
                if (oMerge[obj.ID]) {
                    obj.item = oMerge[obj.ID].trimEnd();
                    obj.editMode = 0;
                    return true;
                } else if (aMergeKey.includes(obj.parent_ID)) {
                    return false;
                };
                obj.editMode = 0;
                return true;
            });
        },

        /**
         * 필드 Formatter
         * @param {String} sType 
         * @param {*} iValue1 기본값
         * @param {*} iValue2 제할 값
         */
        onFormatPerformance: function (sType, iValue1, iValue2, sTooltip) {
            return Modules.valueFormat(sType, iValue1, iValue2, sTooltip)
        },
        onFormatInfoLabel: function (iValue1, iValue2, sType) {
            return Modules.infoLabelFormat(iValue1, iValue2, sType);
        },


    })
});