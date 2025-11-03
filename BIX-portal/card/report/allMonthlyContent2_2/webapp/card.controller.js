sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.report.allMonthlyContent2_2.card", {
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
            
            this._oEventBus.subscribe("aiReport", "all-monthly-content2-2", this._onComponentDataReceived, this);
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
         * @param {string} sChannelId - 채널 ID
         * @param {string} sEventId - 이벤트 ID (컴포넌트 ID)
         * @param {Object} oEventData - 이벤트 데이터
         */
        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            console.log("컴포넌트 데이터 수신:", sEventId, oEventData);
            
            // 받은 데이터를 현재 카드에 적용
            this._processComponentData(oEventData.data);
        },

        /**
         * 컴포넌트 데이터 처리 및 차트 생성/업데이트
         * @param {Array} aData - 컴포넌트 데이터 배열
         */
        _processComponentData: function(aData) {
            if (!Array.isArray(aData) || aData.length === 0) {
                console.warn("데이터가 없습니다:", aData);
                return;
            }

            const oSessionData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");
            
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oSessionData.org_tp;
            }
            if (this.getView()._sOrgTp !== oSessionData.org_tp) return;

            // 기존 차트가 있는 경우 업데이트, 없는 경우 새로 생성
            let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);
            
            if (oMyChart) {
                this._updateChart(aData);
            }
            else {
                this._setChart(aData);
            }
        },

        /**
         * 세션 데이터 기반 설정
         */
        _dataSetting: function() {
            const oData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");
            
            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
            }
            if (this.getView()._sOrgTp !== oData.org_tp) return;

            // 세션에서 컴포넌트 데이터 확인
            const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
            const sComponentId = "all-monthly-content2-2";
            
            if (oComponentData[sComponentId]) {
                console.log("세션에서 컴포넌트 데이터 로드:", sComponentId);
                this._processComponentData(oComponentData[sComponentId].result_data);
            }
        },

        /**
         * 차트 업데이트
         */
        _updateChart: async function (aData) {
            let aResults = await this._dataProcessing(aData);
            let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);

            if (!oMyChart) return;

            oMyChart.data.labels = aResults.aLabel;
            // 라인(누계 마진율) 데이터 정확히 주입
            oMyChart.data.datasets[0].data = aResults.aMarginRate;
            oMyChart.data.datasets[1].data = aResults.aEmpty;        // empty(매출)
            oMyChart.data.datasets[2].data = aResults.aSales;        // 누계 매출
            oMyChart.data.datasets[3].data = aResults.aSalesTarget;  // 목표 매출
            oMyChart.data.datasets[4].data = aResults.aEmpty;        // empty(마진)
            oMyChart.data.datasets[5].data = aResults.aMargin;       // 누계 마진
            oMyChart.data.datasets[6].data = aResults.aMarginTarget; // 목표 마진
            
            oMyChart.update();
        },

        /**
         * 차트 생성
         */
        _setChart: async function (aData) {
            const oSessionData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");

            // 이미 같은 org_tp에 대해 차트가 만들어진 경우 Return
            let bSetChart = this._aMyChart.find(oChart => oChart.org_tp === oSessionData.org_tp);
            if (!!bSetChart) return;

            // 카드 높이 설정
            const oCard = this.getOwnerComponent().oCard;
            let sCardId = oCard.getId();
            let oParentElement = document.getElementById(sCardId).parentElement;

            let orange = "#ff7a01";
            let gray = "#595959";
            let red = "#c40f29";
            let lightGray = "#edf0f4";

            let oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:950px; height:380px; min-height:380px'><canvas id='${this._sCanvasId}' /></div>`);
            oHTML.attachEventOnce("afterRendering", async function () {
                // 차트 구성
                const ctx = document.getElementById(this._sCanvasId).getContext("2d");

                // 데이터 요청
                let aChartData = await this._dataProcessing(aData);

                let oChart = new Chart(ctx, {
                    type: "bar",
                    data: {
                        labels: aChartData.aLabel,
                        datasets: [
                            {
                                label: "당월 누계 마진율",
                                data: aChartData.aMarginRate,
                                backgroundColor: orange,
                                borderColor: orange,
                                type: "line",
                                yAxisID: 'y1',
                                datalabels: {
                                    color: orange,
                                    offset: -35,
                                    size: 8,
                                },
                                fill: false,
                                pointBackgroundColor: orange,
                                pointBorderColor: "white",
                                pointBorderWidth: 3,
                                pointRadius: 4,
                            },
                            {
                                label: "empty(매출)",
                                data: aChartData.aEmpty,
                                yAxisId: "y",
                                stack: 1,
                                datalabels: {
                                    color: "black",
                                    offset: 16,
                                    size: 12,
                                    anchor: 'start',
                                    align: 'bottom'
                                },
                            },
                            {
                                label: "누계 실적(매출)",
                                data: aChartData.aSales,
                                backgroundColor: red,
                                yAxisID: "y",
                                stack: 1,
                                datalabels: {
                                    color: red,
                                    offset: 0,
                                    size: 12,
                                },
                            },
                            {
                                label: "목표 실적(매출)",
                                data: aChartData.aSalesTarget,
                                backgroundColor: lightGray,
                                yAxisID: "y",
                                stack: 1,
                            },
                            {
                                label: "empty(마진)",
                                data: aChartData.aEmpty,
                                yAxisId: "y",
                                stack: 2,
                                datalabels: {
                                    color: "black",
                                    offset: 16,
                                    size: 12,
                                    anchor: 'end',
                                    align: 'bottom'
                                },
                            },
                            {
                                label: "누계 실적(마진)",
                                data: aChartData.aMargin,
                                backgroundColor: "#ff9eac",
                                yAxisID: "y",
                                stack: 2,
                                datalabels: {
                                    color: "#ff9eac",
                                    offset: 0,
                                    size: 12,
                                },
                            },
                            {
                                label: "목표 실적(마진)",
                                data: aChartData.aMarginTarget,
                                backgroundColor: lightGray,
                                yAxisID: "y",
                                stack: 2,
                            },
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        layout: {
                            padding: { top: 40, bottom: 0, left: 0, right: 0 }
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
                                                text: '목표 실적',
                                                fillStyle: lightGray,
                                                strokeStyle: lightGray,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 3,
                                                pointStyle: 'rect'
                                            },
                                            {
                                                text: '누계 매출',
                                                fillStyle: red,
                                                strokeStyle: red,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 2,
                                                pointStyle: 'rect'
                                            },
                                            {
                                                text: '누계 마진',
                                                fillStyle: "#ff9eac",
                                                strokeStyle: "#ff9eac",
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 5,
                                                pointStyle: 'rect'
                                            },
                                            {
                                                text: '당월 누계 마진율',
                                                fillStyle: orange,
                                                strokeStyle: orange,
                                                lineWidth: 2,
                                                hidden: false,
                                                datasetIndex: 0,
                                                pointStyle: 'line'
                                            }
                                        ];
                                    }
                                }
                            },
                            tooltip: { enabled: false },
                            datalabels: {
                                clip: false,
                                display: function (context) {
                                    if (context.dataset.label === '목표 실적(마진)') return false;
                                    if (context.dataset.label === '목표 실적(매출)') return false;
                                    return true;
                                },
                                color: '#c40f29',
                                anchor: 'start',
                                align: 'bottom',
                                font: { weight: 'bold', size: 12 },
                                offset: -3,
                                formatter: function (value, context) {
                                    // 누계 마진율 포맷팅 + null/NaN 안전 처리
                                    if (context.dataset.label === '당월 누계 마진율') {
                                        if (value == null || isNaN(value)) return null;
                                        var oNumberFormat = NumberFormat.getFloatInstance({
                                            groupingEnabled: true,
                                            groupingSeparator: ',',
                                            groupingSize: 3,
                                            decimals: 2
                                        });
                                        return oNumberFormat.format(value) + "%";
                                    }
                                    else {
                                        if (context.dataset.label === 'empty(마진)') {
                                            return "마진";
                                        }
                                        else if (context.dataset.label === 'empty(매출)') {
                                            return "매출";
                                        }
                                        var oNumberFormat2 = NumberFormat.getFloatInstance({
                                            groupingEnabled: true,
                                            groupingSeparator: ',',
                                            groupingSize: 3,
                                            decimals: 0
                                        });
                                        if (typeof value !== "number" || value < 100000000) {
                                            return null;
                                        }
                                        else {
                                            return oNumberFormat2.format(value / 100000000);
                                        }
                                    }
                                }
                            }
                        },
                        scales: {
                            x: {
                                stacked: true,
                                barPercentage: 1,
                                categoryPercentage: 1,
                                grid: { display: false },
                                ticks: {
                                    padding: 30,
                                    font: { size: 13, weight: 500 }
                                }
                            },
                            y: {
                                type: "linear",
                                display: true,
                                position: 'left',
                                stacked: true,
                                grid: { display: false },
                                ticks: {
                                    callback: function (value) {
                                        if (value % 100000000 === 0) {
                                            return (value / 100000000).toLocaleString() + '억';
                                        }
                                    }
                                },
                                beginAtZero: true,
                                min: 0,
                                title: { display: false }
                            },
                            y1: {
                                type: "linear",
                                display: true,
                                grid: { display: false },
                                position: 'right',
                                ticks: {
                                    callback: function (value) { return value + '%'; }
                                },
                                title: { display: false }
                            }
                        }
                    },
                    plugins: [ChartDataLabels],
                });

                oChart.org_tp = oSessionData.org_tp;
                this._aMyChart?.push(oChart);
            }.bind(this));
        },

        /**
         * 데이터 처리 (기존 _dataSetting을 _dataProcessing으로 이름 변경)
         * - 매출/마진은 누계(YTD) 값이 들어온다고 가정
         * - 누계 마진율 = margin / sale * 100
         */
        _dataProcessing: async function (aData) {
            let aResults = aData;
            let aSales = [];
            let aSalesTarget = [];
            let aMargin = [];
            let aMarginTarget = [];
            let aMarginRate = [];
            let aMarginRateTarget = [];
            let aLabel = [];
            let aEmpty = [];

            aResults.forEach(function (result) {
                aLabel.push(result.org_name);

                // 누계 금액
                aSales.push(result.sale);
                aSalesTarget.push(result.sale_target);
                aMargin.push(result.margin);
                aMarginTarget.push(result.margin_target);

                // 누계 마진율 계산 (0/NaN 방지)
                const sale = typeof result.sale === "number" ? result.sale : 0;
                const margin = typeof result.margin === "number" ? result.margin : 0;
                const rate = sale !== 0 ? (margin / sale) * 100 : null;
                aMarginRate.push(rate);

                // (선택) 누계 목표 마진율
                const saleTarget = typeof result.sale_target === "number" ? result.sale_target : 0;
                const marginTarget = typeof result.margin_target === "number" ? result.margin_target : 0;
                const rateTarget = saleTarget !== 0 ? (marginTarget / saleTarget) * 100 : null;
                aMarginRateTarget.push(rateTarget);

                aEmpty.push(0);
            });

            return { aLabel, aMargin, aSales, aSalesTarget, aMarginTarget, aMarginRate, aMarginRateTarget, aEmpty };
        }
    });
});