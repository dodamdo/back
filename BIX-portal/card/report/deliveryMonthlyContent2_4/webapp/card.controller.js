sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules", 
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.report.deliveryMonthlyContent2_4.card", {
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

            this._oEventBus.subscribe("aiReport", "delivery-monthly-content2-4", this._onComponentDataReceived, this);
            this._oEventBus.subscribe("aireport", "infoSet", this._dataSetting, this);
        },

        /**
         * Component별 유일한 ID 생성
         */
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
                    org_tp: this._determineOrgTp()
                });
            }
        },

        /**
         * org_tp 결정 (세션 데이터 기반)
         */
        _determineOrgTp: function() {
            let oData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");
            return oData.org_tp || "delivery";
        },

        /**
         * 세션 데이터 기반 초기 처리
         */
        _dataSetting: function () {
            let oData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
            }
            if (this.getView()._sOrgTp !== oData.org_tp) return;

            // 세션에서 컴포넌트 데이터 확인
            const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
            const sComponentId = "delivery-monthly-content2-4";
            
            if (oComponentData[sComponentId]) {
                if (this._bChartCreated && this._aMyChart.length > 0) {
                    this._updateChart(oComponentData[sComponentId].result_data);
                }
                else {
                    this._onComponentDataReceived("aiReport", sComponentId, {
                        data: oComponentData[sComponentId].result_data
                    });
                }
            }
        },

        /**
         * 차트 업데이트
         */
        _updateChart: async function (oData) {
            try {
                let aResults = await this._processChartData(oData);
                let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);

                if (!oMyChart) {
                    console.warn("차트를 찾을 수 없음, 새로 생성");
                    this._bChartCreated = false;
                    this._setChart("aiReport", "delivery-monthly-content2-4", {
                        data: oData,
                        org_tp: this._determineOrgTp()
                    });
                    return;
                }

                // Y축 최대값 계산
                let maxAmount = Math.max(...aResults.aLabor, ...aResults.aInvest, ...aResults.aExpense);
                let stepSize = maxAmount < 5_000_000_000 ? 2_000_000_000 : 5_000_000_000;
                let maxY = Math.ceil(maxAmount / stepSize) * stepSize;

                // 데이터 업데이트
                oMyChart.data.labels = aResults.aLabel;
                oMyChart.data.datasets[0].data = aResults.aLabor;
                oMyChart.data.datasets[1].data = aResults.aInvest;
                oMyChart.data.datasets[2].data = aResults.aExpense;
                oMyChart.options.scales.y.max = maxY;
                oMyChart.options.scales.y.ticks.stepSize = stepSize;
                oMyChart.config._config.options.plugins.groupLabels.labels = aResults.aTotal;
                
                oMyChart.update('none');
            } catch (error) {
                console.error("차트 업데이트 오류:", error);
            }
        },

        /**
         * 차트 생성
         */
        _setChart: async function (sChannel, sEventId, oData) {
            if (!oData || !oData.data) {
                console.warn("생성할 데이터가 없음");
                return;
            }

            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
            }

            // 총합 라벨 플러그인
            let aTotal = {
                id: "aTotal",
                afterDatasetsDraw(chart, args, pluginOptions) {
                    const ctx = chart.ctx;
                    const xScale = chart.scales.x;
                    const aTotal = chart.options.plugins.groupLabels.labels;

                    ctx.save();
                    ctx.textAlign = 'center';
                    ctx.font = 'bold 12px sans-serif';
                    ctx.fillStyle = '#222';

                    xScale.ticks.forEach((tick, i) => {
                        if (aTotal && aTotal[i] !== undefined) {
                            const x = xScale.getPixelForTick(i);
                            const y = xScale.bottom + 5;
                            const val = (aTotal[i] / 100000000).toFixed(0).toLocaleString() + "억";
                            ctx.fillText(val, x, y);
                        }
                    });
                    ctx.restore();
                }
            };

            const red = "#c40f29";
            const pink = "#fd3653";
            const lightpink = "#ff9eac";

            let oHTML = this.byId("html");
            if (!oHTML) {
                console.error("HTML 컨트롤을 찾을 수 없음");
                return;
            }

            oHTML.setContent(`<div id='${this._sContainerId}' style='width:950px; height:380px; min-height:380px'><canvas id='${this._sCanvasId}' /></div>`);
            
            setTimeout(async () => {
                try {
                    const oCanvasElement = document.getElementById(this._sCanvasId);
                    if (!oCanvasElement) {
                        console.error("Canvas 요소를 찾을 수 없음");
                        return;
                    }

                    const ctx = oCanvasElement.getContext("2d");
                    let aData = await this._processChartData(oData.data);

                    // Y축 최대값 계산
                    let maxAmount = Math.max(...aData.aLabor, ...aData.aInvest, ...aData.aExpense);
                    let stepSize = maxAmount < 5_000_000_000 ? 2_000_000_000 : 5_000_000_000;
                    let maxY = Math.ceil(maxAmount / stepSize) * stepSize;

                    let oChart = new Chart(ctx, {
                        type: "bar",
                        data: {
                            labels: aData.aLabel,
                            datasets: [
                                {
                                    label: "NB 인건비",
                                    data: aData.aLabor,
                                    backgroundColor: red,
                                    yAxisID: "y",
                                    order: 1
                                },
                                {
                                    label: "투자비",
                                    data: aData.aInvest,
                                    backgroundColor: pink,
                                    yAxisID: "y",
                                    order: 2
                                },
                                {
                                    label: "경비",
                                    data: aData.aExpense,
                                    backgroundColor: lightpink,
                                    yAxisID: "y",
                                    order: 2
                                }
                            ]
                        },
                        options: {
                            responsive: true,
                            maintainAspectRatio: false,
                            animation: false,
                            layout: {
                                padding: {
                                    top: 10,
                                    bottom: 0,
                                    left: 0,
                                    right: 0,
                                }
                            },
                            plugins: {
                                legend: {
                                    display: true,
                                    position: 'bottom',
                                    padding: 100,
                                    labels: {
                                        usePointStyle: true,
                                        padding: 30,
                                        generateLabels(chart) {
                                            return [
                                                {
                                                    text: 'NB 인건비',
                                                    fillStyle: red,
                                                    strokeStyle: red,
                                                    lineWidth: 1,
                                                    hidden: false,
                                                    datasetIndex: 0,
                                                    pointStyle: 'rect'
                                                },
                                                {
                                                    text: '투자비',
                                                    fillStyle: pink,
                                                    strokeStyle: pink,
                                                    lineWidth: 1,
                                                    hidden: false,
                                                    datasetIndex: 1,
                                                    pointStyle: 'rect'
                                                },
                                                {
                                                    text: '경비',
                                                    fillStyle: lightpink,
                                                    strokeStyle: lightpink,
                                                    lineWidth: 1,
                                                    hidden: false,
                                                    datasetIndex: 2,
                                                    pointStyle: 'rect'
                                                }
                                            ];
                                        }
                                    }
                                },
                                tooltip: {
                                    enabled: false
                                },
                                datalabels: {
                                    clip: false,
                                    color: function (context) {
                                        if (context.dataset.label === '경비') {
                                            return lightpink;
                                        }
                                        else if (context.dataset.label === '투자비') {
                                            return pink;
                                        }
                                        else if (context.dataset.label === 'NB 인건비') {
                                            return red;
                                        }
                                    },
                                    anchor: 'end',
                                    align: 'top',
                                    font: {
                                        weight: 'bold',
                                        size: 12
                                    },
                                    offset: -2,
                                    formatter: function (value, context) {
                                        let oNumberFormat = NumberFormat.getFloatInstance({
                                            groupingEnabled: true,
                                            groupingSeparator: ',',
                                            groupingSize: 3,
                                            decimals: 0
                                        });

                                        let formattedValue;
                                        if (value === 0) {
                                            formattedValue = 0;
                                        }
                                        else if (Math.abs(value) < 100_000_000) {
                                            formattedValue = (value > 0) ? 1 : -1;
                                        }
                                        else {
                                            formattedValue = Math.round(value / 100_000_000);
                                        }
                                        return oNumberFormat.format(formattedValue);
                                    }
                                },
                                groupLabels: {
                                    labels: aData.aTotal,
                                }
                            },
                            scales: {
                                x: {
                                    stacked: false,
                                    grid: {
                                        display: false
                                    },
                                    ticks: {
                                        font: {
                                            size: 10,
                                            weight: 500
                                        },
                                    }
                                },
                                y: {
                                    type: "linear",
                                    display: true,
                                    position: 'top',
                                    ticks: {
                                        callback: function (value) {
                                            if (value % 100000000 === 0) {
                                                return (value / 100000000).toLocaleString() + '억';
                                            }
                                        },
                                        stepSize: stepSize
                                    },
                                    beginAtZero: true,
                                    title: {
                                        display: true,
                                        text: '금액(억원)',
                                        padding: {
                                            top: 0,
                                            bottom: 0,
                                        }
                                    },
                                    max: maxY
                                },
                            }
                        },
                        plugins: [ChartDataLabels, aTotal],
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
         * 차트 데이터 처리
         */
        _processChartData: async function (oData) {
            if (!Array.isArray(oData) || oData.length === 0) {
                return {
                    aLabel: ["데이터 없음"],
                    aLabor: [0],
                    aInvest: [0],
                    aExpense: [0],
                    aTotal: [0]
                };
            }

            let aLabel = [];
            let aLabor = [];
            let aInvest = [];
            let aExpense = [];
            let aTotal = [];

            oData.forEach(function (result) {
                aLabel.push(result.org_name || "조직명 없음");
                
                const labor = typeof result.labor === "number" ? result.labor : 0;
                const invest = typeof result.invest === "number" ? result.invest : 0;
                const expense = typeof result.expense === "number" ? result.expense : 0;
                
                aLabor.push(labor);
                aInvest.push(invest);
                aExpense.push(expense);
                aTotal.push(expense + invest + labor);
            });

            return { aLabel, aLabor, aInvest, aExpense, aTotal };
        }
    });
});