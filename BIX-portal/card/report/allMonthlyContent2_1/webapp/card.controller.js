sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
], function (Controller, JSONModel, Module, NumberFormat, EventBus) {
    "use strict";

    return Controller.extend("bix.card.report.allMonthlyContent2_1.card", {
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
            
            this._oEventBus.subscribe("aiReport", "all-monthly-content2-1", this._onComponentDataReceived, this);
            this._oEventBus.subscribe("aireport", "infoSet", this._dataSetting, this);
        },

        /**
         * Component별 유일한 ID 생성
         */
        _createId: function () {
            this._sCanvasId = this.createId("canvas");
            this._sContainerId = this.createId("container");
            this._iMinHeight = 500;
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
            const sComponentId = "all-monthly-content2-1";
            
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
            oMyChart.data.datasets[0].data = aResults.aEmpty;
            oMyChart.data.datasets[1].data = aResults.aSales;
            oMyChart.data.datasets[2].data = aResults.aSalesTarget;
            //oMyChart.data.datasets[2].data = aResults.aEmpty;
            //oMyChart.data.datasets[3].data = aResults.aMargin;
            //oMyChart.data.datasets[4].data = aResults.aMarginTarget;
            //oMyChart.data.datasets[5].data = aResults.aSalesTarget;
            oMyChart.config._config.options.plugins.groupLabels.divNameSums = aResults.divNameSums;
            oMyChart.config._config.options.plugins.groupLabels.labels = aResults.aSubLabel;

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

            // 서브 라벨 플러그인 정의
            let subLabels = {
                id: "subLabels",
                afterDatasetsDraw(chart, args, pluginOptions) {
                    const ctx = chart.ctx;
                    const { bottom } = chart.chartArea;
                    const xScale = chart.scales.x;
                    const aSubLabel = chart.options.plugins.groupLabels.labels;
                    const divNameSums = chart.options.plugins.groupLabels.divNameSums;
                    const orgId = chart.org_id; // 전사 구분

                    let grouped = {};
                    aSubLabel.forEach((divName, idx) => {
                        if (!grouped[divName]) {
                            grouped[divName] = { start: idx, end: idx };
                        }
                        else {
                            grouped[divName].end = idx;
                        }
                    });

                    const sumMap = new Map();
                    divNameSums.forEach(obj => {
                        sumMap.set(obj.div_name, obj.sum);
                    });

                    const groupNames = Object.keys(grouped);
                    groupNames.forEach((divName, i) => {
                        let info = grouped[divName];
                        let centerIdx = (info.start + info.end) / 2;
                        let labelX = xScale.getPixelForValue(centerIdx);

                        // 1. 부문명
                        ctx.save();
                        ctx.textAlign = 'center';
                        ctx.font = 'bold 12px sans-serif';
                        ctx.fillStyle = '#222';
                        // 2. 금액(합계)
                        let sumValue = sumMap.get(divName);
                        let formattedSum = "";
                        if (sumValue !== undefined) {
                            let sign = sumValue >= 0 ? "+" : "-";
                            formattedSum = sign + Math.round(sumValue).toLocaleString() + "억";
                        }
                        if (orgId === "5") {
                            ctx.fillText(divName, labelX, bottom + 100);
                            if (formattedSum) {
                                ctx.fillText(formattedSum, labelX, bottom + 120);
                            }
                        } else {
                            ctx.fillText(divName, labelX, bottom + 75);
                            if (formattedSum) {
                                let color = sumValue >= 0 ? "#222" : "#c40f29";
                                ctx.fillStyle = color;
                                ctx.fillText(formattedSum, labelX, bottom + 95);
                            }
                        }
                        ctx.restore();

                        if (i < groupNames.length - 1) {
                            let endIdx = info.end;
                            let endX = xScale.getPixelForValue(endIdx);
                            let nextStartX = xScale.getPixelForValue(grouped[groupNames[i + 1]].start);
                            let lineX = (endX + nextStartX) / 2;

                            ctx.save();
                            ctx.beginPath();
                            ctx.moveTo(lineX, bottom);
                            ctx.lineTo(lineX, bottom + 120);
                            ctx.strokeStyle = "#000";
                            ctx.lineWidth = 1;
                            ctx.setLineDash([4.2]);
                            ctx.stroke();
                            ctx.setLineDash([]);
                            ctx.restore();
                        }
                    });
                }
            };

            let oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:950px; height:420px; min-height:420px'><canvas id='${this._sCanvasId}' /></div>`);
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
                                label: "empty(매출)",
                                data: aChartData.aEmpty,
                                yAxisId: "y",
                                stack: 1,
                                datalabels: {
                                    color: "black",
                                    offset: 16,
                                    size: 12,
                                    anchor: 'start',
                                    align: 'bottom',
                                    display: true
                                },
                            },
                            {
                                label: "당월 실적(매출)",
                                data: aChartData.aSales,
                                backgroundColor: "#c40f29",
                                yAxisID: "y",
                                stack: 1,
                                datalabels: {
                                    color: "#c40f29",
                                    offset: 0,
                                    size: 12,
                                    align: 'bottom',
                                },
                            },
                            {
                                label: "목표 실적(매출)",
                                data: aChartData.aSalesTarget,
                                backgroundColor: "#EDf0f4",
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
                                top: 40,
                                bottom: 50,
                                left: 0,
                                right: 0,
                            }
                        },
                        plugins: {
                            legend: {
                                display: true,
                                position: 'bottom',
                                labels: {
                                    padding: 50,
                                    usePointStyle: true,
                                    generateLabels(chart) {
                                        return [
                                            {
                                                text: '목표 실적',
                                                fillStyle: '#EDf0f4',
                                                strokeStyle: '#EDf0f4',
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 2,
                                                pointStyle: 'rect'
                                            },
                                            {
                                                text: '누계 매출',
                                                fillStyle: '#c40f29',
                                                strokeStyle: '#c40f29',
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 3,
                                                pointStyle: 'rect'
                                            }
                                        ];
                                    }
                                }
                            },
                            tooltip: {
                                enabled: false
                            },
                            datalabels: {
                                clip: false,
                                display: function (context) {
                                    if (context.dataset.label === '목표 마진율' || 
                                        context.dataset.label === '목표 실적(마진)' || 
                                        context.dataset.label === '목표 실적(매출)') {
                                        return false;
                                    }
                                    return true;
                                },
                                color: '#c40f29',
                                anchor: 'start',
                                align: 'bottom',
                                font: function (context) {
                                    const dataLength = context.chart.data.labels.length;
                                    if (dataLength > 10) {
                                        return { size: 10, weight: 700 };
                                    }
                                    else {
                                        return { size: 13, weight: 700 };
                                    }
                                },
                                offset: -3,
                                formatter: function (value, context) {
                                    if (context.dataset.label === 'empty(마진)' || 
                                        context.dataset.label === 'empty(매출)') {
                                        return ""; // 매출/마진 라벨 모두 숨김
                                    }

                                    // 마진 관련 데이터는 표시하지 않음
                                    if (context.dataset.label === '당월 실적(마진)' || 
                                        context.dataset.label === '당월 마진율') {
                                        return "";
                                    }

                                    // 매출 데이터만 숫자로 표시 (라벨 없이)
                                    var oNumberFormat = NumberFormat.getFloatInstance({
                                        groupingEnabled: true,
                                        groupingSeparator: ',',
                                        groupingSize: 3,
                                        decimals: 0
                                    });
                                    if (value < 100000000) {
                                        return 0;
                                    }
                                    else {
                                        return oNumberFormat.format(value / 100000000);
                                    }
                                }
                            }, 
                            groupLabels: {
                                labels: aChartData.aSubLabel || "",
                                divNameSums: aChartData.divNameSums || "",
                            }
                        },
                        scales: {
                            x: {
                                stacked: true,
                                barPercentage: 1,
                                categoryPercentage: 1,
                                grid: {
                                    display: false
                                },
                                ticks: {
                                    callback: function(value, index, ticks) {
                                        const chart = this.chart;  // Chart.js 3.x 이상에서 안전하게 chart 참조
                                        const labels = chart?.data?.labels || [];
                                        if (!labels[index]) return "";

                                        let label = labels[index];

                                        label = label.replace(/^\d+\.\s*/, "");

                                        if (chart.org_id === "5") {
                                            if (label.includes(" ")) {
                                                return label.split(" ", 2); 
                                            }
                                            else if(label.includes("/")) {
                                                return label.split(" ", 2); 
                                            }
                                            const maxLen = 7;
                                            if (label.length > maxLen) {
                                                return [label.slice(0, maxLen), label.slice(maxLen)];
                                            }
                                        }
                                        
                                        return label;
                                    },
                                    padding: function(context) {
                                        return context.chart.org_id === "5" ? 15 : 30; 
                                    },
                                    font: function(context) {
                                        if (context.chart.org_id === "5") {
                                        return { size: 10 };   // 전사 → 굵게, 크게
                                        } else {
                                        return { size: 12 }; // 부문 → 기본
                                        }
                                    },
                                    maxRotation: function(context) {
                                        return context.chart.org_id === "5" ? 45 : 0; 
                                    },
                                    minRotation: function(context) {
                                        return context.chart.org_id === "5" ? 45 : 0;
                                    },
                                    align: 'center',
                                }
                            },
                            y: {
                                type: "linear",
                                display: true,
                                position: 'left',
                                grid: {
                                    display: false
                                },
                                stacked: true,
                                ticks: {
                                    callback: function (value) {
                                        if (value % 100000000 === 0) {
                                            return (value / 100000000).toLocaleString() + '억';
                                        }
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
                    plugins: [ChartDataLabels, subLabels],
                });

                oChart.org_tp = oSessionData.org_tp;
                oChart.org_id = oSessionData.orgId;
                this._aMyChart?.push(oChart);
                //this.dataLoad();
            }.bind(this));

            //this.getView().getModel("ui").setProperty("/bBusyFlag", false);
        },

        /**
         * 데이터 처리 (기존 _dataSetting을 _dataProcessing으로 이름 변경)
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
            let aSubLabel = [];
            let aEmpty = [];

            let divNamesOrdered = aResults.map(item => item.div_name).filter((v, i, arr) => arr.indexOf(v) === i);
            let divNameSums = divNamesOrdered.map(divName => ({
                div_name: divName,
                sum: aResults.find(item => item.div_name === divName && item.type === "매출").div_value / 100000000
            }));

            aResults.forEach(function (result) {
                if (result.type === "매출") {
                    aSales.push(result.actual_curr_ym_value);
                    aSalesTarget.push(result.target_curr_y_value * 100000000 - result.actual_curr_ym_value);
                    aLabel.push(result.account_nm);
                    aSubLabel.push(result.div_name);
                    aEmpty.push(0);
                }
            });

            return { aLabel, aMargin, aSales, aSalesTarget, aMarginTarget, aMarginRate, aMarginRateTarget, aEmpty, aSubLabel, divNameSums };
        }
    });
});