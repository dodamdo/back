sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, ODataModel, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.deliveryMonthlyContent2_2.card", {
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
            this._oEventBus.subscribe("aireport", "deliContent2_2", this._setChart, this);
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
            let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);
            oMyChart.data.labels = aResults.aLabel
            oMyChart.data.datasets[0].data = aResults.aBRmm
            oMyChart.data.datasets[1].data = aResults.aBRCost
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


            // for (let i = 0; i < this._aCanvasId.length; i++) {
            let oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:600px; height:280px; min-height:280px'><canvas id='${this._sCanvasId}' /></div>`);
            oHTML.attachEventOnce("afterRendering", async function () {
                // 차트 구성
                const ctx = /** @type {HTMLCanvasElement} */ (document.getElementById(this._sCanvasId)).getContext("2d");
                //데이터 요청
                let aData = await this._dataSetting(oData.data);
                let oChart = new Chart(ctx, {
                    type: "line",
                    data: {
                        labels: aData.aLabel,
                        datasets: [

                            {
                                label: "BR(MM)",
                                data: aData.aBRmm,
                                borderRadius: 3,
                                backgroundColor: red,
                                borderColor: red,
                                yAxisID: "y",
                                fill: false,
                                pointBackgroundColor: red,
                                pointBorderColor: "white",
                                pointBorderWidth: 3,
                                pointRadius: 4,
                                dataLabels: {
                                    color: red
                                }

                            },
                            {
                                label: "BR(Cost)",
                                data: aData.aBRCost,
                                borderRadius: 3,
                                backgroundColor: pink,
                                borderColor: pink,
                                yAxisID: "y",
                                fill: false,
                                pointBackgroundColor: pink,
                                pointBorderColor: "white",
                                pointBorderWidth: 3,
                                pointRadius: 4,
                                dataLabels: {
                                    color: pink
                                }
                            }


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
                                    generateLabels(chart) {
                                        return [
                                            {
                                                text: 'BR(MM)',
                                                fillStyle: red,
                                                strokeStyle: red,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 0,
                                                pointStyle: 'line'
                                            },
                                            {
                                                text: 'BR(Cost)',
                                                fillStyle: pink,
                                                strokeStyle: pink,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 1,
                                                pointStyle: 'line'
                                            }
                                        ]
                                    }
                                },
                            },
                            datalabels: {
                                display: true,
                                // anchor: function (context) {
                                //     if (context.dataIndex === context.dataset.data.length) {
                                //         return 'start'
                                //     }
                                //     return 'center';
                                // },
                                anchor: 'end',
                                align: function (context) {
                                    const dataIndex = context.dataIndex;
                                    const dataLength = context.dataset.data.length
                                    const datasets = context.chart.data.datasets;
                                    const brMM = datasets[0].data[dataIndex];
                                    const brCost = datasets[1].data[dataIndex];
                                    const diff = Math.abs(brMM - brCost);

                                    if (dataIndex === 0) {
                                        if (diff <= 10) {
                                            if (context.datasetIndex === 0) {
                                                return brMM > brCost ? -48 : 48;
                                            } else {
                                                return brCost > brMM ? -48 : 48;
                                            }
                                        }
                                        return -48
                                    }
                                    if (dataIndex === dataLength - 1) {
                                        if (diff <= 10) {
                                            if (context.datasetIndex === 0) {
                                                return brMM > brCost ? 230 : -230;
                                            } else {
                                                return brCost > brMM ? 230 : -230;
                                            }
                                        }
                                        return 230
                                    }
                                    if (diff <= 10) {
                                        if (context.datasetIndex === 0) {
                                            return brMM > brCost ? 'top' : 'bottom';
                                        } else {
                                            return brCost > brMM ? 'top' : 'bottom';
                                        }
                                    }
                                    return 'top'
                                },
                                offset: function (context) {
                                    const index = context.dataIndex;
                                    const dataLength = context.dataset.data.length;
                                    if (index === 0) {
                                        return 3;
                                    } else if (index === dataLength - 1) {
                                        return 1;
                                    }
                                    return 4
                                },
                                font: {
                                    weight: 'bold',
                                    size: 12
                                },
                                formatter: function (value) {
                                    return value.toFixed(0) + "%"
                                },
                                color: function (context) {
                                    if (context.datasetIndex === 0) return red;
                                    return pink;
                                }
                            },
                            title: {
                                display: false,
                                font: {
                                    size: 25,
                                    weight: 'bold'

                                },
                                position: "top"

                            },

                        },
                        scales: {
                            x: {
                                stacked: false,
                                border: {
                                },
                                grid: {
                                    display: true,
                                    borderDash: [5, 5]
                                },
                                ticks: {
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
                                max: 140,
                                gird: {
                                    display: true,
                                    borderDash: [5, 5]
                                }
                            },

                        }
                    },
                    plugins: [ChartDataLabels]
                })
                oChart.org_tp = oData.org_tp;
                this._aMyChart?.push(oChart);
                this._oEventBus.subscribe("aireport", "deliContent2_2", this._updateChart, this);
                //this._ovserveResize(this.byId(this._aContainerId[i]), i)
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
            let aBRCost = [];
            let aBRmm = [];
            let aLabel = [];

            aResults.forEach(
                function (result) {
                    aLabel.push(result.org_name)
                    aBRmm.push(result.br_mm * 100)
                    aBRCost.push(result.br_cost * 100)
                }
            )

            aData = { aLabel, aBRmm, aBRCost }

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

            let sPath = `/get_actual_m_br_org_detail(year='${iYear}',month='${sMonth}',org_id='${sOrgId}',org_tp='${sType}')`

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