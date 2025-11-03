sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.report.acountMonthlyContent2_2.card", {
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

            this._oEventBus.subscribe("aiReport", "account-monthly-content2-2", this._onComponentDataReceived, this);
            this._oEventBus.subscribe("aireport", "infoSet", this._onInfoSet, this);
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
         * 컴포넌트 데이터 수신 처리 (새로운 방식)
         */
        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            console.log("컴포넌트 데이터 수신:", sEventId, oEventData);
            
            if (oEventData && oEventData.data) {
                // 기존 차트가 있는지 확인
                let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);
                
                if (oMyChart) {
                    this._updateChart({ data: oEventData.data, org_tp: "account" });
                }
                else {
                    this._setChart(null, null, { data: oEventData.data, org_tp: "account" });
                }
            }
        },

        /**
         * 세션 정보 설정 이벤트
         */
        _onInfoSet: function() {
            let oData = JSON.parse(sessionStorage.getItem("aiReport"));
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
            }
            
            // 세션에서 컴포넌트 데이터 확인
            const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
            const sComponentId = "account-monthly-content2-2";
            
            if (oComponentData[sComponentId]) {
                console.log("세션에서 컴포넌트 데이터 로드:", sComponentId);
                
                let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);
                
                if (oMyChart) {
                    this._updateChart({ 
                        data: oComponentData[sComponentId].result_data, 
                        org_tp: oData.org_tp 
                    });
                }
                else {
                    this._setChart(null, null, { 
                        data: oComponentData[sComponentId].result_data, 
                        org_tp: oData.org_tp 
                    });
                }
            }
        },

        /**
         * 차트 업데이트
         */
        _updateChart: async function (oData) {
            if (this.getView()._sOrgTp !== oData.org_tp) return;
            
            let aResults = await this._dataSetting(oData.data);

            let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);
            if (oMyChart) {
                oMyChart.data.labels = aResults.aLabel;
                oMyChart.data.datasets[0].data = aResults.aEmpty;
                oMyChart.data.datasets[1].data = aResults.aRodr;
                oMyChart.data.datasets[2].data = aResults.aEmpty;
                oMyChart.data.datasets[3].data = aResults.aSales;

                oMyChart.update();
            }
        },

        /**
         * 차트 생성
         */
        _setChart: async function (sChannel, sEventId, oData) {
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
            }
            if (this.getView()._sOrgTp !== oData.org_tp) return;

            // 이미 같은 org_tp에 대해 차트가 만들어진 경우 Return
            let bSetChart = this._aMyChart.find(oChart => oChart.org_tp === oData.org_tp);
            if (!!bSetChart) return;

            // 카드
            const oCard = this.getOwnerComponent().oCard;
            let sCardId = oCard.getId();
            let oParentElement = document.getElementById(sCardId).parentElement;

            let oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:950px; height:320px;'><canvas id='${this._sCanvasId}' /></div>`);
            oHTML.attachEventOnce("afterRendering", async function () {
                // 차트 구성
                const ctx = document.getElementById(this._sCanvasId).getContext("2d");
                
                // 데이터 요청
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
                                    if (context.dataset.label === 'empty(수주)') {
                                        return "수주"
                                    }
                                    else if (context.dataset.label === 'empty(매출)') {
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

                                    }
                                    else if (value < 100000000 || value > 0) {
                                        return "0"
                                    }
                                    else if (value <= 0) {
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
                });
                
                oChart.org_tp = oData.org_tp;
                this._aMyChart?.push(oChart);
            }.bind(this));
        },

        /**
         * 데이터 처리 (기존 유지)
         */
        _dataSetting: async function (oData) {
            let aResults = oData;
            let aLabel = [];
            let aRodr = [];
            let aSales = [];
            let aEmpty = [];
            
            aResults.forEach(function (result) {
                aLabel.push(result.org_name);
                aRodr.push(result.rodr);
                aSales.push(result.sale);
                aEmpty.push(0);
            });
            
            return { aLabel, aSales, aRodr, aEmpty };
        }
    });
});