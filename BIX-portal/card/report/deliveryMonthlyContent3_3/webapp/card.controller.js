sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.report.deliveryMonthlyContent3_3.card", {
        _sCanvasId: undefined,
        _sContainerId: undefined,
        _oEventBus: EventBus.getInstance(),
        _aMyChart: [],
        _sOrgTp: undefined,

        onInit: function () {
            this._createId();

            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });

            this._oEventBus.subscribe("aiReport", "delivery-monthly-content3-3", this._onComponentDataReceived, this);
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
            console.log("컴포넌트 데이터 수신:", sEventId, oEventData);
            
            // 받은 데이터를 현재 카드에 적용
            this._setChart(null, null, { data: oEventData.data });
        },

        _updateChart: async function (oDataResult) {
            let aResults = await this._dataSetting(oDataResult.data);

            // total (target) 값이 없을경우 실적 + 추정치에 합산보다 높은 금액을 최대치로 y 값 맥스 설정
            let maxTotal = 0, iYAxisMax;

            if (aResults.aTotal && aResults.aTotal.some(val => val && val > 0)) {
                maxTotal = Math.max(...aResults.aTotal)
            }
            else if (aResults.aActual && aResults.aActual.length > 0 &&
                aResults.aPlan && aResults.aPlan.length > 0) {
                const actualSum = aResults.aActual.reduce((sum, val) => {
                    return sum + (typeof val === 'number' && !isNaN(val) ? Math.round(val) : 0)
                }, 0)
                const planSum = aResults.aPlan.reduce((sum, val) => {
                    return sum + (typeof val === 'number' && !isNaN(val) ? Math.round(val) : 0)
                }, 0)
                maxTotal = actualSum + planSum;
            }
            else {
                maxTotal = 10000;
            }

            if (maxTotal < 1000) {
                iYAxisMax = Math.max(100, Math.ceil(maxTotal / 200) * 200);
            }
            else {
                iYAxisMax = Math.ceil(maxTotal / 10000) * 10000;
            }

            let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);
            if (oMyChart) {
                oMyChart.data.labels = aResults.aLabel
                oMyChart.data.datasets[0].data = aResults.aEmpty
                oMyChart.data.datasets[1].data = aResults.aActual
                oMyChart.data.datasets[2].data = aResults.aPlan
                oMyChart.data.datasets[3].data = aResults.aTotal
                oMyChart.options.scales.y.max = iYAxisMax

                // 파라미터
                let oData = JSON.parse(sessionStorage.getItem("aiReport"));
                let sMonth = Number(oData.month)
                let actualText, planText;
                if (sMonth === 1) {
                    actualText = `실적(${sMonth}월)`
                    planText = `추정치(${Number(sMonth) + 1}~12월)`
                }
                else if (sMonth === 12) {
                    actualText = `실적(1~${sMonth}월)`
                    planText = `추정치(-)`
                }
                else {
                    actualText = `실적(1~${sMonth}월)`
                    planText = `추정치(${Number(sMonth) + 1}~12월)`
                }
                oMyChart.options.layout = {
                    padding: {
                    top: 30,
                    bottom: 5,
                    left: 5,
                    right: 5
                    }
                };

                oMyChart.options.plugins.legend.labels.generateLabels =
                    function (chart) {
                        return [
                            {
                                text: '연간 추정',
                                fillStyle: '#eee',
                                strokeStyle: '#eee',
                                lineWidth: 1,
                                hidden: false,
                                datasetIndex: 0,
                                pointStyle: 'rect'
                            },
                            {
                                text: actualText,
                                fillStyle: '#c40f29',
                                strokeStyle: '#c40f29',
                                lineWidth: 1,
                                hidden: false,
                                datasetIndex: 1,
                                pointStyle: 'rect'
                            },
                            {
                                text: planText,
                                fillStyle: '#ff9eac',
                                strokeStyle: '#ff9eac',
                                lineWidth: 1,
                                hidden: false,
                                datasetIndex: 2,
                                pointStyle: 'rect'
                            }
                        ]
                    }

                oMyChart.update();
            }
        },

        _setChart: async function (sChannel, sEventId, oDataResult) {
            // 이미 차트가 존재하는 경우 업데이트만 수행
            if (this._aMyChart.length > 0) {
                this._updateChart(oDataResult);
                return;
            }

            const oCard = this.getOwnerComponent().oCard;

            // 커스텀 플러그인: 막대의 윗부분에서 오른쪽으로 선 긋기
            let connectorPlugin = {
                id: 'barConnector',
                afterDatasetsDraw(chart) {
                    let { ctx, chartArea: { top, bottom }, scales: { x, y } } = chart;

                    let datasetMeta = chart.getDatasetMeta(1);
                    let datasetMeta2 = chart.getDatasetMeta(2);
                    ctx.save();
                    ctx.strokeStyle = '#ddd';
                    ctx.setLineDash([2, 2])
                    ctx.lineWidth = 1;

                    for (let i = 0; i < datasetMeta.data.length - 1; i++) {
                        let curr = datasetMeta.data[i];
                        let next = datasetMeta.data[i + 1];

                        let currX = curr.x + curr.width / 2;
                        let currY = curr.y;
                        let nextX = next.x - next.width / 2;
                        let nextY = next.y;

                        ctx.beginPath();
                        ctx.moveTo(currX, currY);
                        ctx.lineTo(nextX, currY);
                        ctx.stroke();
                    }

                    for (let i = 0; i < datasetMeta2.data.length - 1; i++) {
                        let curr = datasetMeta2.data[i];
                        let next = datasetMeta2.data[i + 1];

                        let currX = curr.x + curr.width / 2;
                        let currY = curr.y;
                        let nextX = next.x - next.width / 2;
                        let nextY = next.y;

                        ctx.beginPath();
                        ctx.moveTo(currX, currY);
                        ctx.lineTo(nextX, currY);
                        ctx.stroke();
                    }

                    ctx.restore();
                }
            };

            // 파라미터
            let oData = JSON.parse(sessionStorage.getItem("aiReport"));
            let sMonth = Number(oData.month)
            let actualText, planText;
            if (sMonth === 1) {
                actualText = `실적(${sMonth}월)`
                planText = `추정치(${Number(sMonth) + 1}~12월)`
            }
            else if (sMonth === 12) {
                actualText = `실적(1~${sMonth}월)`
                planText = `추정치(-)`
            }
            else {
                actualText = `실적(1~${sMonth}월)`
                planText = `추정치(${Number(sMonth) + 1}~12월)`
            }

            let oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:950px; height:380px; min-height:380px'><canvas id='${this._sCanvasId}' /></div>`);
            oHTML.attachEventOnce("afterRendering", async function () {
                const ctx = document.getElementById(this._sCanvasId).getContext("2d");
                let aData = await this._dataSetting(oDataResult.data);

                // total (target) 값이 없을경우 실적 + 추정치에 합산보다 높은 금액을 최대치로 y 값 맥스 설정
                let maxTotal = 0, iYAxisMax;

                if (aData.aTotal && aData.aTotal.some(val => val && val > 0)) {
                    maxTotal = Math.max(...aData.aTotal)
                }
                else if (aData.aActual && aData.aActual.length > 0 &&
                    aData.aPlan && aData.aPlan.length > 0
                ) {
                    const actualSum = aData.aActual.reduce((sum, val) => {
                        return sum + (typeof val === 'number' && !isNaN(val) ? Math.round(val) : 0)
                    }, 0)
                    const planSum = aData.aPlan.reduce((sum, val) => {
                        return sum + (typeof val === 'number' && !isNaN(val) ? Math.round(val) : 0)
                    }, 0)
                    maxTotal = actualSum + planSum;
                }
                else {
                    maxTotal = 10000;
                }

                if (maxTotal < 1000) {
                    iYAxisMax = Math.max(100, Math.ceil(maxTotal / 200) * 200);
                }
                else {
                    iYAxisMax = Math.ceil(maxTotal / 10000) * 10000;
                }

                let oChart = new Chart(ctx, {
                    type: "bar",
                    data: {
                        labels: aData.aLabel,
                        datasets: [
                            {
                                label: "Empty",
                                data: aData.aEmpty,
                                backgroundColor: "transparent",
                                yAxisID: "y",
                                stack: 1,
                            },
                            {
                                label: "실적",
                                data: aData.aActual,
                                backgroundColor: "#c40f29",
                                yAxisID: "y",
                                stack: 1,
                                datalabels: {
                                    color: "#c40f29",
                                    size: 12,
                                },
                            },
                            {
                                label: "추정치",
                                data: aData.aPlan,
                                backgroundColor:"#ff9eac",  
                                borderColor: "#c40f29",
                                borderWidth: 2,
                                borderSkipped: false,                  
                                yAxisID: "y",
                                stack: 1,
                                datalabels: {
                                    color: "#ff9eac",
                                    size: 12,
                                },
                            },
                            {
                                label: "연간 추정",
                                data: aData.aTotal,
                                backgroundColor: "#eee",
                                yAxisID: "y",
                                stack: 1,
                            },
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        layout: {
                            padding: {
                                top: 30,    
                                bottom: 5,
                                left: 5,
                                right: 5
                            }
                        },
                        plugins: {
                            legend: {
                                display: true,
                                position: 'bottom',
                                labels: {
                                    usePointStyle: true,
                                    generateLabels(chart) {
                                        return [
                                            {
                                                text: '연간 추정',
                                                fillStyle: '#eee',
                                                strokeStyle: '#eee',
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 0,
                                                pointStyle: 'rect'
                                            },
                                            {
                                                text: actualText,
                                                fillStyle: '#c40f29',
                                                strokeStyle: '#c40f29',
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 1,
                                                pointStyle: 'rect'
                                            },
                                            {
                                                text: planText,
                                                fillStyle: '#ff9eac',
                                                strokeStyle: '#ff9eac',
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 2,
                                                pointStyle: 'rect'
                                            }
                                        ]
                                    }
                                }
                            },
                            tooltip: {
                                enabled: false
                            },
                            datalabels: {
                                clip: false,
                                display:
                                    function (context) {
                                        if (context.dataset.label === 'Empty') {
                                            return false
                                        }
                                        else {
                                            return true
                                        }
                                    },
                                color: '#bbb',
                                anchor: 'end',
                                align: 'top',
                                font: {
                                    weight: 'bold',
                                    size: 12
                                },
                                offset: -3,
                                formatter: function (value) {
                                    var oNumberFormat = NumberFormat.getFloatInstance({
                                        groupingEnabled: true,
                                        groupingSeparator: ',',
                                        groupingSize: 3,
                                        decimals: 0
                                    });
                                    return oNumberFormat.format(value);
                                }
                            }
                        },
                        scales: {
                            x: {
                                stacked: true,
                                barPercentage: 1,
                                categoryPercentage: 1,
                                border: {
                                },
                                grid: {
                                    display: false
                                },
                                ticks: {
                                    padding: 20,
                                    font: {
                                        size: 13,
                                        weight: 500
                                    },
                                }
                            },
                            y: {
                                type: "linear",
                                display: true,
                                position: 'left',
                                stacked: true,
                                stepSize: 50,
                                ticks: {
                                    callback: function (value) {
                                        var oNumberFormat = NumberFormat.getFloatInstance({
                                            groupingEnabled: true,
                                            groupingSeparator: ',',
                                            groupingSize: 3,
                                            decimals: 0
                                        });
                                        let roundedValue = Math.round(value)
                                        return oNumberFormat.format(roundedValue) + "억";
                                    }
                                },
                                beginAtZero: true,
                                min: 0,
                                max: iYAxisMax,
                                title: {
                                    display: false,
                                    text: '금액(억원)',
                                    padding: {
                                        top: 0,
                                        bottom: 0,
                                    }
                                },
                            }
                        }
                    },
                    plugins: [ChartDataLabels, connectorPlugin],
                })

                this._aMyChart.push(oChart);
            }.bind(this));
        },
        
        _dataSetting: async function (oData) {
            let aResults = oData[0];

            let aLabel = [];
            let aActual = [];
            let aEmpty = [];
            let aPlan = [];
            let aTotal = [];

            for (let i = 1; i < 13; i++) {
                aLabel.push(i + "월")
                aTotal.push(null)

                if (aResults["m_" + i + "_type"] === "actual") {
                    aActual.push(aResults["m_" + i + "_sale"])
                    aPlan.push(null)
                }
                else if (aResults["m_" + i + "_type"] === "plan") {
                    aActual.push(null)
                    aPlan.push(aResults["m_" + i + "_sale"])
                }

                let iEmpty = 0;
                for (let j = 1; j < i; j++) {
                    iEmpty = iEmpty + aResults["m_" + j + "_sale"]
                }
                aEmpty.push(iEmpty)
            }

            aLabel.push("Total")
            aActual.push(null)
            aPlan.push(null)
            aEmpty.push(null)
            aTotal.push(aResults.target)

            return { aLabel, aActual, aPlan, aEmpty, aTotal };
        }
    });
});