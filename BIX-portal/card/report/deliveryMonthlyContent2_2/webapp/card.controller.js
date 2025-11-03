sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, EventBus) {
    "use strict";

    return Controller.extend("bix.card.report.deliveryMonthlyContent2_2.card", {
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

            this._oEventBus.subscribe("aiReport", "delivery-monthly-content2-2", this._onComponentDataReceived, this);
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
                this._setChart(oEventData.data);
            }
        },

        /**
         * 세션 정보 설정 시 처리
         */
        _dataSetting: function () {
            let oData = JSON.parse(sessionStorage.getItem("aiReport"));
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
            }
            if (this.getView()._sOrgTp !== oData.org_tp) return;

            // 세션에서 컴포넌트 데이터 확인
            const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
            const sComponentId = "delivery-monthly-content2-2";
            
            if (oComponentData[sComponentId]) {
                if (this._bChartCreated && this._aMyChart.length > 0) {
                    this._updateChart(oComponentData[sComponentId].result_data);
                }
                else {
                    this._setChart(oComponentData[sComponentId].result_data);
                }
            }
        },

        /**
         * 차트 업데이트
         */
        _updateChart: function (oData) {
            try {
                let aResults = this._processChartData(oData);
                let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);
                
                if (!oMyChart) {
                    console.warn("차트를 찾을 수 없음, 새로 생성");
                    this._bChartCreated = false;
                    this._setChart(oData);
                    return;
                }

                // 데이터만 업데이트
                oMyChart.data.labels = aResults.aLabel;
                oMyChart.data.datasets[0].data = aResults.aBRmm;
                //oMyChart.data.datasets[1].data = aResults.aBRCost;
                
                oMyChart.update('none');
            } catch (error) {
                console.error("차트 업데이트 오류:", error);
            }
        },

        /**
         * 차트 설정
         */
        _setChart: function (oData) {
            if (!oData) {
                console.warn("생성할 데이터가 없음");
                return;
            }

            const pink = "#ff9eac";
            const red = "#c40f29";

            let oHTML = this.byId("html");
            if (!oHTML) {
                console.error("HTML 컨트롤을 찾을 수 없음");
                return;
            }

            oHTML.setContent(`<div id='${this._sContainerId}' style='width:600px; height:280px; min-height:280px'><canvas id='${this._sCanvasId}' /></div>`);
            
            setTimeout(() => {
                try {
                    const oCanvasElement = document.getElementById(this._sCanvasId);
                    if (!oCanvasElement) {
                        console.error("Canvas 요소를 찾을 수 없음");
                        return;
                    }

                    const ctx = oCanvasElement.getContext("2d");
                    let aChartData = this._processChartData(oData);
                    
                    let oChart = new Chart(ctx, {
                        type: "line",
                        data: {
                            labels: aChartData.aLabel,
                            datasets: [
                                {
                                    label: "BR(MM)",
                                    data: aChartData.aBRmm,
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
                                }
                                /*
                                {
                                    label: "BR(Cost)",
                                    data: aChartData.aBRCost,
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
                                */
                            ]
                        },
                        options: {
                            responsive: true,
                            maintainAspectRatio: false,
                            animation: false,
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
                                                }
                                                /*
                                                {
                                                    text: 'BR(Cost)',
                                                    fillStyle: pink,
                                                    strokeStyle: pink,
                                                    lineWidth: 1,
                                                    hidden: false,
                                                    datasetIndex: 1,
                                                    pointStyle: 'line'
                                                }
                                                */
                                            ]
                                        }
                                    },
                                },
                                datalabels: {
                                    display: true,
                                    anchor: 'end',
                                    align: function (context) {
                                        const dataIndex = context.dataIndex;
                                        const dataLength = context.dataset.data.length;
                                        //const datasets = context.chart.data.datasets;
                                        //const brMM = datasets[0].data[dataIndex];
                                        //const brCost = datasets[1].data[dataIndex];
                                        //const diff = Math.abs(brMM - brCost);
                                        
                                        /* 기존 코드
                                        if (dataIndex === 0) {
                                            if (diff <= 10) {
                                                if (context.datasetIndex === 0) {
                                                    return brMM > brCost ? -48 : 48;
                                                }
                                                else {
                                                    return brCost > brMM ? -48 : 48;
                                                }
                                            }
                                            return -48;
                                        }
                                        if (dataIndex === dataLength - 1) {
                                            if (diff <= 10) {
                                                if (context.datasetIndex === 0) {
                                                    return brMM > brCost ? 230 : -230;
                                                }
                                                else {
                                                    return brCost > brMM ? 230 : -230;
                                                }
                                            }
                                            return 230;
                                        }
                                        if (diff <= 10) {
                                            if (context.datasetIndex === 0) {
                                                return brMM > brCost ? 'top' : 'bottom';
                                            }
                                            else {
                                                return brCost > brMM ? 'top' : 'bottom';
                                            }
                                        }
                                        return 'top';
                                        */
                                       if (dataIndex === 0) {
                                            return -48;
                                        }
                                        if (dataIndex === dataLength - 1) {
                                            return 230;
                                        }
                                        return 'top';
                                    },
                                    offset: function (context) {
                                        const index = context.dataIndex;
                                        const dataLength = context.dataset.data.length;
                                        if (index === 0) {
                                            return 3;
                                        }
                                        else if (index === dataLength - 1) {
                                            return 1;
                                        }
                                        return 4;
                                    },
                                    font: {
                                        weight: 'bold',
                                        size: 12
                                    },
                                    formatter: function (value) {
                                        return value.toFixed(0) + "%";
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
                                    border: {},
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
                                    max: 100, //최대 높이 수정
                                    grid: {
                                        display: true,
                                        borderDash: [5, 5]
                                    }
                                },
                            }
                        },
                        plugins: [ChartDataLabels]
                    });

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
        _processChartData: function (oData) {
            let aBRCost = [];
            let aBRmm = [];
            let aLabel = [];

            if (Array.isArray(oData) && oData.length > 0) {
                oData.forEach(function (result) {
                    aLabel.push(result.org_name || "조직명 없음");
                    aBRmm.push(typeof result.br_mm === "number" ? result.br_mm * 100 : 0);
                    aBRCost.push(typeof result.br_cost === "number" ? result.br_cost * 100 : 0);
                });
            }
            else {
                // 기본 데이터
                aLabel = ["데이터 없음"];
                aBRmm = [0];
                aBRCost = [0];
            }

            return { aLabel, aBRmm, aBRCost };
        }
    });
});