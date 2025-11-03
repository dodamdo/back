sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules", 
    "sap/ui/model/odata/v4/ODataModel",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, ODataModel, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.deliveryMonthlyContent2_4.card", {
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
            // this._setChart();
            this._oEventBus.subscribe("aireport", "deliContent2_4", this._setChart, this);
            this._oEventBus.subscribe("aireport", "setBusy", this._setBusy, this);
            this._setModel();
        },

        /**
         * Component별 유일한 ID 생성
         */
        _createId: function () {
            // this._aCanvasId = [];
            // this._aContainerId = [];
            // for (let i = 0; i < 1; i++) {
            this._sCanvasId = this.createId("canvas");
            this._sContainerId = this.createId("container");
            // }
            this._iMinHeight = 400;
        },

        _updateChart: async function (sChannel, sEventId, oData) {
            if (this.getView()._sOrgTp !== oData.org_tp) return;
            let aResults = await this._dataSetting(oData.data);

            let maxAmount = Math.max(...aResults.aLabor, ...aResults.aInvest, ...aResults.aExpense);

            let stepSize = maxAmount < 5_000_000_000 ? 2_000_000_000 : 5_000_000_000;
            let maxY = Math.ceil(maxAmount / stepSize) * stepSize;

            let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);

            oMyChart.data.labels = aResults.aLabel
            oMyChart.data.datasets[0].data = aResults.aLabor
            oMyChart.data.datasets[1].data = aResults.aInvest
            oMyChart.data.datasets[2].data = aResults.aExpense
            oMyChart.options.scales.y.max = maxY
            oMyChart.options.scales.y.ticks.stepSize = stepSize
            // oMyChart.data.datasets[3].data = aResults.aTotal
            oMyChart.config._config.options.plugins.groupLabels.labels = aResults.aTotal
            // oMyChart._total = aResults.aTotal;
            oMyChart.update();
            this.dataLoad();
        },

        _setChart: async function (sChannel, sEventId, oData) {
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp
            }
            if (this.getView()._sOrgTp !== oData.org_tp) return;
            // 카드
            const oCard = this.getOwnerComponent().oCard;

            let aTotal = {
                id: "aTotal",
                afterDatasetsDraw(chart, args, pluginOptions) {

                    const ctx = chart.ctx;
                    const { bottom, top } = chart.chartArea;
                    const xScale = chart.scales.x;
                    const aTotal = chart.options.plugins.groupLabels.labels;

                    ctx.save();
                    ctx.textAlign = 'center';
                    ctx.font = 'bold 12px sans-serif'
                    ctx.fillStyle = '#222'

                    xScale.ticks.forEach((tick, i) => {
                        if (aTotal && aTotal[i] !== undefined) {
                            const x = xScale.getPixelForTick(i);
                            const y = xScale.bottom + 5;
                            const val = (aTotal[i] / 100000000).toFixed(0).toLocaleString() + "억";
                            ctx.fillText(val, x, y)
                        }
                    })
                    ctx.restore();
                }
            }

            // Card 높이를 컨테이너 높이와 동일하게 구성
            let sCardId = oCard.getId();
            let oParentElement = document.getElementById(sCardId).parentElement;
            let iBoxWidth = Math.floor(oParentElement.clientWidth / window.innerWidth * 90);
            let iBoxHeight = Math.floor(oParentElement.clientHeight / window.innerHeight * 90);

            let red = "#c40f29"
            let pink = "#fd3653"
            let lightpink = "#ff9eac"

            // for (let i = 0; i < this._aCanvasId.length; i++) {
            let oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:950px; height:380px; min-height:380px'><canvas id='${this._sCanvasId}' /></div>`);
            oHTML.attachEventOnce("afterRendering", async function () {
                // 차트 구성
                const ctx = /** @type {HTMLCanvasElement} */ (document.getElementById(this._sCanvasId)).getContext("2d");
                //데이터 요청
                let aData = await this._dataSetting(oData.data);

                let maxAmount = Math.max(...aData.aLabor, ...aData.aInvest, ...aData.aExpense);

                let stepSize = maxAmount < 5_000_000_000 ? 2_000_000_000 : 5_000_000_000;
                let maxY = Math.ceil(maxAmount / stepSize) * stepSize;

                // 이미 같은 org_tp에 대해 차트가 만들어진 경우 Return
                let bSetChart = this._aMyChart.find(oChart => oChart.org_tp === oData.org_tp);
                if (!!bSetChart) return;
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
                            },
                            // {
                            //     label: "Total",
                            //     data: aData.aTotal,
                            //     backgroundColor: "black",
                            //     yAxisID: "y",
                            //     order: 2,
                            //     display: false
                            // },
                        ]
                    },

                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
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
                                        ]
                                    }
                                }
                            },
                            tooltip: {
                                enabled: false
                            },
                            datalabels: {
                                clip: false,
                                color: function (context) {
                                    if (context.dataset.label === 'Total') {
                                        return "black"
                                    } else if (context.dataset.label === '경비') {
                                        return lightpink
                                    } else if (context.dataset.label === '투자비') {
                                        return pink
                                    } else if (context.dataset.label === 'NB 인건비') {
                                        return red
                                    }
                                },
                                anchor: 'end',
                                align: function (context) {
                                    if (context.dataset.label === 'Total') {
                                        return "top"
                                    } else {
                                        return "top"
                                    }
                                },
                                font: {
                                    weight: 'bold',
                                    size: 12 // bar 에서 출력하는 데이터 사이즈
                                },
                                offset: function (context) {
                                    if (context.dataset.label === 'Total') {
                                        return "1"
                                    } else {
                                        return "-2"
                                    }
                                },
                                display: function (context) {
                                    if (context.dataset.label === 'Total') {
                                        return "true"
                                    }
                                    // else {
                                    //     if (context.dataset.data[context.dataIndex] <= 100000000) {
                                    //         return false;
                                    //     } else { return true; }
                                    // }
                                },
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
                                    } else if (Math.abs(value) < 100_000_000) {
                                        formattedValue = (value > 0) ? 1 : -1;
                                    } else {
                                        formattedValue = Math.round(value / 100_000_000);
                                    } return oNumberFormat.format(formattedValue);


                                    // if (context.dataset.label === 'Total') {
                                    //     if (context.chart.data.datasets[0].data[context.dataIndex] < 0) { context.chart.data.datasets[0].data[context.dataIndex] = 0 }
                                    //     if (context.chart.data.datasets[1].data[context.dataIndex] < 0) { context.chart.data.datasets[1].data[context.dataIndex] = 0 }
                                    //     if (context.chart.data.datasets[2].data[context.dataIndex] < 0) { context.chart.data.datasets[2].data[context.dataIndex] = 0 }
                                    //     value = Number(oNumberFormat.format(context.chart.data.datasets[0].data[context.dataIndex] / 100000000))
                                    //         + Number(oNumberFormat.format(context.chart.data.datasets[1].data[context.dataIndex] / 100000000))
                                    //         + Number(oNumberFormat.format(context.chart.data.datasets[2].data[context.dataIndex] / 100000000));
                                    //     if (value === 0) { return null }
                                    //     return value
                                    // } else {
                                    //     return oNumberFormat.format(value / 100000000);
                                    // }
                                }
                            }, groupLabels: {
                                labels: aData.aTotal,
                            }
                        },

                        scales: {
                            x: {
                                stacked: false,
                                border: {
                                },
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
                                        };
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

                })
                oChart.org_tp = oData.org_tp;
                this._aMyChart?.push(oChart);
                this._oEventBus.subscribe("aireport", "deliContent2_4", this._updateChart, this);

                this.dataLoad();
                //this._ovserveResize(this.byId(this._aContainerId[i]), i)
            }.bind(this));

            // }
            this.getView().getModel("ui").setProperty("/bBusyFlag", false);
            this.byId("cardContent").setBusy(false)
        },

        dataLoad: function () {
            this._oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getViewName()
            })
        },
        _ovserveResize: function (oElement, i) {

            if (!this._resizeObserver) {
                this._resizeObserver = new ResizeObserver(() => {
                    this._oMyChart[i].resize()
                })

            }
        },

        _dataSetting: async function (oData) {
            // let aResults = await this._setData();
            let aResults = oData;
            let aData;
            let aLabel = [];
            let aLabor = [];
            let aInvest = [];
            let aExpense = [];
            let aTotal = [];

            aResults.forEach(
                function (result) {
                    aLabel.push(result.org_name)
                    aLabor.push(result.labor)
                    aInvest.push(result.invest)
                    aExpense.push(result.expense)
                    aTotal.push(result.expense + result.invest + result.labor)
                }
            )

            // const aDisplayLabel = aLabel.map((label, index) => {
            //     const totalVal = aTotal[index];
            //     return totalVal
            //         ? label + "\n" + (totalVal / 10000000).toLocaleString() + "억"
            //         : label;
            // })

            aData = { aLabel, aLabor, aInvest, aExpense, aTotal }

            return aData;
        },

        _setData: async function () {
            let oData = JSON.parse(sessionStorage.getItem("aiReport"));
            // 파라미터
            let iYear = oData.year
            let sMonth = oData.month
            let sOrgId = oData.orgId;
            let sType = oData.type


            const oModel = new ODataModel({
                serviceUrl: "../odata/v4/pl_api/",
                synchronizationMode: "None",
                operationMode: "Server"
            });

            let sPath = `/get_actual_m_sga(year='${iYear}',month='${sMonth}',org_id='${sOrgId}',org_tp='${sType}')`

            let aData;

            await Promise.all([
                oModel.bindContext(sPath).requestObject(),
            ]).then(function (aResults) {
                aData = aResults[0].value
            }.bind(this))
                .catch((oErr) => {
                    Module.displayStatusForError(this.getOwnerComponent().oCard, oErr, this.byId("cardContent"));
                });
            return aData;
        },
        _setModel: function () {
            this.getView().setModel(new JSONModel({ bBusyFlag: true }), "ui")
        },
        _setBusy: function () {
            this.getView().setModel(new JSONModel({ bBusyFlag: true }), "ui")
        },
    });
});           