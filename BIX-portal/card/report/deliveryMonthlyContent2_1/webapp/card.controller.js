sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.report.deliveryMonthlyContent2_1.card", {
        _sCanvasId: undefined,
        _sContainerId: undefined,
        _oEventBus: EventBus.getInstance(),
        _aMyChart: [],
        _sOrgTp: undefined,
        _bChartCreated: false,

        onInit: function () {
            this._createId();
            
            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });
            
            this._oEventBus.subscribe("aiReport", "delivery-monthly-content2-1", this._onComponentDataReceived, this);
        },

        _createId: function () {
            this._sCanvasId = this.createId("canvas");
            this._sContainerId = this.createId("container");
            this._iMinHeight = 400;
        },

        /**
         * 컴포넌트 데이터 수신 처리
         */
        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            if (!oEventData || !oEventData.data) {
                console.warn("유효하지 않은 데이터");
                return;
            }

            // 차트가 이미 생성되어 있으면 업데이트, 아니면 새로 생성
            if (this._bChartCreated && this._aMyChart.length > 0) {
                this._updateChart(oEventData.data);
            }
            else {
                this._setChart("aiReport", sEventId, {
                    data: oEventData.data,
                    org_tp: "delivery"
                });
            }
        },

        /**
         * 차트 업데이트 함수
         */
        _updateChart: async function (oData) {
            try {
                const aResults = await this._dataSetting(oData);
                const oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);
                
                if (!oMyChart) {
                    console.warn("차트를 찾을 수 없음, 새로 생성");
                    this._bChartCreated = false;
                    this._setChart("aiReport", "delivery-monthly-content2-1", {
                        data: oData,
                        org_tp: "delivery"
                    });
                    return;
                }

                // 데이터만 업데이트 (구조는 유지)
                oMyChart.data.labels = aResults.aLabel;
                oMyChart.data.datasets[0].data = aResults.aMarginRate;
                oMyChart.data.datasets[1].data = aResults.aEmpty;
                oMyChart.data.datasets[2].data = aResults.aSales;
                oMyChart.data.datasets[3].data = aResults.aSalesTarget;
                oMyChart.data.datasets[4].data = aResults.aEmpty;
                oMyChart.data.datasets[5].data = aResults.aMargin;
                oMyChart.data.datasets[6].data = aResults.aMarginTarget;

                oMyChart.update('none');
                
            } catch (error) {
                console.error("차트 업데이트 오류:", error);
            }
        },

        /**
         * 차트 생성 함수
         */
        _setChart: async function (sChannel, sEventId, oData) {
            if (!oData || !oData.data) {
                console.warn("생성할 데이터가 없음");
                return;
            }

            // org_tp 설정
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
            }
            
            const orange = "#ff7a01";
            const red = "#ea002d";
            const lightGray = "#EDF0F4";

            const oHTML = this.byId("html");
            if (!oHTML) {
                console.error("HTML 컨트롤을 찾을 수 없음");
                return;
            }

            // HTML 컨텐츠 설정
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:950px; height:400px; min-height:400px'><canvas id='${this._sCanvasId}' /></div>`);
            
            setTimeout(async () => {
                try {
                    const oCanvasElement = document.getElementById(this._sCanvasId);
                    if (!oCanvasElement) {
                        console.error("Canvas 요소를 찾을 수 없음");
                        return;
                    }
                    
                    const ctx = oCanvasElement.getContext("2d");
                    const aData = await this._dataSetting(oData.data);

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
                                // 1) 매출 라벨용 더미
                                {
                                    label: "empty(매출)",
                                    data: aData.aEmpty,
                                    yAxisId: "y",
                                    stack: 1,
                                    backgroundColor: "transparent",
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
                                    backgroundColor: "transparent",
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
                            animation: false,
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
                                                    datasetIndex: 0,
                                                    pointStyle: 'line',
                                                    pointBackgroundColor: orange,
                                                    pointBorderColor: "white",
                                                    pointBorderWidth: 3,
                                                    pointRadius: 6,
                                                },
                                                {
                                                    text: '목표 실적',
                                                    fillStyle: lightGray,
                                                    strokeStyle: lightGray,
                                                    lineWidth: 1,
                                                    hidden: false,
                                                    datasetIndex: 3,
                                                    pointStyle: 'rect'
                                                },
                                                {
                                                    text: '누계 실적',
                                                    fillStyle: red,
                                                    strokeStyle: red,
                                                    lineWidth: 1,
                                                    hidden: false,
                                                    datasetIndex: 2,
                                                    pointStyle: 'rect'
                                                }
                                            ];
                                        }
                                    }
                                },
                                datalabels: {
                                    clip: false,
                                    display: function (context) {
                                        if (context.dataset.label === '목표 실적(마진)') {
                                            if (context.chart.data.datasets[6].data[context.dataIndex]) return false;
                                        }
                                        if (context.dataset.label === '목표 실적(매출)') {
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
                    this._aMyChart.push(oChart);
                    this._bChartCreated = true;
                    
                } catch (error) {
                    console.error("차트 생성 오류:", error);
                }
            }, 100);
        },

        /**
         * 데이터 가공 함수
         */
        _dataSetting: async function (oData) {
            // 데이터가 없는 경우 빈 배열 처리
            if (!oData || !Array.isArray(oData) || oData.length === 0) {
                return {
                    aLabel: [],
                    aSales: [],
                    aSalesTarget: [],
                    aMargin: [],
                    aMarginTarget: [],
                    aMarginRate: [],
                    aMarginRateTarget: [],
                    aEmpty: []
                };
            }

            const aResults = oData;
            const aLabel = [];
            const aSales = [];
            const aSalesTarget = [];
            const aMargin = [];
            const aMarginTarget = [];
            const aMarginRate = [];
            const aMarginRateTarget = [];
            const aEmpty = [];

            aResults.forEach(function (result) {
                aLabel.push(result.org_name || "조직명 없음");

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
        }
    });
});