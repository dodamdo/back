
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, ODataModel, EventBus) {
    "use strict";

    return Controller.extend("bix.card.allMonthlyContent3_5.card", {
        _sCanvasId: undefined,
        _sContainerId: undefined,
        _oEventBus: EventBus.getInstance(),
        _aMyChart: [],
        _sOrgTp: undefined,

        onInit: function () {
            // component별 id 설정
            this._createId();

            // 차트 설정
            // this._setChart();
            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });
            this._oEventBus.subscribe("aireport", "allContent3_5", this._setChart, this);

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

            let maxTake = Math.max(...aResults.aTake);
            let maxSale = Math.max(...aResults.aSale);
            let maxChance = Math.max(...aResults.aChance);

            let baseY = Math.floor(Math.max(maxTake, maxSale));
            baseY = Math.ceil(baseY / 10) * 10

            let stepSize = this._getDigit(baseY);

            let iYAxisMax = baseY * 1.1;
            let iY1axisMax = maxChance + 10;

            let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);

            oMyChart.data.labels = aResults.aLabel
            oMyChart.data.datasets[0].data = aResults.aChance
            oMyChart.data.datasets[1].data = aResults.aTake
            oMyChart.data.datasets[2].data = aResults.aSale
            oMyChart.options.scales.y.max = iYAxisMax
            oMyChart.options.scales.y1.max = iY1axisMax
            oMyChart.options.scales.y.ticks.stepSize = stepSize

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

            // Card 높이를 컨테이너 높이와 동일하게 구성
            let sCardId = oCard.getId();
            let oParentElement = document.getElementById(sCardId).parentElement;
            let iBoxWidth = Math.floor(oParentElement.clientWidth / window.innerWidth * 90);
            let iBoxHeight = Math.floor(oParentElement.clientHeight / window.innerHeight * 90);

            let pink = "#ff9eac"
            let red = "#c40f29"
            let orange = "#ff7a01"
            let brown = '#9d7f63';

            const customLabel = {
                id: "customLabel",
                afterDatasetsDraw(chart, args, pluginOptions) {
                    const ctx = chart.ctx;
                    const xScale = chart.scales.x;
                    const yScale = chart.scales.y;
                    const labels = chart.data.labels;
                    const aChance = chart.data.datasets[0].data

                    ctx.save();
                    ctx.textAlign = 'center';
                    ctx.font = 'bold 12px sans-serif'
                    ctx.fillStyle = orange

                    labels.forEach((label, i) => {
                        const x = xScale.getPixelForValue(i);
                        const y = yScale.bottom + 30;
                        const chanceValue = aChance[i];
                        if (chanceValue && chanceValue > 0) {
                            ctx.fillText(`${chanceValue}건`, x, y)
                        }
                    })
                    ctx.restore();
                }
            }

            // for (let i = 0; i < this._aCanvasId.length; i++) {
            let oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:450px; height:255px; min-height:255px'><canvas id='${this._sCanvasId}' /></div>`);
            oHTML.attachEventOnce("afterRendering", async function () {
                // 차트 구성
                const ctx = /** @type {HTMLCanvasElement} */ (document.getElementById(this._sCanvasId)).getContext("2d");
                //데이터 요청
                let aData = await this._dataSetting(oData.data);

                let maxTake = Math.max(...aData.aTake);
                let maxSale = Math.max(...aData.aSale);
                let maxChance = Math.max(...aData.aChance);
                let baseY = Math.floor(Math.max(maxTake, maxSale));
                baseY = Math.ceil(baseY / 10) * 10

                let iYAxisMax = baseY * 1.1;
                let iY1axisMax = maxChance + 10;
                let stepSize = this._getDigit(baseY);

                // 이미 같은 org_tp에 대해 차트가 만들어진 경우 Return
                let bSetChart = this._aMyChart.find(oChart => oChart.org_tp === oData.org_tp);
                if (!!bSetChart) return;

                let oChart = new Chart(ctx, {
                    type: "bar",
                    data: {
                        labels: aData.aLabel,
                        datasets: [

                            // {
                            //     label: "사업 기회",
                            //     data: aData.aChance,
                            //     backgroundColor: orange,
                            //     borderColor: orange,
                            //     type: "line",
                            //     yAxisID: 'y1',
                            //     pointBackgroundColor: orange,
                            //     pointBorderColor: "white",
                            //     pointBorderWidth: 3,
                            //     pointRadius: 6,

                            // },
                            {
                                label: "사업 기회",
                                data: aData.aChance,
                                backgroundColor: orange,
                                borderColor: orange,
                                yAxisID: 'y',
                                hidden: true,
                            },
                            {
                                label: "수주액",
                                data: aData.aTake,
                                backgroundColor: pink,
                                yAxisID: "y",

                            },
                            {
                                label: "매출액",
                                data: aData.aSale,
                                backgroundColor: red,
                                yAxisId: "y",

                            },
                        ]
                    },

                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            tooltip: {
                                enabled: false
                            },
                            legend: {
                                display: true,
                                position: 'bottom',
                                labels: {
                                    usePointStyle: true,
                                    padding: 30,
                                    generateLabels(chart) {
                                        return [
                                            {
                                                text: '수주액',
                                                fillStyle: pink,
                                                strokeStyle: pink,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 2,
                                                pointStyle: 'rect'
                                            },
                                            {
                                                text: '매출액',
                                                fillStyle: red,
                                                strokeStyle: red,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 3,
                                                pointStyle: 'rect'
                                            },
                                            {
                                                text: '사업 기회',
                                                fillStyle: orange,
                                                strokeStyle: orange,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 0,
                                                pointStyle: 'rect'
                                            }
                                        ]
                                    }
                                }
                            },
                            datalabels: {
                                display: true,
                                color: function (context) {
                                    if (context.datasetIndex === 0) return orange;
                                    if (context.datasetIndex === 1) return pink;
                                    if (context.datasetIndex === 2) return red;
                                },
                                anchor: 'end',
                                align: 'top',
                                offset: -3,
                                font: {
                                    weight: 'bold',
                                    size: 12
                                },
                                formatter: function (value) {
                                    if (value === 0 || value === null || value === undefined) return "";
                                    return Math.round(value).toLocaleString();
                                }
                            }
                        },

                        scales: {
                            x: {
                                barPercentage: 1,
                                categoryPercentage: 1,
                                border: {
                                },
                                grid: {
                                    display: false
                                },
                                ticks: {
                                    padding: 0,
                                    font: {
                                        size: 9,
                                        weight: 500
                                    },

                                }
                            },
                            y: {
                                position: 'left',
                                ticks: {
                                    callback: function (value) {
                                        return (value).toLocaleString() + '억';
                                    },
                                    stepSize: stepSize

                                },
                                title: {
                                    display: false,
                                    text: '금액(억원)',
                                    padding: {
                                        top: 0,
                                        bottom: 0,
                                    }
                                },

                                max: iYAxisMax
                            },
                            // y1: {
                            //     type: "linear",
                            //     display: true,
                            //     grid: {
                            //         display: false
                            //     },
                            //     position: 'right',
                            //     ticks: {
                            //         callback: function (value) {
                            //             return value + '건';
                            //         },
                            //         stepSize: 1
                            //     },
                            //     title: {
                            //         display: false,
                            //         text: '수주건수(건)',
                            //     },
                            //     max: iY1axisMax
                            // }
                        }
                    },
                    plugins: [ChartDataLabels, customLabel],
                })
                oChart.org_tp = oData.org_tp;
                this._aMyChart?.push(oChart);
                this._oEventBus.subscribe("aireport", "allContent3_5", this._updateChart, this);
                //this._ovserveResize(this.byId(this._aContainerId[i]), i)
                this.dataLoad();
            }.bind(this));
            this.getView().getModel("ui").setProperty("/bBusyFlag", false);
            // }
        },
        _getDigit: function (iNumber) {
            if (iNumber > 1000) {
                return 1000
            } else if (iNumber > 100) {
                return 100
            } else if (iNumber > 10) {
                return 10
            } else {
                return 1;
            }
        },
        dataLoad: function () {
            const oEventBus = sap.ui.getCore().getEventBus();
            oEventBus.publish("CardChannel", "CardFullLoad", {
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
            let aLabel = ["100억 이상", "50~100억", "30~50억", "10~30억", "5억~10억", "1억~5억", "1억 이하"];
            let aTake = [
                aResults[0].order["more10bil"],
                aResults[0].order["5bil_10bil"],
                aResults[0].order["3bil_5bil"],
                aResults[0].order["1bil_3bil"],
                aResults[0].order["500mil_1bil"],
                aResults[0].order["100mil_500mil"],
                aResults[0].order["less100mil"]
            ];
            let aSale = [
                aResults[0].sale["more10bil"],
                aResults[0].sale["5bil_10bil"],
                aResults[0].sale["3bil_5bil"],
                aResults[0].sale["1bil_3bil"],
                aResults[0].sale["500mil_1bil"],
                aResults[0].sale["100mil_500mil"],
                aResults[0].sale["less100mil"]
            ];
            let aChance = [
                aResults[0].cnt["more10bil"],
                aResults[0].cnt["5bil_10bil"],
                aResults[0].cnt["3bil_5bil"],
                aResults[0].cnt["1bil_3bil"],
                aResults[0].cnt["500mil_1bil"],
                aResults[0].cnt["100mil_500mil"],
                aResults[0].cnt["less100mil"]
            ];


            aData = { aLabel, aTake, aSale, aChance }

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

            let sOrgPath = `/get_ai_forecast_rodr_pipeline(year='${iYear}',month='${sMonth}',org_id='${sOrgId}',org_tp='${sType}')`

            let aData;
            await Promise.all([
                oModel.bindContext(sOrgPath).requestObject(),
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