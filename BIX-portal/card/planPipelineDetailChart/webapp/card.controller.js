
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules",
    "sap/ui/core/EventBus",
    "sap/ui/core/format/NumberFormat",
], function (Controller, JSONModel, Module, EventBus, NumberFormat) {
    "use strict";

    /**
     * @typedef {sap.m.Select} Select
     */
    return Controller.extend("bix.card.planPipelineDetailChart.card", {
        _aCanvasId: [],
        _aContainerId: [],
        _oEventBus: EventBus.getInstance(),
        _oMyChart: [],
        _aChartData: [],
        _aButtonBox: ["buttonBox-Lead", "buttonBox-Contracted", "buttonBox-DealLost", "buttonBox-Deselected"],



        onInit: function () {
            this._asyncInit();
        },

        _asyncInit: async function () {
            this.byId("cardContent").setBusy(true)
            // component별 id 설정
            this._createId();

            // scrollContainer 높이 지정
            this._setScrollContainerHeight();

            //setSegmentButton 설정
            this._setSegmentButton();

            //버튼박스 설정
            this._buttonBoxSetting();

            //데이터 셋팅
            await this._dataLoad().then(() => {
                // 차트 설정
                this._setChart1();

                // 이벤트 버스 설정
                this._oEventBus.subscribe("pl", "search", this._eventBus, this);
                this.byId("cardContent").setBusy(false)
            });

        },

        _setScrollContainerHeight: function () {
            let sCardHeight = this.getOwnerComponent().oCard.getDomRef().offsetHeight
            this.byId('cardContent').setHeight(Number(sCardHeight) * 0.83 + "px")
        },

        //segmentButton model setting
        _setSegmentButton: function () {
            //규모, 월별로 설정
            this.getView().setModel(new JSONModel({ type: 'amt', dateType: 'monthly' }), "uiModel")
        },
        //이벤트 버스 
        _eventBus: async function () {
            this.byId("cardContent").setBusy(true)
            // 메인화면의 차트 1 데이터 로딩
            await this._dataLoad();
            // 차트 1 데이터 업데이트
            this._chart1Update();

            // 2번째 차트 만들어진적 있을 경우에 진행
            if (!!this._oMyChart[1]) {
                // 차트 2 데이터 불러오기
                this._viewDataSetting();
                // 차트 2 업데이트
                this._chart2Update();
            }
            this.byId("cardContent").setBusy(false)
        },

        _dataLoad: async function () {
            //data model binding
            await this._dataSetting2();

            // 상단 카드에 관련덴 데이터 모델 불러오기
            let oData = await this.getView().getModel("headerCardModel").getData()

            // data에 따라 텍스트 변환
            // 각 데이터 이름
            let aTarget = ["Lead", "Contracted", "Deal Lost", "Deselected"]
            let aBoxList = this._aButtonBox;

            //현재 선택된것이 규모인지 금액인지에 따라 참조 데이터 변경
            let oUiData = this.getView().getModel("uiModel").getData()

            // 컬렴명의 띄어쓰기로 인해서 두개 사이의 로직 생성 보단, for문의 i로 연결
            for (let i = 0; i < aTarget.length; i++) {
                //대상 박스 불러옴
                let oBox = this.byId(aBoxList[i])
                // 이번 달 이번 주 텍스트 관련
                if (oUiData.dateType === 'monthly') {
                    // oBox.getItems()[0].getItems()[1].setText("이번 달")
                    oBox.getItems()[0].getItems()[1].setText(oUiData.sDateTypeString)
                    oBox.getItems()[1].getItems()[1].getItems()[0].setText("전월 대비")
                } else {
                    // oBox.getItems()[0].getItems()[1].setText("이번 주")
                    oBox.getItems()[0].getItems()[1].setText(oUiData.sDateTypeString)
                    oBox.getItems()[1].getItems()[1].getItems()[0].setText("전주 대비")
                }
                // 규모 건수 관련
                if (oUiData.type === 'cnt') {
                    let sValue = oData[aTarget[i]]['curr_rodr_' + oUiData.type]
                    if (sValue !== 0) { sValue = Module.valueFormat('건수', sValue) } else { sValue }
                    oBox.getItems()[1].getItems()[0].getItems()[0].setText(sValue)
                    oBox.getItems()[1].getItems()[0].getItems()[1].setText('건')
                } else {
                    let sValue = oData[aTarget[i]]['curr_rodr_' + oUiData.type]
                    if (sValue !== 0) { sValue = Module.valueFormat('billion', sValue / 100000000) } else { sValue }
                    oBox.getItems()[1].getItems()[0].getItems()[0].setText(sValue)
                    oBox.getItems()[1].getItems()[0].getItems()[1].setText('억원')
                }

                // 규모와 건수 관련에 따른 데이터 분기
                let sPercentValue = oData[aTarget[i]]['rodr_' + oUiData.type + '_rate']
                let oRate = oBox.getItems()[1].getItems()[1].getItems()[1];

                // 카드의 전월대비 전주대비의 색과 텍스트 관련
                if (sPercentValue > 0) {
                    oRate.getItems()[0].setText("▲")
                    oRate.removeStyleClass('down')
                    oRate.addStyleClass('up')
                } else if (sPercentValue === 0) {
                    oRate.getItems()[0].setText("")
                    oRate.removeStyleClass('up')
                    oRate.removeStyleClass('down')
                } else if (sPercentValue < 0) {
                    oRate.getItems()[0].setText("▼")
                    oRate.removeStyleClass('up')
                    oRate.addStyleClass('down')
                }

                // 데이터 0일 경우와 아닐 경우의 포멧터
                if (oUiData.type === 'cnt') {
                    if (sPercentValue === 0) {
                    sPercentValue += '건'
                    } else {
                        sPercentValue = Module.valueFormat('건수', sPercentValue, null, "infoLabel").replaceAll("+","") + "건"
                    }
                }
                else {
                    if (sPercentValue === 0) {
                    sPercentValue += '억원'
                    } else {
                        sPercentValue = Module.valueFormat('billion', sPercentValue/100000000, null, "infoLabel") + "억원"
                    }
                }
                

                oRate.getItems()[1].setText(sPercentValue)
            }
        },

        _buttonBoxSetting: async function () {
            //버튼 모델
            this.getView().setModel(new JSONModel({ option: 'buttonBox' }), 'buttonBox')

            // 상단 카드에 click 이벤트 추가
            this._aButtonBox.forEach((sButtonId) => {
                let oVbox = this.byId(sButtonId)
                oVbox.addEventDelegate({
                    onAfterRendering: function () {
                        let oDomRef = oVbox.getDomRef()
                        if (oDomRef) {
                            oDomRef.addEventListener("click", this.onVBoxClick.bind(this, sButtonId))
                        }
                    }.bind(this)
                })
            })


        },

        // 박스 클릭시 이벤트
        onVBoxClick: async function (sId) {
            // 각 상자에서 선택상태의 class 제거
            this.byId("cardContent").setBusy(true)

            // 클릭 시 각 상자의 선택되어 있는 상태를 해제하는 초기화 코드
            this._aButtonBox.forEach(
                (sBoxId) => {
                    let oBox = this.byId(sBoxId)
                    if (oBox.hasStyleClass('select')) {
                        oBox.removeStyleClass('select');
                    }
                }
            )

            // 클릭한 버튼박스의 아이디 갖고와서 buttonBox에 반영함으로서, visible 관련 내용들 처리
            if (this.getView().getModel('buttonBox').getProperty('/option') === sId) { // 버튼 전체 해제 되었을 경우
                this.getView().getModel('buttonBox').setProperty('/option', 'buttonBox')
                await this._dataLoad()
                this._chart1Update();
            } else { // 버튼 단일 선택                
                this.getView().getModel('buttonBox').setProperty('/option', sId)

                // 카드 선택시 월별로 고정 코드
                // this.getView().getModel('uiModel').setProperty('/dateType', "monthly")                

                // 버튼에 class select  추가 하는 것으로 선택됨과 디자인 반영
                this.byId(sId).addStyleClass('select')

                // detail table sort 기본값
                let oUiModel = this.getView().getModel("uiModel")
                oUiModel.setProperty("/sortTarget", "prj_amt")
                oUiModel.setProperty("/sortType", "desc")
                oUiModel.setProperty("/sortIcon", "")

                // 차트 데이터 셋팅
                await this._viewDataSetting();



            }

            this.byId("cardContent").setBusy(false)
        },

        _viewDataSetting: async function () {
            // detail 관련 데이터 요청
            await this._dataSetting1();

            // 차트가 존재 할 경우 업데이트 없으면 신규 차트 
            if (!this._oMyChart[1]) {
                this._setChart2();
            } else {
                this._chart2Update();
            }

        },

        onUiChange: async function (oEvent) {
            // segmentButton 선택시의 key
            let sKey = oEvent.getSource().getSelectedKey()

            //주를 골랐을 경우 세부 사항 선택 해제 후 선택 전 페이지
            // if(sKey==='weekly'){
            //     // 각 상자에서 선택상태의 class 제거
            //     this._aButtonBox.forEach(
            //         (sBoxId) => {
            //             let oBox = this.byId(sBoxId)
            //             if(oBox.hasStyleClass('select')){
            //                 oBox.removeStyleClass('select');                        
            //             }                        
            //         }
            //     )
            //     this.getView().getModel('buttonBox').setProperty('/option', 'buttonBox')
            // }


            // 상단 카드와 메인의 차트용 데이터 요청
            await this._dataLoad();

            // 메인 차트 데이터 업데이트
            this._chart1Update();

            // 디테일 차트 데이터 업데이트

            if (this.getView().getModel("buttonBox").getProperty("/option") !== 'buttonBox') { this._viewDataSetting(); }

            if (this._oMyChart[1]) { this._chart2Update(); }

        },

        _chart2Update: async function () {
            // panel에 차트가 없을 경우 다시 불러오기
            if (!document.getElementById(this._aContainerId[1])) {
                const oCard = this.getOwnerComponent().oCard;

                // Card 높이를 컨테이너 높이와 동일하게 구성
                let sCardId = oCard.getId();
                let oParentElement = document.getElementById(sCardId).parentElement;
                let iBoxWidth = Math.floor(oParentElement.clientWidth / window.innerWidth * 95 * 0.5);
                let iBoxHeight = Math.floor(oParentElement.clientHeight / window.innerHeight * 40);

                // 다른 화면 갔다 올 겨웅 visible 처리 되어있었던 차트에 관련된 html 이 dom 상황에서 사라지는 경우 발생
                // view의 차트 위치를 찾아서 , html 더하고 원래 존재하던 chart와 html 연결하여 차트 재활성화코드
                let oPanel = this.byId("chartBox")
                let container = oPanel.getDomRef();

                container.innerHTML = `<div id='${this._aContainerId[1]}' style='width:100%; height:${iBoxHeight}vh; min-height:${this._iMinHeight}px'><canvas id='html1' /></div>`
                let innerContainer = document.getElementById(this._aContainerId[1])

                while (innerContainer.firstChild) {
                    innerContainer.removeChild(innerContainer.firstChild)
                }

                innerContainer.appendChild(this._oMyChart[1].canvas)

                setTimeout(() => {
                    this._oMyChart[1].resize();
                    this._oMyChart[1].update();
                }, 0)

            }

            // 전역변수에 저장되어있는 차트 데이터 가져오기
            let oData = this._aChartDataDetail

            // 차트에 사용할수 있는 데이터로 데이터 변환
            let oChartData = await this._chartSetting2(oData);

            // 빗금 canvas 생성용 코드
            let stripeColor = await this._createStripedPattern(this._oMyChart[1].ctx, oChartData.sColor3, 'transparent');

            // 차트 관련 세부 데이터 반영                                 
            this._oMyChart[1].data.labels = oChartData.label
            this._oMyChart[1].data.datasets[0].data = oChartData.aData
            this._oMyChart[1].data.datasets[0].backgroundColor = oChartData.sColor
            this._oMyChart[1].data.datasets[0].datalabels.color = oChartData.sColor
            this._oMyChart[1].data.datasets[1].data = oChartData.aData2
            this._oMyChart[1].data.datasets[1].backgroundColor = stripeColor
            this._oMyChart[1].data.datasets[1].borderColor = oChartData.sColor
            this._oMyChart[1].data.datasets[1].datalabels.color = oChartData.sColor
            this._oMyChart[1].options.plugins.datalabels.color = oChartData.sColor

            this._oMyChart[1].data.datasets[2].data = oChartData.aSum
            this._oMyChart[1].data.datasets[2].backgroundColor = oChartData.sColor2
            this._oMyChart[1].data.datasets[2].borderColor = oChartData.sColor2
            this._oMyChart[1].data.datasets[2].pointBackgroundColor = oChartData.sColor2
            this._oMyChart[1].data.datasets[3].data = oChartData.aSum_Forecast
            this._oMyChart[1].data.datasets[3].backgroundColor = oChartData.sColor2
            this._oMyChart[1].data.datasets[3].borderColor = oChartData.sColor2
            this._oMyChart[1].data.datasets[3].pointBackgroundColor = oChartData.sColor2


            let sType;
            if (oChartData.sUnit === '억원') {
                sType = '기타'
            } else {
                sType = '건수'
            }

                     

            
            // 타입에 따라 차트 안의 포맷터 변환
            this._oMyChart[1].options.plugins.datalabels.formatter = function (value) { return Module.valueFormat(sType, value) ? Module.valueFormat(sType, value) : null }
            this._oMyChart[1].options.scales.y.ticks.callback = function (value) { return oChartData.sUnit === '억원' ? Module.valueFormat(sType, value) : Module.valueFormat(sType, value) }

            // 차트 데이터 업데이트
            this._oMyChart[1].update()
        },

        _chart1Update: async function () {
            // 전역변수에 저장되어있는 차트 데이터 가져오기
            let oData = this._aChartData[0]

            // 차트에 사용할수 있게 데이터 변환
            let oChartData = await this._chartSetting1(oData);

            // 차트에 반영
            this._oMyChart[0].data.datasets[0].label = oChartData.dataLabel[0]
            this._oMyChart[0].data.datasets[0].data = oChartData.aLast
            this._oMyChart[0].data.datasets[1].label = oChartData.dataLabel[1]
            this._oMyChart[0].data.datasets[1].data = oChartData.aThis
            this._oMyChart[0].data.datasets[1].text = oChartData.aDifference


            let sType, sType2;
            if (oChartData.sUnit === '억원') {
                sType = '기타'
                sType2 = "억원"
            } else {
                sType = '건수'
                sType2 = "건"
            }

            let subLabels = this._makeSubLabels(sType, sType2);


            
            this._oMyChart[0].config._config.plugins[1] = subLabels

            // 타입에 따라 차트 안의 포맷터 변환
            this._oMyChart[0].options.plugins.datalabels.formatter = function (value) { return value === 0 ? 0 + oChartData.sUnit : Module.valueFormat(sType, value) + oChartData.sUnit }
            this._oMyChart[0].options.scales.y.ticks.callback = function (value) {
                let maxData;
                if (Math.max(...oChartData.aThis) < Math.max(...oChartData.aLast)) {
                    maxData = Math.max(...oChartData.aLast)
                } else {
                    maxData = Math.max(...oChartData.aThis)
                }

                if (value === maxData * 2) {
                    return '';
                } else {
                    if (sType === '기타') {
                        return Module.valueFormat('billion', value / 100000000) ? Module.valueFormat('billion', value / 100000000) + oChartData.sUnit : 0 + oChartData.sUnit;
                    } else {
                        return Module.valueFormat('건수', value) ? Module.valueFormat('건수', value) + "건" : "0건"
                    }
                }
            }

            this._oMyChart[0].options.scales.y.max =
                function () {
                    let maxData;
                    if (Math.max(...oChartData.aThis) < Math.max(...oChartData.aLast)) {
                        maxData = Math.max(...oChartData.aLast)
                    } else {
                        maxData = Math.max(...oChartData.aThis)
                    }
                    return maxData * 2
                }


            // 차트 업데이트
            this._oMyChart[0].update()
        },

        _makeSubLabels: function (sType, sType2){            
            let Blue = "#2d99ff"
            let orange = "#fa4646"

            // 차트 안에 원 및 점선 그리기
            let subLabels = {
                id: "subLabels",
                afterDatasetsDraw(chart, args) {
                    const ctx = chart.ctx;

                    // 데이터 없는 상황에서 출력 메시지
                    const { height, width } = chart.chartArea;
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

                    const meta = chart.getDatasetMeta(1);
                    const dataset = chart.data.datasets[1];

                    meta.data.forEach((bar, index) => {
                        const x = bar.x;
                        const y = bar.y;

                        let percent = dataset.text[index]
                        let color;
                        if (percent > 0) {
                            color = Blue
                        } else if (percent === 0) {
                            color = "#CCCCCC"
                        } else {
                            color = orange
                        }
                        const circleY = y - 83; // 막대보다 80px 위


                        //점선 그리기
                        ctx.save();
                        ctx.beginPath();
                        ctx.setLineDash([4, 4]);
                        ctx.moveTo(x, y - 23);
                        ctx.lineTo(x, circleY);
                        ctx.lineWidth = 2
                        ctx.strokeStyle = color;
                        ctx.stroke();
                        ctx.setLineDash([]);

                        //원 그리기
                        ctx.beginPath();
                        ctx.arc(x, circleY, 40, 0, 2 * Math.PI)
                        ctx.fillStyle = color;
                        ctx.strokeStyle = color;
                        ctx.lineWidth = 2;
                        ctx.fill();
                        ctx.stroke();

                        //텍스트
                        ctx.fillStyle = 'white';
                        ctx.font = 'bold 16px Montserrat';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        let sValue = percent === 0 ? '0' : Module.valueFormat(sType, percent) + sType2;
                        let sText = '';
                        if (percent > 0) {
                            sText = '+';
                        }
                        //  else if (percent < 0) { sText = '-' };
                        let text = sText + sValue
                        ctx.fillText(text, x, circleY);

                        ctx.restore();
                    })


                }
            }
            return subLabels;
        },

        /**
         * Component별 유일한 ID 생성
         */
        _createId: function () {
            this._aCanvasId = [];
            this._aContainerId = [];
            for (let i = 0; i < 2; i++) {
                this._aCanvasId.push(this.createId("canvas" + i))
                this._aContainerId.push(this.createId("container" + i))
            }
            this._iMinHeight = 365;
        },

        //선택할 때의 기본 차트 
        _setChart2: async function () {
            this.byId("cardContent").setBusy(true)

            // 카드
            const oCard = this.getOwnerComponent().oCard;

            // Card 높이를 컨테이너 높이와 동일하게 구성
            let sCardId = oCard.getId();
            let oParentElement = document.getElementById(sCardId).parentElement;
            let iBoxWidth = Math.floor(oParentElement.clientWidth / window.innerWidth * 95 * 0.48);
            let iBoxHeight = Math.floor(oParentElement.clientHeight / window.innerHeight * 40);

            let noData = {
                id: "noData",
                afterDatasetsDraw(chart, args, pluginOptions) {
                    // 데이터 없는 상황에서 출력 메시지
                    const ctx = chart.ctx;
                    const { height, width, bottom, top } = chart.chartArea;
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
                    
                }
            }

            // 데이터 요청 및 가공
            let oData = this._aChartDataDetail
            let oChartData = await this._chartSetting2(oData);


            let oPanel = this.byId("chartBox")
            let oHTML = new sap.ui.core.HTML
            oPanel.addContent(oHTML)
            oHTML.setContent(`<div id='${this._aContainerId[1]}' style='width:100%; height:100%; min-height:${this._iMinHeight}px'><canvas id='html1' /></div>`);
            oHTML.attachEventOnce("afterRendering", async function () {
                // 차트 구성
                const ctx = /** @type {HTMLCanvasElement} */ (document.getElementById('html1')).getContext("2d");

                //stripe
                let stripeColor = this._createStripedPattern(ctx, oChartData.sColor3, 'transparent');

                this._oMyChart[1] = new Chart(ctx, {
                    type: "bar",
                    data: {
                        labels: oChartData.label,
                        datasets: [

                            {
                                data: oChartData.aData,
                                borderRadius: 5,
                                backgroundColor: oChartData.sColor,
                                yAxisID: "y",
                                datalabels: {
                                    color: oChartData.sColor
                                },
                                stack: 'stack1',
                                order: 1


                            },
                            {
                                data: oChartData.aData2,
                                borderRadius: 5,
                                backgroundColor: stripeColor,
                                borderColor: oChartData.sColor,
                                borderWidth: 2,
                                yAxisID: "y",
                                datalabels: {
                                    color: oChartData.sColor
                                },
                                stack: 'stack1',
                                order: 1
                            },
                            {
                                data: oChartData.aSum,
                                backgroundColor: oChartData.sColor2,
                                borderColor: oChartData.sColor2,
                                pointBackgroundColor: oChartData.sColor2,
                                pointBorderColor: "White",
                                pointBorderWidth: 3,
                                pointRadius: 6,
                                type: "line",
                                yAxisID: 'y',
                                datalabels: {
                                    display: false
                                },
                                order: 0

                            },
                            {
                                data: oChartData.aSum_Forecast,
                                backgroundColor: oChartData.sColor2,
                                borderColor: oChartData.sColor2,
                                pointBackgroundColor: oChartData.sColor2,
                                pointBorderColor: "White",
                                pointBorderWidth: 3,
                                pointRadius: 6,
                                type: "line",
                                yAxisID: 'y',
                                borderWidth: 2,
                                borderDash: [5, 5],
                                datalabels: {
                                    display: false
                                },
                                order: 0

                            },

                        ]
                    },

                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        layout: {
                            padding: {
                                top: 20,
                                bottom: 0,
                                left: 0,
                                right: 0,
                            }
                        },
                        plugins: {
                            legend: {
                                display: false,
                                position: 'bottom',
                                labels: {
                                    padding: 40,
                                    usePointStyle: true,
                                    pointStyle: "circle",
                                },
                            },
                            tooltip: {

                            },
                            title: {
                                display: false,
                                font: {
                                    size: 25,
                                    weight: 'bold'

                                },
                                position: "top"
                            },
                            datalabels: {
                                clip: false,
                                color: oChartData.sColor,
                                anchor: 'end',
                                align: 'top',

                                font: {
                                    weight: 'bold',
                                    size: 12
                                },
                                offset: 3.4,
                                formatter: function (value) {
                                    let sType
                                    if (oChartData.sUnit === '억원') {
                                        sType = '기타'
                                    } else {
                                        sType = '건수'
                                    }
                                    return Module.valueFormat(sType, value) ? Module.valueFormat(sType, value) : null
                                }
                            }
                        },
                        scales: {
                            x: {
                                barPercentage: 1, // 바의 두께
                                categoryPercentage: 1, // 카테고리 내 바의 두께 
                                border: {
                                },
                                grid: {
                                    display: false
                                },
                                ticks: {
                                    font: {
                                        size: 13,
                                        weight: 500
                                    },

                                }
                            },
                            y: {
                                display: true,
                                position: 'left',
                                title: {
                                    display: true,
                                },
                                grid: {
                                    display: false
                                },
                                stacked: false,
                                ticks: {
                                    callback: function (value) {
                                        if (oChartData.sUnit === '억원') {
                                            return Module.valueFormat("기타", value)
                                        } else {
                                            return Module.valueFormat("건수", value)
                                        }
                                    }
                                }

                            }
                        }
                    },
                    plugins: [ChartDataLabels, noData],
                })

                this.dataLoad();
                this.byId("cardContent").setBusy(false)
            }.bind(this));

        },

        // 차트 안에서 stripe 패턴 만들기 코드 
        _createStripedPattern: function (ctx, stripeColor, bgColor) {
            let patternCanvas = document.createElement('canvas');
            patternCanvas.width = 10;
            patternCanvas.height = 10;
            let pctx = patternCanvas.getContext("2d")

            //배격생 채우기
            pctx.fillStyle = bgColor;
            pctx.fillRect(0, 0, patternCanvas.width, patternCanvas.height)

            // 빗금 그리기
            pctx.strokeStyle = stripeColor[0];
            pctx.lineWidth = 0.5;
            pctx.beginPath();
            pctx.moveTo(0, 0);
            pctx.lineTo(10, 10);
            pctx.stroke();

            return ctx.createPattern(patternCanvas, 'repeat')
        },

        _chartSetting2: function (oData) {
            let sType = this.getView().getModel("buttonBox").getProperty("/option");
            let aLabelsName = [];
            let aData = [];
            let aData2 = [];
            let aSum = [];
            let aSum_Forecast = [];
            // barColor
            let sColor = [];
            // lineColor
            let sColor2 = [];
            // stripeColor
            let sColor3 = [];
            let sUnit;
            let oUiData = this.getView().getModel("uiModel").getData()
            let oDateData = JSON.parse(sessionStorage.getItem("initSearchModel"));
            let dYearMonth = new Date();
            let sThisMonth = Number(dYearMonth.getMonth() - 1)

            if (sType === 'buttonBox-Lead') {
                for (let i = 0; i < 12; i++) {
                    aLabelsName.push(oData[i].month + '월')

                    if (oUiData.type === 'cnt') {
                        if (i <= sThisMonth) {
                            aData.push(oData[i].count)
                            aData2.push(null)
                            aSum.push(null)
                            aSum_Forecast.push(null)
                        } else {
                            aData2.push(oData[i].count)
                            aData.push(null)
                            aSum.push(null)
                            aSum_Forecast.push(null)
                        }

                        if (oData[i].count >= 0) {
                            sColor.push('#2d99ff');
                            sColor3.push('#2e65a0ff')
                        } else {
                            sColor.push('#fa4646');
                            sColor3.push('#ffa9a9');
                        }

                    } else {
                        if (i <= sThisMonth) {
                            aData.push(oData[i].rodr)
                            aData2.push(null)
                            aSum.push(null)
                            aSum_Forecast.push(null)
                        } else {
                            aData2.push(oData[i].rodr)
                            aData.push(null)
                            aSum.push(null)
                            aSum_Forecast.push(null)
                        }


                        if (oData[i].rodr >= 0) {
                            sColor.push('#2d99ff');
                            sColor3.push('#8ac3ff')
                        } else {
                            sColor.push('#fa4646');
                            sColor3.push('#ffa9a9');
                        }
                    }
                }

            } else if (sType === 'buttonBox-DealLost' || sType === 'buttonBox-Deselected') {
                for (let i = 0; i < 12; i++) {
                    aLabelsName.push(oData[i].month + '월')
                    if (i < sThisMonth) {
                        if (oUiData.type === 'cnt') {
                            aData.push(oData[i].count)
                            aData2.push(null)
                            aSum.push(oData[i].cnt_sum)
                            aSum_Forecast.push(null)
                        } else {
                            aData.push(oData[i].rodr)
                            aData2.push(null)
                            aSum.push(oData[i].rodr_sum)
                            aSum_Forecast.push(null)
                        }
                    } else if (i === sThisMonth) {
                        if (oUiData.type === 'cnt') {
                            aData.push(oData[i].count)
                            aData2.push(null)
                            aSum.push(oData[i].cnt_sum)
                            aSum_Forecast.push(oData[i].cnt_sum)
                        } else {
                            aData.push(oData[i].rodr)
                            aData2.push(null)
                            aSum.push(oData[i].rodr_sum)
                            aSum_Forecast.push(oData[i].rodr_sum)
                        }
                    } else {
                        if (oUiData.type === 'cnt') {
                            aData2.push(oData[i].count)
                            aData.push(null)
                            aSum_Forecast.push(oData[i].cnt_sum)
                            aSum.push(null)
                        } else {
                            aData2.push(oData[i].rodr)
                            aData.push(null)
                            aSum_Forecast.push(oData[i].rodr_sum)
                            aSum.push(null)
                        }

                    }

                    if (sType === 'buttonBox-DealLost') {
                        sColor.push('#ff5656')
                        sColor2.push('#fd8e50')
                        sColor3.push('#ffa9a9')
                    } else {
                        sColor.push('#ff7e56')
                        sColor2.push('#ffae3c')
                        sColor3.push('#ffb8a2')
                    }
                }
            } else {
                for (let i = 0; i < 12; i++) {
                    aLabelsName.push(oData[i].month + '월')
                    if (i < sThisMonth) {
                        if (oUiData.type === 'cnt') {
                            aData.push(oData[i].count)
                            aData2.push(null)
                            aSum.push(oData[i].cnt_sum)
                            aSum_Forecast.push(null)
                        } else {
                            aData.push(oData[i].rodr)
                            aData2.push(null)
                            aSum.push(oData[i].rodr_sum)
                            aSum_Forecast.push(null)
                        }
                    } else if (i === sThisMonth) {
                        if (oUiData.type === 'cnt') {
                            aData.push(oData[i].count)
                            aData2.push(null)
                            aSum.push(oData[i].cnt_sum)
                            aSum_Forecast.push(oData[i].cnt_sum)
                        } else {
                            aData.push(oData[i].rodr)
                            aData2.push(null)
                            aSum.push(oData[i].rodr_sum)
                            aSum_Forecast.push(oData[i].rodr_sum)
                        }
                    } else {
                        if (oUiData.type === 'cnt') {
                            aData2.push(oData[i].count)
                            aData.push(null)
                            aSum_Forecast.push(oData[i].cnt_sum)
                            aSum.push(null)
                        } else {
                            aData2.push(oData[i].rodr)
                            aData.push(null)
                            aSum_Forecast.push(oData[i].rodr_sum)
                            aSum.push(null)
                        }
                    }

                    sColor.push('#12B532')
                    sColor2.push('#89d831')
                    sColor3.push('#9af0a6')
                }

            }



            if (oUiData.type === 'cnt') {
                sUnit = '건'
            } else {
                sUnit = '억원'
            }

            return {
                label: aLabelsName,
                aData: aData,
                aData2: aData2,
                aSum: aSum,
                aSum_Forecast: aSum_Forecast,
                sUnit: sUnit,
                sColor: sColor,
                sColor2: sColor2,
                sColor3: sColor3
            }
        },

        //선택 없을때의 기본 차트 
        _setChart1: async function () {
            this.byId("cardContent").setBusy(true)

            // 카드
            const oCard = this.getOwnerComponent().oCard;

            // Card 높이를 컨테이너 높이와 동일하게 구성
            let sCardId = oCard.getId();
            let oParentElement = document.getElementById(sCardId).parentElement;
            let iBoxWidth = Math.floor(oParentElement.clientWidth / window.innerWidth * 95);
            let iBoxHeight = Math.floor(oParentElement.clientHeight / window.innerHeight * 48);

            let Blue = "#2d99ff"
            let skyBlue = "#83cfff"
            let orange = "#fa4646"

            let oData = this._aChartData[0]
            let oChartData = await this._chartSetting1(oData);

            let sType, sType2;
            if (oChartData.sUnit === '억원') {
                sType = '기타'
                sType2 = "억원"
            } else {
                sType = '건수'
                sType2 = "건"
            }

            // 차트 안에 원 및 점선 그리기
            let subLabels = this._makeSubLabels(sType, sType2);

            let oHTML = this.byId("html0");

            oHTML.setContent(`<div id='${this._aContainerId[0]}' style='width:${iBoxWidth}vw; height:${iBoxHeight}vh; min-height:0px'><canvas id='html0' /></div>`);

            oHTML.attachEventOnce("afterRendering", async function () {
                // 차트 구성
                const ctx = /** @type {HTMLCanvasElement} */ (document.getElementById('html0')).getContext("2d");
                //데이터 요청                


                this._oMyChart[0] = new Chart(ctx, {
                    type: "bar",
                    data: {
                        labels: oChartData.label,
                        datasets: [

                            {
                                label: oChartData.dataLabel[0],
                                data: oChartData.aLast,
                                borderRadius: 3,
                                backgroundColor: skyBlue,
                                yAxisID: "y",
                                datalabels: {
                                    color: skyBlue
                                },
                                barPercentage: 0.7,
                                categoryPercentage: 0.55


                            },
                            {
                                label: oChartData.dataLabel[1],
                                data: oChartData.aThis,
                                borderRadius: 3,
                                backgroundColor: Blue,
                                text: oChartData.aDifference,
                                yAxisID: "y",
                                datalabels: {
                                    color: Blue
                                },
                                barPercentage: 0.7,
                                categoryPercentage: 0.55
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
                                display: true,
                                position: 'bottom',
                                labels: {
                                    padding: 40,
                                    usePointStyle: true,
                                    pointStyle: "circle",
                                },
                            },
                            tooltip: {

                            },
                            title: {
                                display: false,
                                text: "단계별 현황 비교",
                                font: {
                                    size: 20,
                                    weight: 'bold'

                                },
                                position: "top",
                                align: "start",
                                padding: {
                                    left: 5,
                                    bottom: 20
                                }

                            },
                            datalabels: {
                                clip: false,
                                color: '#333333',
                                anchor: 'end',
                                align: 'top',

                                font: {
                                    weight: 'bold',
                                    size: 12
                                },
                                offset: 3.4,
                                formatter: function (value) {
                                    if (value !== 0) { return Module.valueFormat('billion', value / 100000000) + oChartData.sUnit }
                                    else { return value + oChartData.sUnit }

                                }
                            }
                        },
                        scales: {
                            x: {
                                border: {
                                },
                                grid: {
                                    display: false
                                },
                                ticks: {
                                    font: {
                                        size: 13,
                                        weight: 500
                                    },

                                }
                            },
                            y: {
                                display: true,
                                position: 'left',
                                max: function () {
                                    let maxData;
                                    if (Math.max(...oChartData.aThis) < Math.max(...oChartData.aLast)) {
                                        maxData = Math.max(...oChartData.aLast)
                                    } else {
                                        maxData = Math.max(...oChartData.aThis)
                                    }
                                    return maxData * 2
                                },
                                title: {
                                    display: true,
                                },
                                grid: {
                                    display: false
                                },
                                ticks: {
                                    callback: function (value) {
                                        let maxData;
                                        if (Math.max(...oChartData.aThis) < Math.max(...oChartData.aLast)) {
                                            maxData = Math.max(...oChartData.aLast)
                                        } else {
                                            maxData = Math.max(...oChartData.aThis)
                                        }

                                        if (value === maxData * 2) {
                                            return '';
                                        } else {
                                            return Module.valueFormat('billion', value / 100000000) ? Module.valueFormat('billion', value / 100000000) + oChartData.sUnit : 0 + oChartData.sUnit;
                                        }

                                    }
                                },



                            }
                        }
                    },
                    plugins: [ChartDataLabels, subLabels],
                })

                this.dataLoad();
                this.byId("cardContent").setBusy(false)
            }.bind(this));

        },

        // 차트용 데이터 변환
        _chartSetting1: function (oData) {
            let aLabels = ['Lead', 'Contracted', 'Deal Lost', 'Deselected']
            let aLabelsName = ['신규', '확보', '실주', '포기']
            let aThis = [];
            let aLast = [];
            let aDifference = [];
            let sUnit;
            let dYearMonth = new Date();


            let dataLabel = [];
            let oUiData = this.getView().getModel("uiModel").getData()

            if (oUiData.dateType === 'monthly') {
                let sThisMonth = String(dYearMonth.getMonth() + 1)
                let sLastMonth = String(dYearMonth.getMonth())
                dataLabel = [sLastMonth + "월", sThisMonth + "월"]
            } else {
                // 주 토요일 금요일 기준으로 
                let mondayDifference = 6 - dYearMonth.getDay()
                let dLastStart_date = new Date(dYearMonth.getFullYear(), dYearMonth.getMonth(), dYearMonth.getDate() + mondayDifference - 14)
                let dLastEnd_date = new Date(dYearMonth.getFullYear(), dYearMonth.getMonth(), dYearMonth.getDate() + mondayDifference - 8)
                let dDLastStart_date = new Date(dYearMonth.getFullYear(), dYearMonth.getMonth(), dYearMonth.getDate() + mondayDifference - 21)
                let dDlastEnd_date = new Date(dYearMonth.getFullYear(), dYearMonth.getMonth(), dYearMonth.getDate() + mondayDifference - 15)

                if(dDLastStart_date.getMonth() !== dDlastEnd_date.getMonth()){
                    dataLabel.push(`${dDlastEnd_date.getMonth() + 1}월 1주차`)
                } else {
                    if(new Date(dDLastStart_date.getFullYear(), dDLastStart_date.getMonth(), 1).getDay() === 6)
                    {
                       dataLabel.push(`${dDLastStart_date.getMonth() + 1}월 ${Math.floor(dDLastStart_date.getDate() / 7 + 1)}주차`)
                    } else {
                        dataLabel.push(`${dDLastStart_date.getMonth() + 1}월 ${Math.floor(dDLastStart_date.getDate() / 7 + 2)}주차`)
                    }
                }

                if(dLastStart_date.getMonth() !== dLastEnd_date.getMonth()){
                    dataLabel.push(`${dLastEnd_date.getMonth() + 1}월 1주차`)
                } else {
                    if(new Date(dLastStart_date.getFullYear(), dLastStart_date.getMonth(), 1).getDay() === 6)
                    {
                       dataLabel.push(`${dLastStart_date.getMonth() + 1}월 ${Math.floor(dLastStart_date.getDate() / 7 + 1)}주차`)
                    } else {
                        dataLabel.push(`${dLastStart_date.getMonth() + 1}월 ${Math.floor(dLastStart_date.getDate() / 7 + 2)}주차`)
                    }
                }



                
            }

            if (oUiData.type === 'cnt') {
                sUnit = '건'
            } else {
                sUnit = '억원'
            }

            aLabels.forEach((sLabels) => {
                aThis.push(oData[sLabels]['curr_rodr_' + oUiData.type])
                aLast.push(oData[sLabels]['last_rodr_' + oUiData.type])
                aDifference.push(oData[sLabels]['rodr_' + oUiData.type + '_rate'])
            })

            return {
                dataLabel: dataLabel,
                label: aLabelsName,
                aThis: aThis,
                aLast: aLast,
                aDifference: aDifference,
                sUnit: sUnit
            }
        },

        dataLoad: function () {
            const oEventBus = sap.ui.getCore().getEventBus();
            oEventBus.publish("CardChannel", "CardFullLoad", {
                cardId: this.getView().getId()
            })
        },

        // 데이터 요청 
        _dataSetting1: async function () {
            let oData2 = JSON.parse(sessionStorage.getItem("initSearchModel"));
            let uiData = this.getView().getModel("uiModel").getData();
            let sType = this.getView().getModel("buttonBox").getProperty("/option");
            sType = sType.replace("buttonBox-", "");
            let sOrgId = oData2.orgId;

            // 파라미터
            let dYearMonth;


            //월/주 파라미터 
            let dStart_date, dEnd_date, sStart_date, sEnd_date;
            // 월 첫일 마지막일
            let oDateModel = this.getView().getModel("cm");
            // let aData = await oDateModel.bindContext('/Version').requestObject();
            // let oData = aData.value.find((data) => data.tag === 'C')
            // dYearMonth = new Date(oData.year, oData.month)
            dYearMonth = new Date()
            dStart_date = new Date(dYearMonth.getFullYear(), dYearMonth.getMonth() , 1)
            dEnd_date = new Date(dYearMonth.getFullYear(), dYearMonth.getMonth() + 1, 0)

            // 주 토요일 금요일 기준으로 
            let dYearMonth2 = new Date();
            let mondayDifference = 6 - dYearMonth2.getDay()
            let dStart_date2 = new Date(dYearMonth2.getFullYear(), dYearMonth2.getMonth(), dYearMonth2.getDate() + mondayDifference - 14)
            let dEnd_date2 = new Date(dYearMonth2.getFullYear(), dYearMonth2.getMonth(), dYearMonth2.getDate() + mondayDifference - 8)


            //string 가공
            sStart_date = `${dStart_date.getFullYear()}-${String(dStart_date.getMonth() + 1).padStart(2, '0')}-${String(dStart_date.getDate()).padStart(2, '0')}`
            sEnd_date = `${dEnd_date.getFullYear()}-${String(dEnd_date.getMonth() + 1).padStart(2, '0')}-${String(dEnd_date.getDate()).padStart(2, '0')}`

            //week용 string 가공
            let sStart_date2 = `${dStart_date2.getFullYear()}-${String(dStart_date2.getMonth() + 1).padStart(2, '0')}-${String(dStart_date2.getDate()).padStart(2, '0')}`
            let sEnd_date2 = `${dEnd_date2.getFullYear()}-${String(dEnd_date2.getMonth() + 1).padStart(2, '0')}-${String(dEnd_date2.getDate()).padStart(2, '0')}`

            // table color 설정
            await this._tableSetting(sType, dYearMonth);

            // title 셋팅
            await this._titleSetting(sType, dYearMonth);

            const oModel = this.getOwnerComponent().getModel("pl")
            // let sPath = `/get_chart_detail(start_date='${sStart_date}',end_date='${sEnd_date}',org_id='${sOrgId}',deal_stage_cd='${sType}',date_type='monthly')`
            let sPath2;
            if (uiData.dateType === "monthly") {
                sPath2 = `/get_chart_detail(start_date='${sStart_date}',end_date='${sEnd_date}',org_id='${sOrgId}',deal_stage_cd='${sType}',date_type='monthly'`
                if (uiData.sortTarget) sPath2 += `,order_target='${uiData.sortTarget}',order_type='${uiData.sortType}'`
                sPath2 += `)`
            } else {
                sPath2 = `/get_chart_detail(start_date='${sStart_date2}',end_date='${sEnd_date2}',org_id='${sOrgId}',deal_stage_cd='${sType}',date_type='${uiData.dateType}'`
                if (uiData.sortTarget) sPath2 += `,order_target='${uiData.sortTarget}',order_type='${uiData.sortType}'`
                sPath2 += `)`
            }



            await Promise.all([
                // oModel.bindContext(sPath).requestObject(),
                oModel.bindContext(sPath2).requestObject()
            ]).then(function (aResults) {
                let sFlag = this.getView().getModel("buttonBox").getProperty("/option").replace('buttonBox-', "")
                if (sFlag !== 'Contracted') {
                    // let oData = aResults[2].value.find((data) => data.tag === 'C')
                    let oData = new Date().getMonth()
                    let iMonth = Number(oData) + 1
                    if (aResults[0].value[0].chart.length >= iMonth) {
                        aResults[0].value[0].chart[iMonth].rodr_rate = 0
                        aResults[0].value[0].chart[iMonth].count_rate = 0
                    }
                }

                this.getView().setModel(new JSONModel(aResults[0].value[0].chart), "monthDetailModel");

                // let sDateType = this.getView().getModel("uiModel").getProperty("/dateType")
                // 하단 detailTable 보여주는 행 갯수 고정용(10개)
                // if(targetArray.length < 10){
                //     for(targetArray.length; targetArray.length < 10;){
                //         targetArray.push({biz_opp_nm:"", org:"", cstco_nm:"", prj_amt:"", rodr_org_name:"", sale_org_name:"", expected_contract_date:""})
                //     }                    
                // }

                let targetArray;
                if (aResults[0].value[0].table[0] !== undefined) {
                    targetArray = aResults[0].value[0].table[0]
                } else {
                    targetArray = []
                }

                // ui test 용 모델
                // targetArray[0].org = [{
                //     sale_org_name : "test",
                //     sales_ratio : 0,
                //     prj_amt : 1000000000000
                // },{
                //     sale_org_name : "test",
                //     sales_ratio : 0,
                //     prj_amt : 1000000000000
                // }]

                
                this.getView().setModel(new JSONModel(targetArray), "projectDetailModel")
                this._aDetailTableData = aResults[0].value[0].table;
                this._aChartDataDetail = aResults[0].value[0].chart;

                // if(!targetArray){
                //     return;
                // }




                // 하단 detailTable 보여주는 행 갯수 고정용(데이터 갯수에 맞춰서)
                if (this.getView().getModel("buttonBox").getProperty("/option") !== 'buttonBox-Contracted') {
                    this.byId("projectTable").setVisibleRowCount(targetArray.length ? targetArray.length : 0);
                }

                if (targetArray.length > 0) {
                    this._pagingButtonSetting(1);
                } else {
                    this._pagingButtonSettingEmpty();
                }

            }.bind(this))
                .catch((oErr) => {
                    Module.displayStatusForError(this.getOwnerComponent().oCard, oErr, this.byId("cardContent"));
                })
        },

        _filterArray(targetArray) {
            let sampleData = [];
            targetArray.forEach((aTarget) => { sampleData = sampleData.concat(aTarget) })

            let oData = JSON.parse(sessionStorage.getItem("initSearchModel"));

            // 파라미터
            let dYearMonth = new Date(oData.yearMonth);

            //월/주 파라미터 
            let dStart_date, dEnd_date, sStart_date, sEnd_date;

            let mondayDifference = 1 - dYearMonth.getDay()
            let sundayDifference = 7 - dYearMonth.getDay()
            dStart_date = new Date(dYearMonth.getFullYear(), dYearMonth.getMonth(), dYearMonth.getDate() + mondayDifference)
            dEnd_date = new Date(dYearMonth.getFullYear(), dYearMonth.getMonth(), dYearMonth.getDate() + sundayDifference)


            //string 가공
            sStart_date = `${dStart_date.getFullYear()}-${String(dStart_date.getMonth() + 1).padStart(2, '0')}-${String(dStart_date.getDate()).padStart(2, '0')}`
            sEnd_date = `${dEnd_date.getFullYear()}-${String(dEnd_date.getMonth() + 1).padStart(2, '0')}-${String(dEnd_date.getDate()).padStart(2, '0')}`

            let filterData = sampleData.filter((data) => { new Date(sStart_date) <= new Date(data.expected_contract_date) && new Date(data.expected_contract_date) <= new Date(sEnd_date) })

            let returnArray = [];
            let p = 0;

            for (let i = 0; i < filterData.length; i++) {
                returnArray[p].push(filterData[i])

            }

        },

        _tableSetting(sType, dYearMonth) {
            // table용 셋팅 (예상)관련 visible처리용
            this.getView().getModel("uiModel").setProperty("/thisMonth", dYearMonth.getMonth()+1);

            // 카드에 따라 table color
            let sColor
            switch (sType) {
                case 'Lead':
                    sColor = 'blue';
                    break;
                case 'Contracted':
                    sColor = 'green';
                    break;
                case 'DealLost':
                    sColor = 'red';
                    break;
                case 'Deselected':
                    sColor = 'orange';
                    break;
            }


            let oTable = this.byId("monthlyTable")
            oTable.attachEventOnce("rowsUpdated", function () {
                let rows = oTable.getRows();
                rows.forEach(function (row, index) {
                    let context = row.getBindingContext("monthDetailModel")
                    let aColor = ['blue', 'green', 'red', 'orange'];
                    aColor.forEach((sColor) => row.$().removeClass(sColor))
                    row.$().removeClass("DetailChart-rowColor")
                    if (context.getObject().month > (dYearMonth.getMonth()+1)) {
                        row.$().addClass("DetailChart-rowColor " + sColor)
                    }

                })
            })

            //table용 상태 셋팅 형광 라인용 색
            let oTable2 = this.byId("chartTable")
            oTable2.attachEvent("updateFinished", function () {
                let rows = oTable2.getItems();
                rows.forEach(function (row, index) {
                    // let sText = row.getCells()[4].getText()
                    let sText = row.getCells()[4].getItems()[1].getText()
                    let aColor = ["yellow", "green", "red", "blue", "purple", "pink", "darkBlue", "darkYellow", "lightGreen"]
                    aColor.forEach((sColor) => row.getCells()[4].getItems()[1].removeStyleClass(sColor))
                    let sColor
                    switch (sText) {
                        case "고객 사업 취소":
                            sColor = "green"
                            break;
                        case "계약 포기":
                            sColor = "yellow"
                            break;
                        case "기타":
                            sColor = "red"
                            break;
                        case "단순오류":
                            sColor = "blue"
                            break;
                        case "실주":
                            sColor = "purple"
                            break;
                        case "영업 포기":
                            sColor = "darkBlue"
                            break;
                        case "입찰 포기":
                            sColor = "darkYellow"
                            break;
                        case "고객 사업 취소":
                            sColor = "lightGreen"
                            break;
                        default:
                            break;
                    }
                    row.getCells()[4].getItems()[1].addStyleClass("text-background-color " + sColor)

                })
            })
        },

        onTableSort: async function (oEvent) {
            // 해당하는 열의 item Path 추출
            let iIndex = oEvent.getSource().getParent().getParent().getIndex() - 1
            let oItems = this.byId("chartTable").getItems()[0]?.getCells().filter(oItem => oItem.getVisible() === true)[iIndex].getItems()
            let oItem = oItems.find(oItem => oItem.getVisible() === true)
            let sPath;
            if (oItem) {
                sPath = oItem.getBindingInfo("text").parts[0].path
            } else {
                sPath = oItems[0].getBindingInfo("text").parts[0].path
            }

            // asc desc 판별
            // sPath가 변경되었을 경우 sortType 초기화
            let oUiModel = this.getView().getModel("uiModel")
            let sLastPath = oUiModel.getProperty("/sortTarget")
            if (sLastPath !== sPath) {
                oUiModel.setProperty("/sortTarget", sPath)
                oUiModel.setProperty("/sortType", "")
                oUiModel.setProperty("/sortIcon", "")
            }

            // 시작은 asc asc일 경우에는 desc로 desc 다음은 asc
            let sSortType = oUiModel.getProperty("/sortType")
            if (sSortType === "") {
                oUiModel.setProperty("/sortType", "asc")
                oUiModel.setProperty("/sortIcon", 'sap-icon://sort-ascending')
            } else if (sSortType === "asc") {
                oUiModel.setProperty("/sortType", "desc")
                oUiModel.setProperty("/sortIcon", 'sap-icon://sort-descending')
            } else {
                oUiModel.setProperty("/sortType", "asc")
                oUiModel.setProperty("/sortIcon", 'sap-icon://sort-ascending')
            }

            await this._dataSetting1();

        },

        _titleSetting: function (sType, dYearMonth) {
            //제목 데이터 바인딩
            let title1, subtitle1, title2, subtitle2, title3, subtitle3;

            let subText;
            if (dYearMonth.getMonth() === 1) {
                subText = "1월:실제, 2~12월:예상"
            } else if (dYearMonth.getMonth() === 12) {
                subText = "1~12월:실제"
            } else {
                subText = `1~${dYearMonth.getMonth()+1}월:실제, ${dYearMonth.getMonth() + 2}~12월:예상`
            }

            switch (sType) {
                case "Lead":
                    title1 = "신규 단계 월별 추이"
                    subtitle1 = `규모 변화 추이 (${subText})`
                    title2 = "신규 단계 월별 상세 데이터"
                    subtitle2 = `월별 규모와 건수 현황 (${subText})`
                    title3 = "신규 단계 프로젝트 상세"
                    subtitle3 = "진행 중인 모든 신규 단계 프로젝트 현황"
                    break;
                case "Contracted":
                    title1 = "확보 월별 추이"
                    subtitle1 = `확보 규모 변화 추이 (${subText})`
                    title2 = "확보 월별 상세 데이터"
                    subtitle2 = `월별 확보 규모와 건수 현황 (${subText})`
                    title3 = "확보 프로젝트 상세"
                    subtitle3 = "확보 완료된 모든 프로젝트 현황"
                    break;
                case "DealLost":
                    title1 = "실주 월별 추이"
                    subtitle1 = `실주 규모 변화 추이 (${subText})`
                    title2 = "실주 월별 상세 데이터"
                    subtitle2 = `월별 실주 규모와 건수 현황 (${subText})`
                    title3 = "실주 프로젝트 상세"
                    subtitle3 = "실주한 모든 프로젝트 현황 및 실주 사유"
                    break;
                case "Deselected":
                    title1 = "포기 월별 추이"
                    subtitle1 = `포기 규모 변화 추이 (${subText})`
                    title2 = "포기 월별 상세 데이터"
                    subtitle2 = `월별 포기 규모와 건수 현황 (${subText})`
                    title3 = "포기 프로젝트 상세"
                    subtitle3 = "포기한 모든 프로젝트 현황 및 포기 사유"
                    break;
            }

            let aDataList = { "title1": title1, "subtitle1": subtitle1, "title2": title2, "subtitle2": subtitle2, "title3": title3, "subtitle3": subtitle3 }
            let aKeys = Object.keys(aDataList)
            aKeys.forEach((sKey) => { this.getView().getModel("uiModel").setProperty(`/${sKey}`, aDataList[sKey]) })


        },



        _dataSetting2: async function () {
            let oData = JSON.parse(sessionStorage.getItem("initSearchModel"));

            let uiData = this.getView().getModel("uiModel").getData();
            let sDateTypeString;

            // 파라미터
            let dYearMonth;
            let sOrgId = oData.orgId;
            //월/주 파라미터 
            let dStart_date, dEnd_date, sStart_date, sEnd_date;
            if (uiData.dateType === 'monthly') {
                // 월 첫일 마지막일
                let oDateModel = this.getView().getModel("cm");
                // let aData = await oDateModel.bindContext('/Version').requestObject();
                // let oData = aData.value.find((data) => data.tag === 'C')
                // dYearMonth = new Date(oData.year, oData.month)
                dYearMonth = new Date()

                dStart_date = new Date(dYearMonth.getFullYear(), dYearMonth.getMonth(), 1)
                dEnd_date = new Date(dYearMonth.getFullYear(), dYearMonth.getMonth() + 1, 0)
                sDateTypeString = dYearMonth.getMonth()+1 + "월"
            } else {
                // 주 토요일 금요일 기준으로 
                dYearMonth = new Date();
                let mondayDifference = 6 - dYearMonth.getDay()
                let sundayDifference = 12 - dYearMonth.getDay()

                //주 기준 현재 주의 전주 선택

                dStart_date = new Date(dYearMonth.getFullYear(), dYearMonth.getMonth(), dYearMonth.getDate() + mondayDifference - 14)
                dEnd_date = new Date(dYearMonth.getFullYear(), dYearMonth.getMonth(), dYearMonth.getDate() + sundayDifference - 14)

                if(dEnd_date.getMonth() !== dStart_date.getMonth()){
                    sDateTypeString = `${dEnd_date.getMonth() + 1}월 1주차`
                } else {
                    if(new Date(dStart_date.getFullYear(), dStart_date.getMonth(), 1).getDay() === 6)
                    {
                        sDateTypeString = `${dStart_date.getMonth() + 1}월 ${Math.floor(dStart_date.getDate() / 7 + 1)}주차`
                    } else {
                        sDateTypeString = `${dStart_date.getMonth() + 1}월 ${Math.floor(dStart_date.getDate() / 7 + 2)}주차`
                    }
                }

                
                
            }



            //string 가공
            sStart_date = `${dStart_date.getFullYear()}-${String(dStart_date.getMonth() + 1).padStart(2, '0')}-${String(dStart_date.getDate()).padStart(2, '0')}`
            sEnd_date = `${dEnd_date.getFullYear()}-${String(dEnd_date.getMonth() + 1).padStart(2, '0')}-${String(dEnd_date.getDate()).padStart(2, '0')}`

            const oModel = this.getOwnerComponent().getModel("pl")

            let sTotalPath = `/get_chart(start_date='${sStart_date}',end_date='${sEnd_date}',date_type='${uiData.dateType}',org_id='${sOrgId}')`

            await Promise.all([
                oModel.bindContext(sTotalPath).requestObject()
            ]).then(function (aResults) {
                this.getView().setModel(new JSONModel(aResults[0].value[0]), "headerCardModel");
                this._aChartData = [];
                this._aChartData.push(aResults[0].value[0])
                this.getView().getModel("uiModel").setProperty("/sDateTypeString", sDateTypeString);
            }.bind(this))
                .catch((oErr) => {
                    Module.displayStatusForError(this.getOwnerComponent().oCard, oErr, this.byId("cardContent"));
                })
        },
        // 포맷터 1단계 분기
        formatter: function (value, type) {
            if (value === 0) return "-"

            if (type === 'month') {
                return value + "월"
            } else if (type === 'billion') {
                if (!!value) {
                    return Module.valueFormat('기타', value)
                }
            } else if (type === 'billion2') {
                if (!!value) {
                    let oNumberFormat = NumberFormat.getFloatInstance({
                        groupingEnabled: true,
                        groupingSeparator: ',',
                        groupingSize: 3,
                        decimals: 1
                    })

                    return oNumberFormat.format(value / 100000000) + "억원"
                }
            } else if (type === 'billionRate') {
                if (value > 0) {
                    return "+" + Module.valueFormat('기타', value)
                } else if (value < 0) {
                    return "△" + Module.valueFormat('기타', Math.abs(value))
                }

            } else if (type === '건수') {
                if (value > 0) {
                    return "+" + Module.valueFormat('건수', value)
                } else if (value < 0) {
                    return "△" + Module.valueFormat('건수', Math.abs(value))
                }
            } else if (type === '건수_tooltip') {
                return Module.valueFormat('건수', value)
            }
            else if (type === 'date') {
                value = String(value).replaceAll("-", ".")
                return value
            } else if (type === 'billion_tooltip') {
                return Module.valueFormat('delExpense', value)
            }
        },

        // mTable 관련 코드 확장과 요약 버튼용
        onRowShiftAction: function (oEvent) {
            let oSource = oEvent.getSource();
            let oRow = oSource.getParent();
            if (oSource.getSrc() === "sap-icon://navigation-down-arrow") {
                oSource.setSrc("sap-icon://navigation-up-arrow");
                oSource.addStyleClass("custom-expand");
                oSource.removeStyleClass("custom-collapse");
                oRow.getCells()[oRow.getCells().length - 1].setVisible(true);
            } else {
                oSource.setSrc("sap-icon://navigation-down-arrow");
                oSource.addStyleClass("custom-collapse");
                oSource.removeStyleClass("custom-expand");
                oRow.getCells()[oRow.getCells().length - 1].setVisible(false);
            }
        },

        // mTable 포매터
        onFormatDetailAmtTooltip: function (iAmt) {
            let oNumberFormat = NumberFormat.getFloatInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
            })
            return oNumberFormat.format(iAmt)
        },

        // mTable 포매터
        onFormatDetailAmt: function (iAmt) {
            let oNumberFormat = NumberFormat.getFloatInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
                decimals: 1,
            })

            let iFormatAmt = oNumberFormat.format(iAmt / 100000000)

            return `<span>${iFormatAmt}<span class="currency-text">억원<span><span>`
        },

        _pagingButtonSettingEmpty: function () {
            let aPagingItems = this.byId("pagingBox").getItems();
            for (let i = 0; i < 2; i++) {
                aPagingItems[i].setEnabled(false)
            }

            for (let i = 7; i < 9; i++) {
                aPagingItems[i].setEnabled(false)
            }

            for (let i = 2; i < 7; i++) {
                aPagingItems[i].setVisible(false)
            }
        },

        // detailTable 의 페이지네이션 버튼 관련 셋팅(맨 앞페이지 가기, 전페이지, 페이지 번호, 다음 페이지, 맨 끝페이지 가기 셋팅)
        _pagingButtonSetting: function (selectNumber) {
            this.getView().setModel(new JSONModel(this._aDetailTableData[selectNumber - 1]), "projectDetailModel")

            let length = this._aDetailTableData.length ? this._aDetailTableData.length : 0
            let aPagingItems = this.byId("pagingBox").getItems();

            for (let i = 0; i < 2; i++) {
                if (selectNumber < 6) {
                    aPagingItems[i].setEnabled(false)
                } else {
                    aPagingItems[i].setEnabled(true)
                }
            }

            for (let i = 7; i < 9; i++) {
                if (selectNumber + 5 > length) {
                    aPagingItems[i].setEnabled(false)
                } else {
                    aPagingItems[i].setEnabled(true)
                }
            }

            for (let i = 2; i < 7; i++) {
                if (selectNumber > length) {
                    aPagingItems[i].setVisible(false)
                } else {
                    aPagingItems[i].setText(selectNumber)
                    aPagingItems[i].setVisible(true)
                    selectNumber++
                }
            }

            for (let i = 2; i < 7; i++) {
                aPagingItems[i].removeStyleClass("select")
            }
            aPagingItems[2].addStyleClass("select")

        },

        // 페이지네이션 buttonPress 코드
        onPagingButtonActive: function (event) {
            if (!!event.getSource().getIcon()) {//아이콘 해당
                let oIcon = event.getSource().getIcon();
                let nPage;
                if (oIcon.includes('left')) { // 전 페이지
                    nPage = Number(this.byId("pagingBox").getItems()[2].getText()) - 5;
                } else if (oIcon.includes('right')) { // 다음 페이지
                    nPage = Number(this.byId("pagingBox").getItems()[6].getText()) + 1;
                } else if (oIcon.includes('close')) { // 맨 처음 페이지
                    nPage = 1
                } else if (oIcon.includes('open')) { // 맨 마지막 페이지
                    let length = this._aDetailTableData.length
                    nPage = length - length % 5
                }
                this._pagingButtonSetting(nPage)
            } else {
                let nPage = Number(event.getSource().getText());
                for (let i = 2; i < 7; i++) {
                    this.byId("pagingBox").getItems()[i].removeStyleClass("select")
                }
                event.getSource().addStyleClass("select")
                let targetArray = this._aDetailTableData[nPage - 1]
                // 하단 detailTable 보여주는 행 갯수 고정용(10개 고정)
                // if(targetArray.length < 10){
                //     for(targetArray.length; targetArray.length < 10;){
                //         targetArray.push({biz_opp_nm:"", org:"", cstco_nm:"", prj_amt:"", rodr_org_name:"", sale_org_name:"", expected_contract_date:""})
                //     }                    
                // }
                this.getView().setModel(new JSONModel(targetArray), "projectDetailModel")


                // 하단 detailTable 보여주는 행 갯수 고정용(데이터 갯수에 맞춰서)                
                if (this.getView().getModel("buttonBox").getProperty("/option") !== 'buttonBox-Contracted') {
                    this.byId("projectTable").setVisibleRowCount(targetArray.length);
                }
            }

            //열려있는 영역 닫기
            if (this.getView().getModel("buttonBox").getProperty("/option") === 'buttonBox-Contracted') {
                let oTable = this.byId("chartTable")
                let aRows = oTable.getItems()
                aRows.forEach((oRow) => {
                    let oSource = oRow.getCells()[6]
                    oSource.setSrc("sap-icon://navigation-down-arrow");
                    oSource.addStyleClass("custom-collapse");
                    oSource.removeStyleClass("custom-expand");
                    oRow.getCells()[oRow.getCells().length - 1].setVisible(false);
                })
            }




        },

    });
});           