sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, ODataModel, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.allMonthlyContent2_2.card", {
        _sCanvasId: undefined,
        _sContainerId: undefined,
        _oEventBus: EventBus.getInstance(),
        _aMyChart: [],
        _sOrgTp: undefined,

        onInit: function () {
            // component별 id 설정
            this._createId();
            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });
            // 차트 설정
            this._oEventBus.subscribe("aireport", "allContent2_2", this._setChart, this);
            this._oEventBus.subscribe("aireport", "setBusy", this._setBusy, this);
            this._setModel();
        },

        /**
         * Component별 유일한 ID 생성
         */
        _createId: function () {
            this._sCanvasId = this.createId("canvas");
            this._sContainerId = this.createId("container");
            this._iMinHeight = 400;
        },

        _updateChart: async function (sChannel, sEventId, oData) {
            if (this.getView()._sOrgTp !== oData.org_tp) return;

            let aResults = await this._dataSetting(oData.data);
            let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);

            oMyChart.data.labels = aResults.aLabel;
            // ✅ 라인(누계 마진율) 데이터 정확히 주입
            oMyChart.data.datasets[0].data = aResults.aMarginRate;
            oMyChart.data.datasets[1].data = aResults.aEmpty;        // empty(매출)
            oMyChart.data.datasets[2].data = aResults.aSales;        // 누계 매출
            oMyChart.data.datasets[3].data = aResults.aSalesTarget;  // 목표 매출
            oMyChart.data.datasets[4].data = aResults.aEmpty;        // empty(마진)
            oMyChart.data.datasets[5].data = aResults.aMargin;       // 누계 마진
            oMyChart.data.datasets[6].data = aResults.aMarginTarget; // 목표 마진

            this.dataLoad();
            oMyChart.update();
        },

        _setChart: async function (sChannel, sEventId, oData) {
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
            }
            if (this.getView()._sOrgTp !== oData.org_tp) return;

            // 카드
            const oCard = this.getOwnerComponent().oCard;

            // Card 높이를 컨테이너 높이와 동일하게 구성
            let sCardId = oCard.getId();
            let oParentElement = document.getElementById(sCardId).parentElement;
            let iBoxWidth = Math.floor(oParentElement.clientWidth / window.innerWidth * 90);
            let iBoxHeight = Math.floor(oParentElement.clientHeight / window.innerHeight * 90);

            let orange = "#ff7a01";
            let gray = "#595959";
            let red = "#c40f29";
            let lightGray = "#edf0f4";

            let oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:950px; height:380px; min-height:380px'><canvas id='${this._sCanvasId}' /></div>`);
            oHTML.attachEventOnce("afterRendering", async function () {
                // 차트 구성
                const ctx = /** @type {HTMLCanvasElement} */ (document.getElementById(this._sCanvasId)).getContext("2d");
                // 데이터 요청
                let aData = await this._dataSetting(oData.data);

                // 이미 같은 org_tp에 대해 차트가 만들어진 경우 Return
                let bSetChart = this._aMyChart.find(oChart => oChart.org_tp === oData.org_tp);
                if (!!bSetChart) return;

                let oChart = new Chart(ctx, {
                    type: "bar",
                    data: {
                        labels: aData.aLabel,
                        datasets: [
                            {
                                // ✅ 라벨 변경: 당월 누계 마진율
                                label: "당월 누계 마진율",
                                data: aData.aMarginRate,     // 누계 마진율(YTD)
                                backgroundColor: orange,
                                borderColor: orange,
                                type: "line",
                                yAxisID: 'y1',
                                datalabels: {
                                    color: orange,
                                    offset: -35,
                                    size: 8,
                                },
                                fill: false,
                                pointBackgroundColor: orange,
                                pointBorderColor: "white",
                                pointBorderWidth: 3,
                                pointRadius: 4,
                            },
                            /*
                            {
                                label: "목표 마진율",
                                data: aData.aMarginRateTarget, // (필요 시 사용)
                                backgroundColor: gray,
                                borderColor: gray,
                                borderWidth: 2,
                                borderDash: [5, 5],
                                type: "line",
                                yAxisID: 'y1'
                            },
                            */
                            {
                                label: "empty(매출)",
                                data: aData.aEmpty,
                                yAxisId: "y",
                                stack: 1,
                                datalabels: {
                                    color: "black",
                                    offset: 16,
                                    size: 12,
                                    anchor: 'start',
                                    align: 'bottom'
                                },
                            },
                            {
                                // ✅ 누계 표기 반영
                                label: "누계 실적(매출)",
                                data: aData.aSales,
                                backgroundColor: red,
                                yAxisID: "y",
                                stack: 1,
                                datalabels: {
                                    color: red,
                                    offset: 0,
                                    size: 12,
                                },
                            },
                            {
                                label: "목표 실적(매출)",
                                data: aData.aSalesTarget,
                                backgroundColor: lightGray,
                                yAxisID: "y",
                                stack: 1,
                            },
                            {
                                label: "empty(마진)",
                                data: aData.aEmpty,
                                yAxisId: "y",
                                stack: 2,
                                datalabels: {
                                    color: "black",
                                    offset: 16,
                                    size: 12,
                                    anchor: 'end',
                                    align: 'bottom'
                                },
                            },
                            {
                                // ✅ 누계 표기 반영
                                label: "누계 실적(마진)",
                                data: aData.aMargin,
                                backgroundColor: "#ff9eac",
                                yAxisID: "y",
                                stack: 2,
                                datalabels: {
                                    color: "#ff9eac",
                                    offset: 0,
                                    size: 12,
                                },
                            },
                            {
                                label: "목표 실적(마진)",
                                data: aData.aMarginTarget,
                                backgroundColor: lightGray,
                                yAxisID: "y",
                                stack: 2,
                            },
                        ]
                    },

                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        layout: {
                            padding: { top: 40, bottom: 0, left: 0, right: 0 }
                        },
                        plugins: {
                            legend: {
                                display: true,
                                position: 'bottom',
                                labels: {
                                    usePointStyle: true,
                                    generateLabels(chart) {
                                        return [
                                            /*
                                            {
                                                text: '목표 마진율',
                                                fillStyle: gray,
                                                strokeStyle: gray,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 1,
                                                pointStyle: 'line'
                                            },
                                            */
                                            {
                                                text: '목표 실적',
                                                fillStyle: lightGray,
                                                strokeStyle: lightGray,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 3, // 목표(매출)
                                                pointStyle: 'rect'
                                            },
                                            {
                                                text: '누계 매출',
                                                fillStyle: red,
                                                strokeStyle: red,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 2,
                                                pointStyle: 'rect'
                                            },
                                            {
                                                text: '누계 마진',
                                                fillStyle: "#ff9eac",
                                                strokeStyle: "#ff9eac",
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 5,
                                                pointStyle: 'rect'
                                            },
                                            {
                                                // ✅ 범례 텍스트도 누계 문구로 통일
                                                text: '당월 누계 마진율',
                                                fillStyle: orange,
                                                strokeStyle: orange,
                                                lineWidth: 2,
                                                hidden: false,
                                                datasetIndex: 0,
                                                pointStyle: 'line'
                                            }
                                        ];
                                    }
                                }
                            },
                            tooltip: { enabled: false },
                            datalabels: {
                                clip: false,
                                display: function (context) {
                                    if (context.dataset.label === '목표 실적(마진)') return false;
                                    if (context.dataset.label === '목표 실적(매출)') return false;
                                    return true;
                                },
                                color: '#c40f29',
                                anchor: 'start',
                                align: 'bottom',
                                font: { weight: 'bold', size: 12 },
                                offset: -3,
                                formatter: function (value, context) {
                                    // ✅ 누계 마진율 포맷팅 + null/NaN 안전 처리
                                    if (context.dataset.label === '당월 누계 마진율') {
                                        if (value == null || isNaN(value)) return null;
                                        var oNumberFormat = NumberFormat.getFloatInstance({
                                            groupingEnabled: true,
                                            groupingSeparator: ',',
                                            groupingSize: 3,
                                            decimals: 2
                                        });
                                        return oNumberFormat.format(value) + "%";
                                    } else {
                                        if (context.dataset.label === 'empty(마진)') {
                                            return "마진";
                                        } else if (context.dataset.label === 'empty(매출)') {
                                            return "매출";
                                        }
                                        var oNumberFormat2 = NumberFormat.getFloatInstance({
                                            groupingEnabled: true,
                                            groupingSeparator: ',',
                                            groupingSize: 3,
                                            decimals: 0
                                        });
                                        if (typeof value !== "number" || value < 100000000) {
                                            return null;
                                        } else {
                                            return oNumberFormat2.format(value / 100000000);
                                        }
                                    }
                                }
                            }
                        },
                        scales: {
                            x: {
                                stacked: true,
                                barPercentage: 1,
                                categoryPercentage: 1,
                                grid: { display: false },
                                ticks: {
                                    padding: 30,
                                    font: { size: 13, weight: 500 }
                                }
                            },
                            y: {
                                type: "linear",
                                display: true,
                                position: 'left',
                                stacked: true,
                                grid: { display: false },
                                ticks: {
                                    callback: function (value) {
                                        if (value % 100000000 === 0) {
                                            return (value / 100000000).toLocaleString() + '억';
                                        }
                                    }
                                },
                                beginAtZero: true,
                                min: 0,
                                title: { display: false }
                            },
                            y1: {
                                type: "linear",
                                display: true,
                                grid: { display: false },
                                position: 'right',
                                ticks: {
                                    callback: function (value) { return value + '%'; }
                                },
                                title: { display: false }
                            }
                        }
                    },
                    plugins: [ChartDataLabels],
                });

                oChart.org_tp = oData.org_tp;
                this._aMyChart?.push(oChart);
                this._oEventBus.subscribe("aireport", "allContent2_2", this._updateChart, this);
                this.dataLoad();
            }.bind(this));

            this.getView().getModel("ui").setProperty("/bBusyFlag", false);
            this.byId("cardContent").setBusy(false);
        },

        dataLoad: function () {
            const oEventBus = sap.ui.getCore().getEventBus();
            oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getViewName()
            });
        },

        _ovserveResize: function (oElement, i) {
            if (!this._resizeObserver) {
                this._resizeObserver = new ResizeObserver(() => {
                    this._oMyChart[i].resize();
                });
            }
        },

        /**
         * 데이터 가공
         * - 매출/마진은 누계(YTD) 값이 들어온다고 가정
         * - 누계 마진율 = margin / sale * 100
         * - (선택) 누계 목표 마진율 = margin_target / sale_target * 100
         */
        _dataSetting: async function (oData) {
            let aResults = oData;
            let aSales = [];
            let aSalesTarget = [];
            let aMargin = [];
            let aMarginTarget = [];
            let aMarginRate = [];
            let aMarginRateTarget = [];
            let aLabel = [];
            let aEmpty = [];

            aResults.forEach(function (result) {
                aLabel.push(result.org_name);

                // 누계 금액
                aSales.push(result.sale);
                aSalesTarget.push(result.sale_target);
                aMargin.push(result.margin);
                aMarginTarget.push(result.margin_target);

                // ✅ 누계 마진율 계산 (0/NaN 방지)
                const sale = typeof result.sale === "number" ? result.sale : 0;
                const margin = typeof result.margin === "number" ? result.margin : 0;
                const rate = sale !== 0 ? (margin / sale) * 100 : null;
                aMarginRate.push(rate);

                // (선택) 누계 목표 마진율
                const saleTarget = typeof result.sale_target === "number" ? result.sale_target : 0;
                const marginTarget = typeof result.margin_target === "number" ? result.margin_target : 0;
                const rateTarget = saleTarget !== 0 ? (marginTarget / saleTarget) * 100 : null;
                aMarginRateTarget.push(rateTarget);

                aEmpty.push(0);
            });

            return { aLabel, aMargin, aSales, aSalesTarget, aMarginTarget, aMarginRate, aMarginRateTarget, aEmpty };
        },

        _setData: async function () {
            let oData = JSON.parse(sessionStorage.getItem("aiReport"));
            // 파라미터
            let iYear = oData.year;
            let sMonth = oData.month;
            let sOrgId = oData.orgId;
            let sType = oData.type;

            const oModel = new ODataModel({
                serviceUrl: "../odata/v4/pl_api/",
                synchronizationMode: "None",
                operationMode: "Server"
            });

            let sOrgPath = `/get_actual_m_sale_org_pl(year='${iYear}',month='${sMonth}',org_id='${sOrgId}')`;

            let aData;
            await Promise.all([
                oModel.bindContext(sOrgPath).requestObject(),
            ]).then(function (aResults) {
                aData = aResults[0].value;
            }.bind(this))
            .catch((oErr) => {
                Module.displayStatusForError(this.getOwnerComponent().oCard, oErr, this.byId("cardContent"));
            });
            return aData;
        },

        _setModel: function () {
            this.getView().setModel(new JSONModel({ bBusyFlag: true }), "ui");
        },

        _setBusy: function () {
            this.getView().setModel(new JSONModel({ bBusyFlag: true }), "ui");
        },
    });
});
