sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/m/MessageToast",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/Input",
    "sap/m/Label",
    "sap/m/VBox",
    "sap/m/HBox",
    "sap/m/Select",
    "sap/ui/core/Item"
],
    function (
        Controller,
        JSONModel,
        ODataModel,
        MessageToast,
        Dialog,
        Button,
        Input,
        Label,
        VBox,
        HBox,
        Select,
        Item
    ) {
        "use strict";

        return Controller.extend("bix.ai.list.controller.Main", {
            onInit: function () {
                const myRoute = this.getOwnerComponent().getRouter().getRoute("RouteMain");
                myRoute.attachPatternMatched(this._setAiReportModel, this);
            },

            _setAiReportModel: async function () {
                try {
                    const oModel = new ODataModel({
                        serviceUrl: "../odata/v4/report/",
                        synchronizationMode: "None",
                        operationMode: "Server"
                    });

                    const oBinding = oModel.bindList("/Report");
                    
                    await oBinding.requestContexts().then((aContext) => {
                        const aReportData = aContext.map(ctx => {
                            const oData = ctx.getObject();
                            return {
                                ID: oData.id || "",
                                title: oData.name || oData.description || "",
                                type: oData.type || "",
                                description: oData.description || "",
                                route_template: oData.route_template || "",
                                createdby: oData.created_by || "",
                                createdAt: oData.created_at ? 
                                    new Date(oData.created_at).toLocaleDateString('ko-KR') : ""
                            };
                        });

                        // 주간(W) 먼저, 그 다음 월간(M), 같은 타입 내에서는 제목순
                        aReportData.sort((a, b) => {
                            if (a.type !== b.type) return a.type === 'W' ? -1 : 1;
                            return a.title.localeCompare(b.title);
                        });
                        
                        this.getView().setModel(new JSONModel({ values: aReportData }), "aiModel");
                    });
                } catch (error) {
                    console.error("AI 리포트 목록 로드 실패:", error);
                    MessageToast.show("보고서 목록을 불러오는데 실패했습니다.");
                }
            },

            /**
             * 보고서 탭 열기 - 중앙 위치
             */
            onOpenTab: function (oEvent) {
                const oReportData = oEvent.getParameters()["rowContext"].getObject();
                
                sessionStorage.removeItem("aiReportAuth");
                
                const oAuthPayload = {
                    IsAll: true,
                    ts: Date.now()
                };
                sessionStorage.setItem("aiReportAuth", JSON.stringify(oAuthPayload));
                
                const sUrl = window.location.origin + "/" + oReportData.route_template;
                
                // 중앙 위치 계산
                const w = 1200, h = 820;
                const left = (screen.width - w) / 2;
                const top = (screen.height - h) / 2;
                
                const config = `width=${w},height=${h},left=${left},top=${top},scrollbars=yes,resizable=yes`;
                window.open(sUrl, "_blank", config);
            },

            /**
             * 스냅샷 생성 다이얼로그
             */
            onCreateSnapshot: function() {
                this._openSnapshotDialog();
            },

            onCreateSnapshotFromTable: function(oEvent) {
                const oReportData = oEvent.getParameters()["rowContext"].getObject();
                this._openSnapshotDialog(oReportData);
            },

            _openSnapshotDialog: function(oReportData = null) {
                const today = new Date();
                const currentYear = today.getFullYear();
                const currentMonth = (today.getMonth() + 1).toString().padStart(2, '0');
                const currentWeek = Math.ceil(today.getDate() / 7);

                const oDialog = new Dialog({
                    title: "보고서 스냅샷 생성",
                    contentWidth: "500px",
                    content: new VBox({
                        items: [
                            this._createDialogField("보고서 ID:", "reportIdInput", oReportData?.ID || "", "250px"),
                            this._createDialogField("연도:", "yearInput", currentYear.toString(), "100px"),
                            this._createMonthSelect(currentMonth),
                            this._createWeekSelect(currentWeek.toString()),
                            this._createDialogField("조직 ID:", "orgIdInput", "", "200px")
                        ]
                    }),
                    beginButton: new Button({
                        text: "생성",
                        type: "Emphasized",
                        press: () => {
                            this._handleSnapshotCreation();
                            oDialog.close();
                        }
                    }),
                    endButton: new Button({
                        text: "취소",
                        press: () => oDialog.close()
                    }),
                    afterClose: () => oDialog.destroy()
                });

                oDialog.open();
            },

            _createDialogField: function(labelText, inputId, value, width) {
                return new HBox({
                    alignItems: "Center",
                    items: [
                        new Label({ text: labelText, width: "120px" }),
                        new Input({
                            id: inputId,
                            value: value,
                            width: width,
                            placeholder: inputId === "orgIdInput" ? "조직 ID를 입력하세요" : ""
                        })
                    ]
                }).addStyleClass("sapUiMediumMarginBottom");
            },

            _createMonthSelect: function(selectedMonth) {
                const months = Array.from({length: 12}, (_, i) => 
                    new Item({ 
                        key: (i + 1).toString().padStart(2, '0'), 
                        text: `${i + 1}월` 
                    })
                );

                return new HBox({
                    alignItems: "Center",
                    items: [
                        new Label({ text: "월:", width: "120px" }),
                        new Select({
                            id: "monthSelect",
                            selectedKey: selectedMonth,
                            width: "100px",
                            items: months
                        })
                    ]
                }).addStyleClass("sapUiMediumMarginBottom");
            },

            _createWeekSelect: function(selectedWeek) {
                const weeks = [
                    new Item({ key: "", text: "선택 안함" }),
                    ...Array.from({length: 5}, (_, i) => 
                        new Item({ key: (i + 1).toString(), text: `${i + 1}주차` })
                    )
                ];

                return new HBox({
                    alignItems: "Center",
                    items: [
                        new Label({ text: "주차 (선택):", width: "120px" }),
                        new Select({
                            id: "weekSelect",
                            selectedKey: selectedWeek,
                            width: "100px",
                            items: weeks
                        })
                    ]
                }).addStyleClass("sapUiMediumMarginBottom");
            },

            _handleSnapshotCreation: function() {
                const getValue = (id) => sap.ui.getCore().byId(id).getValue?.() || sap.ui.getCore().byId(id).getSelectedKey?.();
                
                const sReportId = getValue("reportIdInput").trim();
                const sYear = getValue("yearInput").trim();
                const sMonth = getValue("monthSelect");
                const sWeek = getValue("weekSelect");
                const sOrgId = getValue("orgIdInput").trim();
                
                // 필수 값 검증
                const required = [
                    { value: sReportId, message: "보고서 ID는 필수 입력 항목입니다." },
                    { value: sYear, message: "연도는 필수 입력 항목입니다." },
                    { value: sMonth, message: "월은 필수 선택 항목입니다." },
                    { value: sOrgId, message: "조직 ID는 필수 입력 항목입니다." }
                ];

                for (const item of required) {
                    if (!item.value) {
                        MessageToast.show(item.message);
                        return;
                    }
                }
                
                this._callSnapshotAPI(sReportId, sYear, sMonth, sWeek, sOrgId);
            },

            _callSnapshotAPI: function(sReportId, sYear, sMonth, sWeek, sOrgId) {
                const sType = sWeek ? 'W' : 'M';
                const sReportPeriod = sWeek ? `${sYear}-${sMonth}-W${sWeek}` : `${sYear}-${sMonth}`;
                
                const sUrl = `/odata/v4/report/create_snapshot` +
                    `(type='${sType}',report_id='${sReportId}',report_period='${sReportPeriod}',target_org_id='${sOrgId}')`;

                MessageToast.show(`${sReportId} 스냅샷 생성을 시작합니다. (${sReportPeriod})`);

                jQuery.ajax({
                    url: sUrl,
                    type: "GET",
                    timeout: 360000, // 3분
                    success: () => MessageToast.show(`${sReportId} 스냅샷이 성공적으로 생성되었습니다. (${sReportPeriod})`),
                    error: (oError) => {
                        const sErrorMsg = oError.responseJSON?.error?.message || "스냅샷 생성 중 오류가 발생했습니다";
                        MessageToast.show(`${sErrorMsg} (${sReportPeriod})`);
                    }
                });
            },

            /**
             * 메일 발송 다이얼로그 열기 (수정된 버전)
             */
            onOpenMailDialog: function () {
                const today = new Date();
                const currentYear = today.getFullYear();
                const currentMonth = (today.getMonth() + 1).toString().padStart(2, '0');

                const oDialog = new Dialog({
                    title: "메일 발송",
                    contentWidth: "600px",
                    content: new VBox({
                        items: [
                            this._createMailDialogField("보고서 ID:", "mailReportIdInput", "all_monthly_report", "200px"),
                            this._createMailDialogField("연도:", "mailYearInput", currentYear.toString(), "100px"),
                            this._createMailMonthSelect(currentMonth),
                            this._createMailWeekSelect(""),
                            this._createMailDialogField("조직 코드(CCORG_CD):", "mailCcorgCdInput", "100300", "200px"),
                            this._createMailDialogField("수신자 이메일:", "mailReceiverEmailInput", "krkong920509@sk.com", "300px")
                        ]
                    }),
                    beginButton: new Button({
                        text: "발송",
                        type: "Emphasized",
                        press: () => {
                            this._handleMailSend();
                            oDialog.close();
                        }
                    }),
                    endButton: new Button({
                        text: "취소",
                        press: () => oDialog.close()
                    }),
                    afterClose: () => oDialog.destroy()
                });

                oDialog.open();
            },

            /**
             * 메일 발송 입력값 검증 및 처리
             */
            _handleMailSend: function () {
                const getValue = (id) => sap.ui.getCore().byId(id).getValue?.() || sap.ui.getCore().byId(id).getSelectedKey?.();
                
                const sReportId = getValue("mailReportIdInput").trim();
                const sYear = getValue("mailYearInput").trim();
                const sMonth = getValue("mailMonthSelect");
                const sWeek = getValue("mailWeekSelect");
                const sCcorgCd = getValue("mailCcorgCdInput").trim();
                const sReceiverEmail = getValue("mailReceiverEmailInput").trim();
                
                console.log("메일 발송 파라미터:", {
                    reportId: sReportId,
                    year: sYear,
                    month: sMonth,
                    week: sWeek,
                    ccorgCd: sCcorgCd,
                    receiverEmail: sReceiverEmail
                });
                
                // 필수 값 검증
                const required = [
                    { value: sReportId, message: "보고서 ID는 필수 입력 항목입니다." },
                    { value: sYear, message: "연도는 필수 입력 항목입니다." },
                    { value: sMonth, message: "월은 필수 선택 항목입니다." },
                    { value: sCcorgCd, message: "조직 코드(CCORG_CD)는 필수 입력 항목입니다." },
                    { value: sReceiverEmail, message: "수신자 이메일은 필수 입력 항목입니다." }
                ];

                for (const item of required) {
                    if (!item.value) {
                        MessageToast.show(item.message);
                        return;
                    }
                }

                // 이메일 형식 검증
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(sReceiverEmail)) {
                    MessageToast.show("올바른 이메일 형식을 입력해주세요.");
                    return;
                }
                
                this._callMailAPI(sReportId, sYear, sMonth, sWeek, sCcorgCd, sReceiverEmail);
            },

            /**
             * 메일 발송 API 호출
             */
            _callMailAPI: function(sReportId, sYear, sMonth, sWeek, sCcorgCd, sReceiverEmail) {
                const sReportPeriod = sWeek ? `${sYear}-${sMonth}-W${sWeek}` : `${sYear}-${sMonth}`;
                
                const sUrl = `/odata/v4/report/send_report_mail` +
                    `(report_id='${sReportId}',report_period='${sReportPeriod}',ccorg_cd='${sCcorgCd}',receiver_email='${encodeURIComponent(sReceiverEmail)}')`;

                MessageToast.show(`${sReportId} 메일 발송을 시작합니다. (${sReportPeriod})`);

                jQuery.ajax({
                    url: sUrl,
                    type: "GET",
                    timeout: 30000,
                    success: (data) => {
                        console.log("API 응답 데이터:", data);
                        
                        // CDS Function 응답 구조 처리
                        let result;
                        if (data && data.value) {
                            result = data.value;  // 일반적인 CDS Function 응답
                        }
                        else if (data && typeof data.success !== 'undefined') {
                            result = data;  // 직접 반환된 응답
                        }
                        else {
                            console.warn("예상치 못한 응답 구조:", data);
                            MessageToast.show(`응답 형식이 올바르지 않습니다. (${sReportPeriod})`);
                            return;
                        }
                        
                        console.log("결과 객체:", result);
                        
                        // success 필드를 명시적으로 체크
                        if (result.success === true) {
                            MessageToast.show(`${result.message} (${sReportPeriod})`);
                            console.log("메일 발송 성공:", result.data);
                        }
                        else {
                            const errorMessage = result.message || "메일 발송에 실패했습니다";
                            MessageToast.show(`${errorMessage} (${sReportPeriod})`);
                            console.error("메일 발송 실패:", result.technicalError || result.errorCode);
                        }
                    },
                    error: (oError) => {
                        console.error("AJAX 요청 실패:", oError);
                        
                        let sErrorMsg = "메일 발송 중 오류가 발생했습니다";
                        
                        // 네트워크 에러 메시지 구체화
                        if (oError.status === 0) {
                            sErrorMsg = "서버에 연결할 수 없습니다. 네트워크 상태를 확인해주세요";
                        }
                        else if (oError.status >= 500) {
                            sErrorMsg = "서버 내부 오류가 발생했습니다";
                        }
                        else if (oError.status === 404) {
                            sErrorMsg = "API 엔드포인트를 찾을 수 없습니다";
                        }
                        else if (oError.responseJSON?.error?.message) {
                            sErrorMsg = oError.responseJSON.error.message;
                        }
                        
                        MessageToast.show(`❌ ${sErrorMsg} (${sReportPeriod})`);
                    }
                });
            },

            /**
             * 메일 다이얼로그용 필드 생성
             */
            _createMailDialogField: function (labelText, inputId, value, width) {
                return new HBox({
                    alignItems: "Center",
                    items: [
                        new Label({ text: labelText, width: "150px" }),
                        new Input({ 
                            id: inputId, 
                            value: value, 
                            width: width,
                            placeholder: this._getMailPlaceholderText(inputId)
                        })
                    ]
                }).addStyleClass("sapUiMediumMarginBottom");
            },

            /**
             * 메일 입력 필드별 플레이스홀더 텍스트
             */
            _getMailPlaceholderText: function(inputId) {
                switch(inputId) {
                    case "mailReportIdInput":
                        return "예: account_monthly_report";
                    case "mailCcorgCdInput":
                        return "예: 451000 (부문 코드)";
                    case "mailReceiverEmailInput":
                        return "예: manager@sk.com";
                    default:
                        return "";
                }
            },

            _createMailMonthSelect: function (selectedMonth) {
                const months = Array.from({ length: 12 }, (_, i) =>
                    new Item({
                        key: (i + 1).toString().padStart(2, '0'),
                        text: `${i + 1}월`
                    })
                );

                return new HBox({
                    alignItems: "Center",
                    items: [
                        new Label({ text: "월:", width: "150px" }),
                        new Select({ id: "mailMonthSelect", selectedKey: selectedMonth, width: "100px", items: months })
                    ]
                }).addStyleClass("sapUiMediumMarginBottom");
            },

            _createMailWeekSelect: function (selectedWeek) {
                const weeks = [
                    new Item({ key: "", text: "선택 안함 (월간)" }),
                    ...Array.from({ length: 5 }, (_, i) =>
                        new Item({ key: (i + 1).toString(), text: `${i + 1}주차 (주간)` })
                    )
                ];

                return new HBox({
                    alignItems: "Center",
                    items: [
                        new Label({ text: "주차:", width: "150px" }),
                        new Select({ id: "mailWeekSelect", selectedKey: selectedWeek, width: "150px", items: weeks })
                    ]
                }).addStyleClass("sapUiMediumMarginBottom");
            }

        });
    });