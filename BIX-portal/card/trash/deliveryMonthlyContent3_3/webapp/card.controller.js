sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, ODataModel, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.deliveryMonthlyContent3_3.card", {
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
            this._oEventBus.subscribe("aireport", "deliContent3_3", this._setChart, this);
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

        _updateChart: async function (sChannel, sEventId, oDataResult) {
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oDataResult.org_tp
            }
            if (this.getView()._sOrgTp !== oDataResult.org_tp) return;
            let aResults = await this._dataSetting(oDataResult.data);

            //total (target) 값이 없을경우 실적 + 추정치에 합산보다 높은 금액을 최대치로 y 값 맥스 설정
            let maxTotal = 0, iYAxisMax;

            if (aResults.aTotal && aResults.aTotal.some(val => val && val > 0)) {
                maxTotal = Math.max(...aResults.aTotal)
            } else if (aResults.aActual && aResults.aActual.length > 0 &&
                aResults.aPlan && aResults.aPlan.length > 0
            ) {
                const actualSum = aResults.aActual.reduce((sum, val) => {
                    return sum + (typeof val === 'number' && !isNaN(val) ? Math.round(val) : 0)
                }, 0)
                const planSum = aResults.aPlan.reduce((sum, val) => {
                    return sum + (typeof val === 'number' && !isNaN(val) ? Math.round(val) : 0)
                }, 0)
                maxTotal = actualSum + planSum;
            } else {
                maxTotal = 10000;
            }

            if (maxTotal < 1000) {
                iYAxisMax = Math.max(100, Math.ceil(maxTotal / 200) * 200);
            } else {
                // y축 total 값의 따라 동적 변경을 위한 변수
                iYAxisMax = Math.ceil(maxTotal / 10000) * 10000;
            }

            let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);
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
            } else if (sMonth === 12) {
                actualText = `실적(1~${sMonth}월)`
                planText = `추정치(-)`
            } else {
                actualText = `실적(1~${sMonth}월)`
                planText = `추정치(${Number(sMonth) + 1}~12월)`
            }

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
            this.dataLoad();


            oMyChart.update();
            this.getView().getModel("ui").setProperty("/bBusyFlag", false);
        },

        _setChart: async function (sChannel, sEventId, oDataResult) {
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oDataResult.org_tp
            }
            if (this.getView()._sOrgTp !== oDataResult.org_tp) return;
            const oCard = this.getOwnerComponent().oCard;

            // Card 높이를 컨테이너 높이와 동일하게 구성
            let sCardId = oCard.getId();
            let oParentElement = document.getElementById(sCardId).parentElement;
            let iBoxWidth = Math.floor(oParentElement.clientWidth / window.innerWidth * 90);
            let iBoxHeight = Math.floor(oParentElement.clientHeight / window.innerHeight * 90);

            //커스텀 플러그인: 막대의 윗부분에서 오른쪽으로 선 긋기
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
            } else if (sMonth === 12) {
                actualText = `실적(1~${sMonth}월)`
                planText = `추정치(-)`
            } else {
                actualText = `실적(1~${sMonth}월)`
                planText = `추정치(${Number(sMonth) + 1}~12월)`
            }



            // for (let i = 0; i < this._aCanvasId.length; i++) {
            let oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:950px; height:380px; min-height:380px'><canvas id='${this._sCanvasId}' /></div>`);
            oHTML.attachEventOnce("afterRendering", async function () {
                // 차트 구성
                const ctx = /** @type {HTMLCanvasElement} */ (document.getElementById(this._sCanvasId)).getContext("2d");
                //데이터 요청
                let aData = await this._dataSetting(oDataResult.data);

                //total (target) 값이 없을경우 실적 + 추정치에 합산보다 높은 금액을 최대치로 y 값 맥스 설정
                let maxTotal = 0, iYAxisMax;

                if (aData.aTotal && aData.aTotal.some(val => val && val > 0)) {
                    maxTotal = Math.max(...aData.aTotal)
                } else if (aData.aActual && aData.aActual.length > 0 &&
                    aData.aPlan && aData.aPlan.length > 0
                ) {
                    const actualSum = aData.aActual.reduce((sum, val) => {
                        return sum + (typeof val === 'number' && !isNaN(val) ? Math.round(val) : 0)
                    }, 0)
                    const planSum = aData.aPlan.reduce((sum, val) => {
                        return sum + (typeof val === 'number' && !isNaN(val) ? Math.round(val) : 0)
                    }, 0)
                    maxTotal = actualSum + planSum;
                } else {
                    maxTotal = 10000;
                }

                if (maxTotal < 1000) {
                    iYAxisMax = Math.max(100, Math.ceil(maxTotal / 200) * 200);
                } else {
                    // y축 total 값의 따라 동적 변경을 위한 변수
                    iYAxisMax = Math.ceil(maxTotal / 10000) * 10000;
                }



                // 이미 같은 org_tp에 대해 차트가 만들어진 경우 Return
                let bSetChart = this._aMyChart.find(oChart => oChart.org_tp === oDataResult.org_tp);
                if (!!bSetChart) return;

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
                                        } else {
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
                oChart.org_tp = oDataResult.org_tp;
                this._aMyChart?.push(oChart);
                this._oEventBus.subscribe("aireport", "deliContent3_3", this._updateChart, this);
                this.dataLoad();
            }.bind(this));
            // }
            this.getView().getModel("ui").setProperty("/bBusyFlag", false);
            this.byId("cardContent").setBusy(false)
        },

        dataLoad: function () {
            const oEventBus = sap.ui.getCore().getEventBus();
            oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getViewName()
            })
        },

        _dataSetting: async function (oData) {
            // let aResults = await this._setData();
            let aResults = oData[0];
            let aData;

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
                } else if (aResults["m_" + i + "_type"] === "plan") {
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

            aData = { aLabel, aActual, aPlan, aEmpty, aTotal }
            return aData;
        },

        _setData: async function () {
            let oData = JSON.parse(sessionStorage.getItem("aiReport"));

            // 파라미터
            let iYear = oData.year
            let sMonth = oData.month
            let sOrgId = oData.orgId;
            let sType = oData.type;

            const oModel = new ODataModel({
                serviceUrl: "../odata/v4/pl_api/",
                synchronizationMode: "None",
                operationMode: "Server",
            });

            let sPath = `/get_ai_forecast_m_pl(year='${iYear}',month='${sMonth}',org_id='${sOrgId}',org_tp='${sType}')`

            let aData;
            await Promise.all([
                oModel.bindContext(sPath).requestObject(),
            ]).then(function (aResults) {
                aData = aResults[0].value[0]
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