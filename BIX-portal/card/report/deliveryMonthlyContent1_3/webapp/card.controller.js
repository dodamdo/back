sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
], function (Controller, JSONModel, Module, ODataModel, NumberFormat, EventBus, Filter, FilterOperator) {
    "use strict";

    return Controller.extend("bix.card.report.deliveryMonthlyContent1_3.card", {
        _sCanvasId: undefined,
        _sContainerId: undefined,
        _oEventBus: EventBus.getInstance(),
        _aMyChart: [],
        _sOrgTp: undefined,

        onInit: function () {
            // component별 id 설정
            this._createId();

            this._setTopOrgModel();

            this._oEventBus.publish("aireport", "isCardSubscribed", {
                cardId: this.getView().getViewName()
            });

            this._oEventBus.subscribe("aiReport", "delivery-monthly-content1-3", this._onComponentDataReceived, this);
            this._oEventBus.subscribe("aireport", "infoSet", this._onInfoSet, this);
        },

        /**
         * 컴포넌트 데이터 수신 처리
         * @param {string} sChannelId - 채널 ID
         * @param {string} sEventId - 이벤트 ID (컴포넌트 ID)
         * @param {Object} oEventData - 이벤트 데이터
         */
        _onComponentDataReceived: function (sChannelId, sEventId, oEventData) {
            console.log("컴포넌트 데이터 수신:", sEventId, oEventData);

            // 받은 데이터를 현재 카드에 적용
            this._setChartWithComponentData(oEventData.data);
        },

        /**
         * 세션 정보 변경 처리
         */
        _onInfoSet: function () {
            // 세션에서 컴포넌트 데이터 확인
            const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
            const sComponentId = "delivery-monthly-content1-3";

            if (oComponentData[sComponentId]) {
                console.log("세션에서 컴포넌트 데이터 로드:", sComponentId);
                this._setChartWithComponentData(oComponentData[sComponentId].result_data);
            }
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
         * 컴포넌트 데이터로 차트 업데이트
         */
        _updateChart: async function (oData) {
            let aResults = await this._dataSetting(oData);

            let oMyChart = this._aMyChart.find(oChart => oChart.canvas.id === this._sCanvasId);

            if (oMyChart) {
                oMyChart.data.labels = aResults.aLabel;
                oMyChart.data.datasets[0].data = aResults.aData;
                oMyChart.update();
            }
        },

        /**
         * 컴포넌트 데이터로 차트 설정
         */
        _setChartWithComponentData: async function (oData) {
            let oSessionData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");

            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oSessionData.org_tp || "delivery";
            }

            // 기존 차트가 있으면 업데이트만
            let bSetChart = this._aMyChart.find(oChart => oChart.org_tp === this.getView()._sOrgTp);
            if (!!bSetChart) {
                this._updateChart(oData);
                return;
            }

            // 카드 높이 설정
            const oCard = this.getOwnerComponent().oCard;
            let sCardId = oCard.getId();
            let oParentElement = document.getElementById(sCardId).parentElement;

            let aData = await this._dataSetting(oData);

            let oHTML = this.byId("html");
            oHTML.setContent(`<div id='${this._sContainerId}' style='width:300px; height:250px; min-height:250px'><canvas id='${this._sCanvasId}' /></div>`);
            oHTML.attachEventOnce("afterRendering", async function () {
                // 차트 구성
                const ctx = /** @type {HTMLCanvasElement} */ (document.getElementById(this._sCanvasId)).getContext("2d");

                let oChart = new Chart(ctx, {
                    type: "bar",
                    data: {
                        labels: aData.aLabel,
                        datasets: [{
                            data: aData.aData,
                            backgroundColor: function (context) {
                                if (context.dataset.data[context.dataIndex] > 0) {
                                    return "#0e6ca5";
                                }
                                else if (context.dataset.data[context.dataIndex] < 0) {
                                    return "#7b7b7b";
                                }
                            },
                            xAxisID: 'x',
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        indexAxis: 'y',
                        layout: {
                            padding: {
                                top: 0,
                                bottom: 0,
                                left: -20,
                                right: 50,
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
                                color: function (context) {
                                    if (context.dataset.data[context.dataIndex] > 0) {
                                        return "#0e6ca5";
                                    }
                                    else if (context.dataset.data[context.dataIndex] < 0) {
                                        return "#7b7b7b";
                                    }
                                },
                                anchor: 'end',
                                align: 'right',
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
                                        decimals: 2
                                    });
                                    if (value > 0) {
                                        return "+" + oNumberFormat.format(value) + "%";
                                    }
                                    else if (value < 0) {
                                        return oNumberFormat.format(value) + "%";
                                    }
                                }
                            },
                        },
                        scales: {
                            y: {
                                ticks: {
                                    display: true,
                                    padding: 0
                                },
                                title: {
                                    display: true
                                },
                                grid: {
                                    display: false
                                },
                                stacked: 'true',
                                categoryPercentage: 1.2
                            },
                            x: {
                                position: 'bottom',
                                display: true,
                                min: -100,
                                max: 100,
                                title: {
                                    display: false,
                                },
                                grid: {
                                    display: true,
                                },
                                ticks: {
                                    stepSize: 25,
                                    callback: function (value) {
                                        return value + "%";
                                    }
                                }
                            }
                        }
                    },
                    plugins: [ChartDataLabels],
                });

                oChart.org_tp = this.getView()._sOrgTp;
                this._aMyChart?.push(oChart);
                this._ovserveResize(this.byId(this._aContainerId));
            }.bind(this));
        },

        _ovserveResize: function (oElement, i) {
            if (!this._resizeObserver) {
                this._resizeObserver = new ResizeObserver(() => {
                    this._oMyChart.resize();
                });
            }
        },

        _dataSetting: async function (oDataResult) {
            await this._setTopOrgModel();
            await this._setCloudOrgModel();
            const topOrgModel = this.getView().getModel("topOrgModel").getData();
            const cloudgModel = this.getView().getModel("cloudOrgModel").getData();

            let oSessionData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");
            let oValue = Array.isArray(oDataResult) ? oDataResult[0] : oDataResult;
            let sOrgType = oSessionData['org_tp'];
            let sOrgId = oSessionData['orgId'];

            let aLabel, aData;

            if (sOrgId === topOrgModel.org_id) {
                aLabel = ["매출", "마진", "마진율", "DT 매출"];
                aData = [oValue.sale_gap, oValue.margin_gap, oValue.margin_rate_gap, oValue.dt_gap];
            }
            else if (sOrgId != topOrgModel.org_id && sOrgType === 'account') {
                aLabel = ["매출", "DT 매출", "RoHC", "공헌이익"];
                aData = [oValue.sale_gap, oValue.dt_gap, oValue.rohc_gap, oValue.contribution_gap];
            }
            else if (sOrgId != topOrgModel.org_id && sOrgType === 'delivery' && sOrgId != cloudgModel.org_id) {
                aLabel = ["마진율", "DT 매출", "BR", "RoHC"];
                aData = [oValue.margin_rate_gap, oValue.dt_gap, oValue.br_mm_gap, oValue.rohc_gap];
            }
            else if (sOrgId === cloudgModel.org_id && sOrgType === 'delivery') {
                aLabel = ["매출", "마진율", "DT 매출", "BR", "RoHC", "공헌이익", "Non-MM"];
                aData = [oValue.sale_gap, oValue.margin_rate_gap,
                oValue.dt_gap, oValue.br_mm_gap, oValue.rohc_gap, oValue.contribution_gap, oValue.nonmm_gap];
            }

            return {
                aLabel,
                aData
            };
        },

        /**
         * 최상위 조직 값 모델 설정
         */
        _setTopOrgModel: async function () {
            const oModel = new ODataModel({
                serviceUrl: "../odata/v4/cm/",
                synchronizationMode: "None",
                operationMode: "Server"
            });

            const andFilter = new Filter([
                new Filter("org_id", FilterOperator.NE, null),
                new Filter("org_tag", FilterOperator.EQ, 'C'),
                new Filter([
                    new Filter("org_parent", FilterOperator.EQ, null),
                    new Filter("org_parent", FilterOperator.EQ, ''),
                ], false)
            ], true);

            const oBinding = oModel.bindList("/org_full_level", undefined, undefined, andFilter);
            await oBinding.requestContexts().then((aContext) => {
                const aData = aContext.map(ctx => ctx.getObject());
                this.getView().setModel(new JSONModel(aData[0]), "topOrgModel");
            });
        },

        /**
         * Cloud 부문 조직 값 모델 설정
         */
        _setCloudOrgModel: async function () {
            const oModel = new ODataModel({
                serviceUrl: "../odata/v4/cm/",
                synchronizationMode: "None",
                operationMode: "Server"
            });

            const andFilter = new Filter([
                new Filter("org_ccorg_cd", FilterOperator.EQ, "195200"),
                new Filter("org_tag", FilterOperator.EQ, 'C'),
            ], true);

            const oBinding = oModel.bindList("/org_full_level", undefined, undefined, andFilter);
            await oBinding.requestContexts().then((aContext) => {
                const aData = aContext.map(ctx => ctx.getObject());
                this.getView().setModel(new JSONModel(aData[0]), "cloudOrgModel");
            });
        }
    });
});