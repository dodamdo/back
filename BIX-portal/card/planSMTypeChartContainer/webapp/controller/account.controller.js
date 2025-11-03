
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    
    "sap/ui/core/format/NumberFormat",
    "sap/ui/core/EventBus",
    "sap/ui/integration/widgets/Card",
    'sap/m/Panel',
    "bix/common/library/control/Modules",
], function (Controller, JSONModel,  NumberFormat, EventBus, Card, Panel, Module) {
    "use strict";

    /**
     * @typedef {sap.m.Select} Select
     */
    return Controller.extend("bix.card.planSMTypeChartContainer.controller.account", {
        _oEventBus: EventBus.getInstance(),
        _oSearchData:{},
        onInit: function () {
            // EventBus 수신
            let sCardName = this.getOwnerComponent().getModel("uiModel").getProperty("/cardName");
            let sViewName = this.getView().getViewName().split(".").pop();
            this._oEventBus.subscribe("pl", `${sCardName}_${sViewName}`, this._dataRequest, this);
        },

        _dataRequest: async function (sChannelId, sEventId, oData) {                   
            // 파라미터
            oData = JSON.parse(sessionStorage.getItem("initSearchModel"));

            let dYearMonth = new Date(oData.yearMonth);
            let iYear = dYearMonth.getFullYear();
            let sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");

            // 검색 조건을 통해서 검색 조건이 동일할 경우 재 검색 pass
            let aKeys = ['orgId', 'yearMonth']
            let isDiff = aKeys.find(sKey => oData[sKey] !== this._oSearchData[sKey])
            if(!isDiff){
                this._oEventBus.publish("pl", "setBusy");
                return;
            }

            // 전역변수에 저장
            this._oSearchData = oData;

            // 이전 데이터 보이지 않게 비우기
            this.getView().setModel(new JSONModel([]), "model2")

            let oModel = await this.getOwnerComponent()?.getModel("pl")

            let aBindingPath = {};

            aBindingPath["account"] = `/get_forecast_pl_sale_margin_account_detail(year='${iYear}',month='${sMonth}',org_id='${oData.orgId}')`

            let aList = Object.keys(aBindingPath)
            let aPath = [];

            aList.forEach((sName)=>{
                aPath.push(aBindingPath[sName])
            })

            await Promise.all(
                aPath.map(sPath => oModel?.bindContext(sPath).requestObject()))
            .then(function (aResults) {
                let i = 0;
                aList.forEach(
                    (sName)=>{
                    if(sName === "account"){
                        let oModel = this._chartSetting2(aResults[i].value)
                        this.getView().setModel(new JSONModel(oModel), "model2")
                        Module.displayEmptyByChart(this.getOwnerComponent().oCard, aResults[i].value,this.byId("loadingBox1"));
                        i++
                    }
                })
                
            }.bind(this))
            .catch((oErr) => {
                if(this.getOwnerComponent()?.oCard)Module.displayStatusForError(this.getOwnerComponent().oCard, oErr, this.byId("flexBox"));
            });

            this._oEventBus.publish("pl", "setBusy");

        },
        

        _chartSetting2: function (aData) {
            let aModelData = [];

            for (let i = 0; i < aData.length; i++) {
                let oModel = {
                    "org_name": aData[i].org_name ? aData[i].org_name : aData[i].account_nm,
                    "target_sale": aData[i].forecast_value - aData[i].plan_ratio,
                    "curr_sale": aData[i].forecast_value,
                    "yoy_sale_rate": aData[i].yoy,
                    "last_sale": aData[i].forecast_value - aData[i].yoy,
                    "plan_ratio": aData[i].plan_ratio,
                    "yoy_sale_contrast" : (aData[i].forecast_value - aData[i].yoy) === 0 ? 0 : aData[i].yoy / (aData[i].forecast_value - aData[i].yoy)
                    
                }
                aModelData.push(oModel)

            }


            let aTransData = [];
            aModelData.forEach(
                function (data) {
                    data.org_name = data.org_name.replace(/([A-Za-z])([가-힣])/g, `$1 $2`)
                    let sale_type, margin_type, marginrate_type, sale_size, sale_size2, sale_difference, margin_size, margin_size2, margin_difference, yoy_type;
                    if (data.curr_sale >= data.last_sale) {
                        sale_type = true
                        if (data.target_sale > 0) {
                            sale_size = data.curr_sale / data.target_sale * 100 + "%"
                            sale_size2 = (100 - (data.curr_sale / data.target_sale * 100)) + "%"
                            if (data.target_sale >= data.curr_sale) {
                                sale_difference = data.target_sale - data.curr_sale
                            } else {
                                sale_difference = 0
                            }

                        } else {
                            sale_size = "100%"
                            sale_size2 = "0%"
                            sale_difference = 0
                        }

                    } else {
                        sale_type = false
                        if (data.target_sale > 0) {
                            sale_size = data.curr_sale / data.target_sale * 100 + "%"
                            sale_size2 = ((data.last_sale / data.target_sale * 100) - (data.curr_sale / data.target_sale * 100)) + "%"
                            if (data.target_sale >= data.curr_sale) {
                                sale_difference = data.target_sale - data.curr_sale
                            } else {
                                sale_difference = 0
                            }

                        } else {
                            sale_size = "100%"
                            sale_size2 = "0%"
                            sale_difference = 0
                        }
                    }





                    let oModel = {
                        "org_name": data.org_name,
                        "curr_sale": this.onFormatPerformance(data.curr_sale, 'billion'),
                        "sale_contrast": data.yoy_sale_rate,
                        "sale_type": sale_type,
                        "yoy_sale_rate": this.onFormatPerformance(data.yoy_sale_rate, 'billion2'),
                        "yoy_sale_contrast" : this.onFormatPerformance(data.yoy_sale_contrast, 'percent'),
                        "yoy_sale_type": data.yoy_sale_rate >= 0 ? true : false,
                        "sale_size": sale_size,
                        "sale_size2": "0%",
                        "sale_target": this.onFormatPerformance(data.target_sale, 'billion'),
                        "sale_difference": this.onFormatPerformance(sale_difference, 'billion'),
                        "margin_difference": this.onFormatPerformance(margin_difference, 'billion'),
                        "planRatio": this.onFormatPerformance(data.plan_ratio, 'billion2'),
                        "planRatio_type": data.plan_ratio >= 0 ? true : false
                    }

                    aTransData.push(oModel)
                }.bind(this)
            )

            return aTransData

        },


        onFormatPerformance: function (iValue, sType) {
            if (!iValue) { iValue = 0 }

            // 단위 조정
            if (sType === "percent") {
                
                if (iValue < 0) { iValue = -iValue };
                var oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                    decimals: 2,
                });
                return oNumberFormat.format(iValue*100) + "%";
            } else if (sType === "percent2") {
                if (iValue < 0) { iValue = -iValue };
                var oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                    decimals: 1,
                });
                return oNumberFormat.format(iValue) + "%";
            } else if (sType === "tooltip") {
                var oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                });
                return oNumberFormat.format(iValue);
            } else if (sType === "billion") {
                if (iValue >= 1000000000000) {
                    var oNumberFormat = NumberFormat.getFloatInstance({
                        groupingEnabled: true,
                        groupingSeparator: ',',
                        groupingSize: 3,
                        decimals: 1
                    });
                    return oNumberFormat.format(iValue / 1000000000000) + "조";

                } else if (iValue < 1000000000000 && iValue >= 100000000000) {
                    var oNumberFormat = NumberFormat.getFloatInstance({
                        groupingEnabled: true,
                        groupingSeparator: ',',
                        groupingSize: 3,
                        decimals: 1
                    });
                    return oNumberFormat.format(iValue / 100000000000) + "천억";
                } else if (iValue < 100000000000) {
                    var oNumberFormat = NumberFormat.getFloatInstance({
                        groupingEnabled: true,
                        groupingSeparator: ',',
                        groupingSize: 3,
                        decimals: 1
                    });
                    return oNumberFormat.format(iValue / 100000000) + "억";
                } 
            }   else if (sType === "billion2"){
                iValue = Math.abs(iValue)
                if(iValue <= 50000000) iValue = 100000000
                var oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                    decimals: 0
                });
                return oNumberFormat.format(iValue / 100000000) + "억";
            }
        },
    });
});           
