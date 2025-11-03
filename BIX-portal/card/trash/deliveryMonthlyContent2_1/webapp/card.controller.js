sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, ODataModel, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.deliveryMonthlyContent2_1.card", {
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

            // 이벤트 구독
            this._oEventBus.subscribe("aireport", "deliContent2_1", this._setChart, this);
            this._oEventBus.subscribe("aireport", "setBusy", this._setBusy, this);

            this._setModel();
        },

        /** Component별 유일한 ID 생성 */
        _createId: function () {
            this._sCanvasId = this.createId("canvas");
            this._sContainerId = this.createId("container");
            this._iMinHeight = 400;
        },

        _updateChart: async function (sChannel, sEventId, oData) {
            if (this.getView()._sOrgTp !== oData.org_tp) return;

            const aResults = await this._dataSetting(oData.data);
            const oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);
            if (!oMyChart) return;

            oMyChart.data.labels = aResults.aLabel;

            // 0: 누계 마진율(라인)
            oMyChart.data.datasets[0].data = aResults.aMarginRate;

            // [주석 처리] 목표 마진율(라인) 제거에 따라 더 이상 세팅하지 않음
            // oMyChart.data.datasets[1].data = aResults.aMarginRateTarget;

            // Sales Stack (stack:1)
            // 1: empty(매출) 라벨 표기용
            oMyChart.data.datasets[1].data = aResults.aEmpty;
            // 2: 누계 실적(매출)
            oMyChart.data.datasets[2].data = aResults.aSales;
            // 3: 목표 실적(매출) - 잔여(= target - actual)
            oMyChart.data.datasets[3].data = aResults.aSalesTarget;

            // Margin Stack (stack:2)
            // 4: empty(마진) 라벨 표기용
            oMyChart.data.datasets[4].data = aResults.aEmpty;
            // 5: 누계 실적(마진)
            oMyChart.data.datasets[5].data = aResults.aMargin;
            // 6: 목표 실적(마진) - 잔여(= target - actual)
            oMyChart.data.datasets[6].data = aResults.aMarginTarget;

            oMyChart.update();
            this.dataLoad();
        },

        _setChart: async function (sChannel, sEventId, oData) {
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
            }
            if (this.getView()._sOrgTp !== oData.org_tp) return;

            // 카드
            const oCard = this.getOwnerComponent().oCard;

            // Card 높이를 컨테이너 높이와 동일하게 구성
            const sCardId = oCard.getId();
            const oParentElement = document.getElementById(sCardId).parentElement;
            const iBoxWidth = Math.floor(oParentElement.clientWidth / window.innerWidth * 90);
            const iBoxHeight = Math.floor(oParentElement.clientHeight / window.innerHeight * 90);

            const orange = "#ff7a01";
            const red = "#ea002d";
            const lightGray = "#EDF0F4";
            const gray = "#595959";

            const oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:950px; height:400px; min-height:400px'><canvas id='${this._sCanvasId}' /></div>`);
            oHTML.attachEventOnce("afterRendering", async function () {
                // 차트 구성
                const ctx = /** @type {HTMLCanvasElement} */ (document.getElementById(this._sCanvasId)).getContext("2d");
                // 데이터 가공
                const aData = await this._dataSetting(oData.data);

                // 이미 같은 org_tp에 대해 차트가 만들어진 경우 Return
                const bSetChart = this._aMyChart.find(oChart => oChart.org_tp === oData.org_tp);
                if (!!bSetChart) return;

                const oChart = new Chart(ctx, {
                    type: "bar",
                    data: {
                        labels: aData.aLabel,
                        datasets: [
                            // 0) 누계 마진율(라인)
                            {
                                label: "당월 누계 마진율",
                                data: aData.aMarginRate,
                                backgroundColor: orange,
                                borderColor: orange,
                                type: "line",
                                yAxisID: 'y1',
                                datalabels: {
                                    color: orange,
                                    offset: -25,
                                    size: 12,
                                },
                                fill: false,
                                pointBackgroundColor: orange,
                                pointBorderColor: "white",
                                pointBorderWidth: 3,
                                pointRadius: 4,
                            },

                            // [주석 처리] 1) 목표 마진율(라인, 점선)
                            // {
                            //     label: "목표 마진율",
                            //     data: aData.aMarginRateTarget,
                            //     backgroundColor: gray,
                            //     borderColor: gray,
                            //     type: "line",
                            //     yAxisID: 'y1',
                            //     borderWidth: 2,
                            //     borderDash: [5, 5],
                            //     fill: false,
                            // },

                            // 1) 매출 라벨용 더미
                            {
                                label: "empty(매출)",
                                data: aData.aEmpty,
                                yAxisId: "y",
                                stack: 1,
                                datalabels: {
                                    color: "black",
                                    offset: 18,
                                    size: 15,
                                    anchor: 'start',
                                    align: 'bottom',
                                    display: true
                                },
                            },
                            // 2) 누계 실적(매출)
                            {
                                label: "누계 실적(매출)",
                                data: aData.aSales,
                                backgroundColor: red,
                                yAxisID: "y",
                                stack: 1,
                                datalabels: {
                                    color: "red",
                                    offset: 0,
                                    size: 15,
                                    align: 'bottom',
                                },
                            },
                            // 3) 목표 실적(매출) - 잔여
                            {
                                label: "목표 실적(매출)",
                                data: aData.aSalesTarget,
                                backgroundColor: lightGray,
                                yAxisID: "y",
                                stack: 1,
                                datalabels: {
                                    color: red,
                                    offset: -20,
                                    size: 15,
                                    display: false
                                },
                            },
                            // 4) 마진 라벨용 더미
                            {
                                label: "empty(마진)",
                                data: aData.aEmpty,
                                yAxisId: "y",
                                stack: 2,
                                datalabels: {
                                    color: "black",
                                    offset: 18,
                                    size: 15,
                                    anchor: 'start',
                                    align: 'bottom',
                                    display: true
                                },
                            },
                            // 5) 누계 실적(마진)
                            {
                                label: "누계 실적(마진)",
                                data: aData.aMargin,
                                backgroundColor: "pink",
                                yAxisID: "y",
                                stack: 2,
                                datalabels: {
                                    color: "pink",
                                    offset: 0,
                                    size: 15,
                                },
                            },
                            // 6) 목표 실적(마진) - 잔여
                            {
                                label: "목표 실적(마진)",
                                data: aData.aMarginTarget,
                                backgroundColor: lightGray,
                                yAxisID: "y",
                                stack: 2,
                                datalabels: {
                                    color: red,
                                    offset: -20,
                                    size: 15,
                                },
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
                                    padding: 5,
                                    usePointStyle: true,
                                    generateLabels(chart) {
                                        return [
                                            {
                                                text: '당월 누계 마진율',
                                                fillStyle: orange,
                                                strokeStyle: orange,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 0, // 라인(누계)
                                                pointStyle: 'line',
                                                pointBackgroundColor: orange,
                                                pointBorderColor: "white",
                                                pointBorderWidth: 3,
                                                pointRadius: 6,
                                            },
                                            // [주석 처리] 목표 마진율 범례
                                            // {
                                            //     text: '목표 마진율',
                                            //     fillStyle: gray,
                                            //     strokeStyle: gray,
                                            //     lineWidth: 1,
                                            //     hidden: false,
                                            //     datasetIndex: 1,
                                            //     pointStyle: 'line',
                                            //     pointBackgroundColor: gray,
                                            //     pointBorderColor: "white",
                                            //     pointBorderWidth: 3,
                                            //     pointRadius: 6,
                                            // },
                                            {
                                                // 목표 실적(막대, 연한 회색) - 매출 기준으로 대표
                                                text: '목표 실적',
                                                fillStyle: lightGray,
                                                strokeStyle: lightGray,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 3, // ← 목표 매출(잔여) 시리즈(인덱스 변경 주의)
                                                pointStyle: 'rect'
                                            },
                                            {
                                                // 누계 실적(막대, 빨강) - 매출 기준 대표
                                                text: '누계 실적',
                                                fillStyle: red,
                                                strokeStyle: red,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 2, // ← 누계 매출 시리즈(인덱스 변경 주의)
                                                pointStyle: 'rect'
                                            }
                                        ];
                                    }
                                }
                            },
                            datalabels: {
                                clip: false,
                                display: function (context) {
                                    // [정리] 목표 마진율 라인은 없으므로 해당 분기 제거
                                    // if (context.dataset.label === '목표 마진율') return false;

                                    // 목표 실적(마진/매출) 막대는 기본 라벨 숨김(위에서 false 처리)
                                    if (context.dataset.label === '목표 실적(마진)') {
                                        // 인덱스 변경: 6
                                        if (context.chart.data.datasets[6].data[context.dataIndex]) return false;
                                    }
                                    if (context.dataset.label === '목표 실적(매출)') {
                                        // 인덱스 변경: 3
                                        if (context.chart.data.datasets[3].data[context.dataIndex]) return false;
                                    }
                                    return true;
                                },
                                color: red,
                                anchor: 'start',
                                align: 'bottom',
                                font: { weight: 'bold', size: 12 },
                                offset: -3,
                                formatter: function (value, context) {
                                    const label = context.dataset.label;

                                    // 섹션 라벨
                                    if (label === 'empty(마진)') return "마진";
                                    if (label === 'empty(매출)') return "매출";

                                    // 라인(누계 마진율) 표기
                                    if (label === '당월 누계 마진율') {
                                        if (value == null || isNaN(value)) return null;
                                        const nf = NumberFormat.getFloatInstance({
                                            groupingEnabled: true, groupingSeparator: ',', groupingSize: 3, decimals: 2
                                        });
                                        return nf.format(value) + "%";
                                    }

                                    // 금액 표기 (억 단위)
                                    if (value === 0 || value == null) return null;
                                    const nf2 = NumberFormat.getFloatInstance({
                                        groupingEnabled: true, groupingSeparator: ',',
                                        groupingSize: 3, decimals: 0
                                    });
                                    // 1억 미만이면 라벨 숨김
                                    if (typeof value !== "number" || value < 100000000) return null;
                                    return nf2.format(value / 100000000);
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
                                    padding: 35,
                                    font: { size: 13, weight: 500 },
                                }
                            },
                            y: {
                                type: "linear",
                                display: true,
                                position: 'left',
                                stacked: true,
                                ticks: {
                                    callback: function (value) {
                                        if (value % 100000000 === 0) {
                                            return (value / 100000000).toLocaleString() + '억';
                                        }
                                    }
                                },
                                beginAtZero: true,
                                min: 0,
                                title: { display: false },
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
                this._oEventBus.subscribe("aireport", "deliContent2_1", this._updateChart, this);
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
         * - sale, margin은 누계(YTD) 값으로 들어온다고 가정
         * - 누계 마진율 = margin / sale * 100
         * - 목표 막대는 "잔여(target - actual)"를 표시 (스택으로 목표 달성 표현)
         */
        _dataSetting: async function (oData) {
            const aResults = oData;
            const aLabel = [];
            const aSales = [];
            const aSalesTarget = [];
            const aMargin = [];
            const aMarginTarget = [];
            const aMarginRate = [];
            const aMarginRateTarget = []; // [계산 유지] 사용하진 않지만 향후를 위해 유지
            const aEmpty = [];

            aResults.forEach(function (result) {
                aLabel.push(result.org_name);

                // 누계 값
                const sale = typeof result.sale === "number" ? result.sale : 0;
                const margin = typeof result.margin === "number" ? result.margin : 0;
                const saleTarget = typeof result.sale_target === "number" ? result.sale_target : 0;
                const marginTarget = typeof result.margin_target === "number" ? result.margin_target : 0;

                aSales.push(sale);
                aMargin.push(margin);

                // 목표 막대는 잔여 표현(= target - actual, 최소 0)
                aSalesTarget.push(Math.max(saleTarget - sale, 0));
                aMarginTarget.push(Math.max(marginTarget - margin, 0));

                // 누계 마진율
                aMarginRate.push(sale !== 0 ? (margin / sale) * 100 : null);
                // 목표 마진율(계산만 유지, 미표시)
                aMarginRateTarget.push(saleTarget !== 0 ? (marginTarget / saleTarget) * 100 : null);

                aEmpty.push(0);
            });

            return { aLabel, aSales, aSalesTarget, aMargin, aMarginTarget, aMarginRate, aMarginRateTarget, aEmpty };
        },

        _setData: async function () {
            const oData = JSON.parse(sessionStorage.getItem("aiReport"));
            // 파라미터
            const iYear = oData.year;
            const sMonth = oData.month;
            const sOrgId = oData.orgId;
            const sType = oData.type;

            const oModel = new ODataModel({
                serviceUrl: "../odata/v4/pl_api/",
                synchronizationMode: "None",
                operationMode: "Server"
            });

            const sPath = `/get_actual_m_sale_org_pl(year='${iYear}',month='${sMonth}',org_id='${sOrgId}',org_tp='${sType}')`;

            let aData;
            await Promise.all([
                oModel.bindContext(sPath).requestObject(),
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
