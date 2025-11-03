
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, ODataModel, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.acountMonthlyContent2_2.card", {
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
            this._oEventBus.subscribe("aireport", "accountContent2_2", this._setChart, this);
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
            oMyChart.data.datasets[0].data = aResults.aEmpty
            oMyChart.data.datasets[1].data = aResults.aRodr
            oMyChart.data.datasets[2].data = aResults.aEmpty
            oMyChart.data.datasets[3].data = aResults.aSales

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



            // for (let i = 0; i < this._aCanvasId.length; i++) {
            let oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:950px; height:320px;'><canvas id='${this._sCanvasId}' /></div>`);
            oHTML.attachEventOnce("afterRendering", async function () {
                // 차트 구성
                const ctx = /** @type {HTMLCanvasElement} */ (document.getElementById(this._sCanvasId)).getContext("2d");
                //데이터 요청
                let aData = await this._dataSetting(oData.data);
                let oChart = new Chart(ctx, {
                    type: "bar",
                    data: {
                        labels: aData.aLabel,
                        datasets: [
                            {
                                label: "empty(수주)",
                                data: aData.aEmpty,
                                yAxisId: "y",
                                stack: 1,
                                datalabels: {
                                    color: "black",
                                    offset: 14,
                                    size: 12,
                                    anchor: 'start',
                                    align: 'bottom'
                                },
                            },
                            {
                                label: "수주",
                                data: aData.aRodr,
                                backgroundColor: "#ffc6ce",
                                yAxisID: "y",
                                stack: 1,
                            },
                            {
                                label: "empty(매출)",
                                data: aData.aEmpty,
                                yAxisId: "y",
                                stack: 2,
                                datalabels: {
                                    color: "black",
                                    offset: 14,
                                    size: 12,
                                    anchor: 'start',
                                    align: 'bottom'
                                },
                            },
                            {
                                label: "매출",
                                data: aData.aSales,
                                backgroundColor: "#c40f29",
                                yAxisID: "y",
                                stack: 2,
                            },
                        ]
                    },

                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        layout: {
                            padding: {
                                top: 40,
                                bottom: 0,
                                left: 0,
                                right: 0,
                            }
                        },
                        plugins: {
                            legend: {
                                display: false,
                                position: 'bottom',
                            },
                            tooltip: {
                                enabled: false
                            },
                            datalabels: {
                                clip: false,
                                display: true,
                                color: '#c40f29',
                                anchor: 'start',
                                align: 'bottom',
                                font: {
                                    weight: 'bold',
                                    size: 12
                                },
                                offset: -3,
                                formatter: function (value, context) {
                                    // if (context.dataset.label === '수주') {
                                    //     return "수주"
                                    // } else if (context.dataset.label === '매출') {
                                    //     return "매출"
                                    // } else 
                                    // if (context.dataset.label === 'empty(수주)') {
                                    //     value = context.chart.data.datasets[0].data[context.dataIndex]
                                    // } else if (context.dataset.label === 'empty(매출)') {
                                    //     value = context.chart.data.datasets[2].data[context.dataIndex]
                                    // }
                                    if (context.dataset.label === 'empty(수주)') {
                                        return "수주"
                                    } else if (context.dataset.label === 'empty(매출)') {
                                        return "매출"
                                    }

                                    if (value >= 100000000) {
                                        var oNumberFormat = NumberFormat.getFloatInstance({
                                            groupingEnabled: true,
                                            groupingSeparator: ',',
                                            groupingSize: 3,
                                            decimals: 0
                                        });

                                        return oNumberFormat.format(value / 100000000);

                                    } else if (value < 100000000 || value > 0) {
                                        return "0"
                                    } else if (value <= 0) {
                                        return null;
                                    }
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
                                    padding: 30,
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
                                ticks: {
                                    callback: function (value) {
                                        if (value % 100000000 === 0) {
                                            return (value / 100000000).toLocaleString();
                                        };
                                    }
                                },
                                beginAtZero: true,
                                min: 0,
                                title: {
                                    display: false,
                                    text: '금액(억원)',
                                    padding: {
                                        top: 0,
                                        bottom: 0,
                                    }


                                },


                            },

                        }
                    },
                    plugins: [ChartDataLabels],
                })
                oChart.org_tp = oData.org_tp;
                this._aMyChart?.push(oChart);
                this._oEventBus.subscribe("aireport", "accountContent2_2", this._updateChart, this);
                //this._ovserveResize(this.byId(this._aContainerId[i]), i)
                this.dataLoad();
            }.bind(this));
            // }
            this.byId("cardContent").setBusy(false);
            this.getView().getModel("ui").setProperty("/bBusyFlag", false);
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
            let aRodr = [];
            let aSales = [];
            let aEmpty = [];
            aResults.forEach(
                function (result) {
                    aLabel.push(result.org_name)
                    aRodr.push(result.rodr)
                    aSales.push(result.sale)
                    aEmpty.push(0)
                }
            )
            aData = { aLabel, aSales, aRodr, aEmpty }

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

            let sOrgPath = `/get_actual_m_sale_rodr_org_pl(year='${iYear}',month='${sMonth}',org_id='${sOrgId}')`

            let aData;
            await Promise.all([
                oModel.bindContext(sOrgPath).requestObject(),
            ]).then(function (aResults) {
                // //console.log(aResults[0].value)       
                aData = aResults[0].value
            }.bind(this))
                .catch((oErr) => {
                    Module.displayStatusForError(this.getOwnerComponent().oCard, oErr, this.byId("cardContent"));
                });
            return aData;
        },

        dataLoad: function () {
            this._oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getViewName()
            })
        },
        _setModel: function () {
            this.getView().setModel(new JSONModel({ bBusyFlag: true }), "ui")
        },
        _setBusy: function () {
            this.getView().setModel(new JSONModel({ bBusyFlag: true }), "ui")
        },

    });
});           