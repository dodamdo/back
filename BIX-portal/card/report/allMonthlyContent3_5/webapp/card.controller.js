sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, EventBus) {
    "use strict";

    return Controller.extend("bix.card.report.allMonthlyContent3_5.card", {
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

            this._oEventBus.subscribe("aiReport", "all-monthly-content3-5", this._onComponentDataReceived, this);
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
         * 컴포넌트 데이터 수신 처리
         */
        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            if (!oEventData || !oEventData.data) {
                console.warn("유효하지 않은 데이터");
                return;
            }

            // 차트가 이미 생성되어 있으면 업데이트, 아니면 새로 생성
            if (this._bChartCreated && this._aMyChart.length > 0) {
                this._updateChart({ data: oEventData.data, org_tp: "all" });
            }
            else {
                this._setChart(null, null, { data: oEventData.data, org_tp: "all" });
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
            const sComponentId = "all-monthly-content3-5";
            
            if (oComponentData[sComponentId]) {
                if (this._bChartCreated && this._aMyChart.length > 0) {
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
        _updateChart: function (oData) {
            try {
                let aResults = this._dataSetting(oData.data);
                let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);

                if (!oMyChart) {
                    console.warn("차트를 찾을 수 없음, 새로 생성");
                    this._bChartCreated = false;
                    this._setChart(null, null, oData);
                    return;
                }

                // Y축 최대값 계산
                let maxTake = Math.max(...aResults.aTake);
                let maxSale = Math.max(...aResults.aSale);
                let baseY = Math.floor(Math.max(maxTake, maxSale));
                baseY = Math.ceil(baseY / 10) * 10;
                let stepSize = this._getDigit(baseY);
                let iYAxisMax = baseY * 1.1;

                // 데이터 업데이트
                oMyChart.data.labels = aResults.aLabel;
                oMyChart.data.datasets[0].data = aResults.aChance;
                oMyChart.data.datasets[1].data = aResults.aTake;
                oMyChart.data.datasets[2].data = aResults.aSale;
                oMyChart.options.scales.y.max = iYAxisMax;
                oMyChart.options.scales.y.ticks.stepSize = stepSize;
                
                oMyChart.update('none');
                this.dataLoad();
            } catch (error) {
                console.error("차트 업데이트 오류:", error);
            }
        },

        /**
         * 차트 생성
         */
        _setChart: function (sChannel, sEventId, oData) {
            if (!oData || !oData.data) {
                console.warn("생성할 데이터가 없음");
                return;
            }

            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
            }
            if (this.getView()._sOrgTp !== oData.org_tp) return;

            const pink = "#ff9eac";
            const red = "#c40f29";
            const orange = "#ff7a01";

            // 사업 기회 건수 라벨 플러그인
            const customLabel = {
                id: "customLabel",
                afterDatasetsDraw(chart, args, pluginOptions) {
                    const ctx = chart.ctx;
                    const xScale = chart.scales.x;
                    const yScale = chart.scales.y;
                    const labels = chart.data.labels;
                    const aChance = chart.data.datasets[0].data;

                    ctx.save();
                    ctx.textAlign = 'center';
                    ctx.font = 'bold 12px sans-serif';
                    ctx.fillStyle = orange;

                    labels.forEach((label, i) => {
                        const x = xScale.getPixelForValue(i);
                        const y = yScale.bottom + 30;
                        const chanceValue = aChance[i];
                        if (chanceValue && chanceValue > 0) {
                            ctx.fillText(`${chanceValue}건`, x, y);
                        }
                    });
                    ctx.restore();
                }
            };

            let oHTML = this.byId("html");
            if (!oHTML) {
                console.error("HTML 컨트롤을 찾을 수 없음");
                return;
            }

            oHTML.setContent(`<div id='${this._sContainerId}' style='width:450px; height:255px; min-height:255px'><canvas id='${this._sCanvasId}' /></div>`);
            
            setTimeout(() => {
                try {
                    const oCanvasElement = document.getElementById(this._sCanvasId);
                    if (!oCanvasElement) {
                        console.error("Canvas 요소를 찾을 수 없음");
                        return;
                    }

                    const ctx = oCanvasElement.getContext("2d");
                    let aData = this._dataSetting(oData.data);

                    // Y축 최대값 계산
                    let maxTake = Math.max(...aData.aTake);
                    let maxSale = Math.max(...aData.aSale);
                    let baseY = Math.floor(Math.max(maxTake, maxSale));
                    baseY = Math.ceil(baseY / 10) * 10;
                    let iYAxisMax = baseY * 1.1;
                    let stepSize = this._getDigit(baseY);

                    let oChart = new Chart(ctx, {
                        type: "bar",
                        data: {
                            labels: aData.aLabel,
                            datasets: [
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
                                        padding: 30,
                                        generateLabels(chart) {
                                            return [
                                                {
                                                    text: '수주액',
                                                    fillStyle: pink,
                                                    strokeStyle: pink,
                                                    lineWidth: 1,
                                                    hidden: false,
                                                    datasetIndex: 1,
                                                    pointStyle: 'rect'
                                                },
                                                {
                                                    text: '매출액',
                                                    fillStyle: red,
                                                    strokeStyle: red,
                                                    lineWidth: 1,
                                                    hidden: false,
                                                    datasetIndex: 2,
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
                                            ];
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
                                    border: {},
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
                                }
                            }
                        },
                        plugins: [ChartDataLabels, customLabel],
                    });

                    oChart.org_tp = oData.org_tp;
                    this._aMyChart.push(oChart);
                    this._bChartCreated = true;
                    this.dataLoad();
                } catch (error) {
                    console.error("차트 생성 오류:", error);
                }
            }, 100);
        },

        /**
         * Y축 스텝 크기 계산
         */
        _getDigit: function (iNumber) {
            if (iNumber > 1000) {
                return 1000;
            }
            else if (iNumber > 100) {
                return 100;
            }
            else if (iNumber > 10) {
                return 10;
            }
            else {
                return 1;
            }
        },

        /**
         * 카드 로딩 완료 이벤트 발행
         */
        dataLoad: function () {
            const oEventBus = sap.ui.getCore().getEventBus();
            oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getViewName()
            });
        },

        /**
         * 차트 데이터 처리
         */
        _dataSetting: function (oData) {
            let aLabel = ["100억 이상", "50~100억", "30~50억", "10~30억", "5~10억", "1~5억", "1억 이하"];
            let aTake = [];
            let aSale = [];
            let aChance = [];
            
            if (oData && typeof oData === 'object' && !Array.isArray(oData)) {
                if (oData.order && oData.sale && oData.cnt) {
                    // 올바른 데이터 매핑
                    aTake = [
                        oData.order["more10bil"] || 0,        // 100억 이상
                        oData.order["5bil_10bil"] || 0,       // 50~100억
                        oData.order["3bil_5bil"] || 0,        // 30~50억
                        oData.order["1bil_3bil"] || 0,        // 10~30억
                        oData.order["500mil_1bil"] || 0,      // 5~10억
                        oData.order["100mil_500mil"] || 0,    // 1~5억
                        oData.order["less100mil"] || 0        // 1억 이하
                    ];
                    
                    aSale = [
                        oData.sale["more10bil"] || 0,         // 100억 이상
                        oData.sale["5bil_10bil"] || 0,        // 50~100억
                        oData.sale["3bil_5bil"] || 0,         // 30~50억
                        oData.sale["1bil_3bil"] || 0,         // 10~30억
                        oData.sale["500mil_1bil"] || 0,       // 5~10억
                        oData.sale["100mil_500mil"] || 0,     // 1~5억
                        oData.sale["less100mil"] || 0         // 1억 이하
                    ];
                    
                    aChance = [
                        oData.cnt["more10bil"] || 0,          // 100억 이상
                        oData.cnt["5bil_10bil"] || 0,         // 50~100억
                        oData.cnt["3bil_5bil"] || 0,          // 30~50억
                        oData.cnt["1bil_3bil"] || 0,          // 10~30억
                        oData.cnt["500mil_1bil"] || 0,        // 5~10억
                        oData.cnt["100mil_500mil"] || 0,      // 1~5억
                        oData.cnt["less100mil"] || 0          // 1억 이하
                    ];
                }
            }
            // 배열로 오는 경우를 위한 처리
            else if (Array.isArray(oData) && oData.length > 0 && oData[0]) {
                const oFirstResult = oData[0];
                
                if (oFirstResult.order && oFirstResult.sale && oFirstResult.cnt) {
                    aTake = [
                        oFirstResult.order["more10bil"] || 0,
                        oFirstResult.order["5bil_10bil"] || 0,
                        oFirstResult.order["3bil_5bil"] || 0,
                        oFirstResult.order["1bil_3bil"] || 0,
                        oFirstResult.order["500mil_1bil"] || 0,
                        oFirstResult.order["100mil_500mil"] || 0,
                        oFirstResult.order["less100mil"] || 0
                    ];
                    
                    aSale = [
                        oFirstResult.sale["more10bil"] || 0,
                        oFirstResult.sale["5bil_10bil"] || 0,
                        oFirstResult.sale["3bil_5bil"] || 0,
                        oFirstResult.sale["1bil_3bil"] || 0,
                        oFirstResult.sale["500mil_1bil"] || 0,
                        oFirstResult.sale["100mil_500mil"] || 0,
                        oFirstResult.sale["less100mil"] || 0
                    ];
                    
                    aChance = [
                        oFirstResult.cnt["more10bil"] || 0,
                        oFirstResult.cnt["5bil_10bil"] || 0,
                        oFirstResult.cnt["3bil_5bil"] || 0,
                        oFirstResult.cnt["1bil_3bil"] || 0,
                        oFirstResult.cnt["500mil_1bil"] || 0,
                        oFirstResult.cnt["100mil_500mil"] || 0,
                        oFirstResult.cnt["less100mil"] || 0
                    ];
                }
            }

            // 기본값 설정 (데이터가 없는 경우)
            if (aTake.length === 0) {
                aTake = new Array(7).fill(0);
                aSale = new Array(7).fill(0);
                aChance = new Array(7).fill(0);
            }

            return { aLabel, aTake, aSale, aChance };
        }
    });
});