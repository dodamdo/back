sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
    
    "bix/common/library/control/Modules"
], function (Controller, NumberFormat, EventBus,  Module) {
    "use strict";

    return Controller.extend("bix.card.divPlugin.card", {
        _sCanvasId: undefined,
        _sContainerId: undefined,
        _oMyChart: undefined,
        _oEventBus: EventBus.getInstance(),


        onInit: function () {
            // component별 id 설정
            this._createId();

            // 차트 설정
            this._setChart();


            this._oEventBus.subscribe("home", "search", this._updateChart, this);

        },

        _updateChart: async function () {
            let aData = await this._setData()

            let oChart = await this._oMyChart
            oChart.data.labels = aData.aLabel
            oChart.data.datasets[0].data = aData.aLast;
            oChart.data.datasets[1].data = aData.aCurr;
            oChart.config._config.options.plugins.groupLabels.divNameSums = aData.aGroupValue
            oChart.config._config.options.plugins.groupLabels.labels = aData.aGroup
            oChart.update();


        },

        /**
         * Component별 유일한 ID 생성
         */
        _createId: function () {
            this._sCanvasId = this.createId("canvas");
            this._sContainerId = this.createId("container");
            this._iMinHeight = 400;
        },

        _setChart: async function () {
            // 카드
            const oCard = this.getOwnerComponent().oCard;

            // Card 높이를 컨테이너 높이와 동일하게 구성
            let sCardId = oCard.getId();
            let oParentElement = document.getElementById(sCardId).parentElement;
            let iBoxWidth = Math.floor(oParentElement.clientWidth / window.innerWidth * 95);
            let iBoxHeight = Math.floor(oParentElement.clientHeight / window.innerHeight * 100);

            const oNumberFormat = NumberFormat.getFloatInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                decimals: 0
            });

            //subLabels

            let subLabels = {
                id: "subLabels",
                afterDatasetsDraw(chart, args, pluginOptions) {
                    const ctx = chart.ctx;
                    const { height, width, bottom, top } = chart.chartArea;

                    // 데이터 없는 상황에서 출력 메시지
                    const data = chart.data.datasets[0].data;
                    const hasData = data.some(v => v !== undefined && v !== null);
                    if(!hasData){  
                        ctx.save();
                        ctx.textAlign = 'center';
                        ctx.font = 'bold 20px sans-serif'
                        ctx.fillStyle = '#222'
                        ctx.fillText('데이터가 없습니다', width/2, height/2)
                        ctx.restore();
                        return
                    }

                    const xScale = chart.scales.x;
                    const aSubLabel = chart.options.plugins.groupLabels.labels;
                    const divNameSums = chart.options.plugins.groupLabels.divNameSums;

                    let grouped = {}
                    aSubLabel.forEach((divName, idx) => {
                        if (!grouped[divName]) {
                            grouped[divName] = { start: idx, end: idx };
                        } else {
                            grouped[divName].end = idx;
                        }
                    })

                    const sumMap = new Map();
                    divNameSums.forEach(obj => {
                        sumMap.set(obj.div_name, obj.sum);
                    })


                    const groupNames = Object.keys(grouped);
                    groupNames.forEach((divName, i) => {
                        let info = grouped[divName];
                        let centerIdx = (info.start + info.end) / 2;
                        let labelX = xScale.getPixelForValue(centerIdx)

                        // let iX 0;
                        // if(divName === "제조/Global사업부문") iX = 50
                        // 1. 부문명
                        ctx.save();
                        ctx.textAlign = 'center';
                        ctx.font = 'bold 15px sans-serif'
                        ctx.fillStyle = '#222'
                        ctx.fillText(divName, labelX, bottom + 50);

                        // 2. 금액(합계)
                        let sumValue = sumMap.get(divName);
                        if (sumValue !== undefined) {
                            let rawValue = sumValue / 100000000;
                            let absValue = Math.abs(rawValue)
                            let format = oNumberFormat.format(absValue);
                            let sign = sumValue >= 0 ? '+' : '\ue1e4';
                            let color = sumValue >= 0 ? "#2D99FF" : "#FA4646";
                            ctx.font = 'bold 15px SAP-icons, sans-serif'
                            ctx.fillStyle = color
                            ctx.fillText(sign + '\n' + format, labelX, bottom + 70)
                        }

                        ctx.restore();
                        // if (i === groupNames.length - 1) {
                        //     labelX = xScale.getPixelForValue(info.end) + 20;
                        // }
                        if (i === groupNames.length - 1) { return; }


                        let lastIdx = info.end;
                        let lineX = xScale.getPixelForValue(lastIdx) + (xScale.getPixelForValue(lastIdx) - xScale.getPixelForValue(lastIdx - 1)) / 2;
                        ctx.save();
                        ctx.beginPath();
                        ctx.moveTo(lineX, top);
                        ctx.lineTo(lineX, bottom + 70);
                        ctx.strokeStyle = '#000';
                        ctx.lineWidth = 1;
                        ctx.setLineDash([4.2]);
                        ctx.stroke();
                        ctx.setLineDash([]);
                        ctx.restore();
                    })
                }
            }
            let aData = await this._setData()

            let oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:${iBoxWidth}vw; height:${iBoxHeight}vh; min-height:${this._iMinHeight}px'><canvas id='${this._sCanvasId}' /></div>`);
            oHTML.attachEventOnce("afterRendering", function () {




                // 차트 색상
                let sChartColor1 = "#FA4646"
                let sChartColor2 = "#2D99FF"
                let sChartColor4 = "#ECEDEE"
                const ctx = /** @type {HTMLCanvasElement} */ (document.getElementById(this._sCanvasId)).getContext("2d");
                this._oMyChart = new Chart(ctx, {
                    type: "bar",
                    data: {
                        labels: aData.aLabel,
                        datasets: [
                            {
                                label: "전년도",
                                data: aData.aLast,
                                borderRadius: 3,
                                backgroundColor: sChartColor4,
                                yAxisID: 'y',
                                datalabels: {
                                    color: "black",
                                    size: 12,
                                },
                            },
                            {
                                label: "매출",
                                data: aData.aCurr,
                                borderRadius: 3,
                                backgroundColor: function (oContext) {  // 0보다 작으면 빨간색 적용
                                    let index = oContext.dataIndex;
                                    return (aData.aCurr[index] - aData.aLast[index] < 0) ? sChartColor1 : sChartColor2;
                                },
                                yAxisID: 'y',
                                datalabels: {
                                    color: function (oContext) {  // 0보다 작으면 빨간색 적용
                                        let index = oContext.dataIndex;
                                        return (aData.aCurr[index] - aData.aLast[index] < 0) ? sChartColor1 : sChartColor2;
                                    },
                                    size: 12,
                                },
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        layout: {
                            padding: {
                                top: 40,
                                bottom: 45,
                                left: 0,
                                right: 0,
                            }
                        },
                        plugins: {
                            legend: {
                                display: true,
                                position: 'right',                                
                                labels: {
                                    padding: 20,
                                    usePointStyle: true,
                                    generateLabels(chart) {
                                        return [
                                            {
                                                text: '전년도',
                                                fillStyle: sChartColor4,
                                                strokeStyle: sChartColor4,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 0,
                                                pointStyle: 'circle',
                                                pointBackgroundColor: sChartColor4,
                                                pointBorderColor: "white",
                                                pointBorderWidth: 3,
                                                pointRadius: 6,
                                            },
                                            {
                                                text: '매출(전년대비 상승)',
                                                fillStyle: sChartColor2,
                                                strokeStyle: sChartColor2,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 1,
                                                pointStyle: 'circle',
                                                pointBackgroundColor: sChartColor2,
                                                pointBorderColor: "white",
                                                pointBorderWidth: 3,
                                                pointRadius: 6,
                                            },
                                            {
                                                text: '매출(전년대비 하락)',
                                                fillStyle: sChartColor1,
                                                strokeStyle: sChartColor1,
                                                lineWidth: 1,
                                                hidden: false,
                                                datasetIndex: 1,
                                                pointStyle: 'circle',
                                                pointBackgroundColor: sChartColor1,
                                                pointBorderColor: "white",
                                                pointBorderWidth: 3,
                                                pointRadius: 6,
                                            },


                                        ]
                                    }
                                }
                            },
                            tooltip: {
                                callbacks: {
                                    label:
                                        function (context) {
                                            let value = context.parsed.y;
                                            let eokValue = value / 100_000_000;
                                            eokValue = Math.round(eokValue)
                                            var oNumberFormat = NumberFormat.getIntegerInstance({
                                                groupingEnabled: true,
                                                groupingSeparator: ',',
                                                decimals: 0
                                            });
                                            return `${oNumberFormat.format(eokValue)}억원`;
                                        }
                                }
                            },
                            datalabels: {   // 데이터라벨 플러그인
                                clip: false,
                                display: true,
                                color: "#555",
                                align: "top",
                                anchor: "end",
                                formatter: function (iValue) {
                                    if (iValue === 0) {
                                        return 0
                                    } else if (iValue < 100000000) {
                                        return 1
                                    } else {
                                        return oNumberFormat.format(iValue / 100000000);
                                    }
                                },


                            },
                            groupLabels: {
                                labels: aData.aGroup,
                                divNameSums: aData.aGroupValue
                            }
                        },
                        scales: {
                            x: {
                                stacked: false,
                                grid: {
                                    display: false
                                },
                                ticks: {
                                    font: {
                                        size: 13,
                                        weight: 500
                                    }
                                }
                            },
                            y: {
                                type: "linear",
                                display: true,
                                beginAtZero: true,
                                grid: {
                                    display: true,
                                    color: (context) => {
                                        return context.tick.label === '0억' ? '#acacacff'  : 'transparent'
                                    }
                                },
                                ticks: {
                                    callback: function (value) {
                                        if (value % 100000000 === 0) {
                                            return (value / 100000000).toLocaleString() + '억';
                                        };
                                    }
                                },
                            }
                        }
                    },
                    plugins: [ChartDataLabels, subLabels],

                })

            }.bind(this));
        },

        _setData: async function () {

            this.byId("cardContent").setBusy(true);

            // 세션스토리지에서 데이터 가져오기
            let oData = JSON.parse(sessionStorage.getItem("initSearchModel"));

            // 파라미터
            let dYearMonth = new Date(oData.yearMonth);
            let iYear = dYearMonth.getFullYear();
            let sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");
            let sOrgId = oData.orgId;

            // 데이터 호출 병렬 실행
            let oModel = this.getOwnerComponent().getModel("pl")

            let aResult = await oModel.bindContext(`/get_actual_q_account_sale_pl(year='${iYear}',month='${sMonth}',org_id='${sOrgId}')`).requestObject().catch((oErr) => {
                Module.displayStatusForError(this.getOwnerComponent().oCard, oErr, this.byId("cardContent"));
            });

            this.byId("cardContent").setBusy(false);

            let aData = await this._convertData(aResult.value);

            return aData
        },

        _convertData: function (aData) {
            let aLabel = [];
            let aCurr = [];
            let aLast = [];
            let aGroup = [];
            let aGroupValue = [];

            aData.forEach(
                function (oData) {
                    aLabel.push(oData.acc_name)
                    aCurr.push(oData.curr_sale)
                    aLast.push(oData.last_sale)
                    aGroup.push(oData.org_name)
                    aGroupValue.push({
                        div_name: oData.org_name,
                        sum: oData.org_sale_sum_gap
                    })
                }
            )

            return { aLabel, aCurr, aLast, aGroup, aGroupValue }
        }
    });
});           