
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
    return Controller.extend("bix.card.planSMTypeChartContainer.controller.org_account", {
        _oEventBus: EventBus.getInstance(),
        _oSearchData:{},
        onInit: function () {
            // EventBus 수신
            let sCardName = this.getOwnerComponent().getModel("uiModel").getProperty("/cardName");
            let sViewName = this.getView().getViewName().split(".").pop();
            this._oEventBus.subscribe("pl", `${sCardName}_${sViewName}`, this._dataRequest, this);
        },

        _dataRequest: async function (sChannelId, sEventId, oData) {                   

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
            this.getView().setModel(new JSONModel([]), "model4")


            let oModel = this.getOwnerComponent()?.getModel("pl")



            let aBindingPath = {};
         
            aBindingPath["org_account"] = (`/get_forecast_pl_sale_margin_org_detail(year='${iYear}',month='${sMonth}',org_id='${oData.orgId}',org_tp='account')`);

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
                    if(sName === "org_account"){
                        let oModel = this._chartSetting(aResults[i].value)                        
                        this.getView().setModel(new JSONModel(oModel), "model4")
                        Module.displayEmptyByChart(this.getOwnerComponent().oCard, aResults[i].value,this.byId("loadingBox4"));
                        i++
                    }
                })
                
            }.bind(this))
            .catch((oErr) => {
                if(this.getOwnerComponent()?.oCard)Module.displayStatusForError(this.getOwnerComponent().oCard, oErr, this.byId("flexBox"));
            });

            this._oEventBus.publish("pl", "setBusy");

        },

        _chartSetting: function (aData) {
            let aModelData = [];
            let aSale = aData.filter(data => data.type === '매출')
            let aMargin = aData.filter(data => data.type === '마진')
            let aMarginRate = aData.filter(data => data.type === '마진율')

            for (let i = 0; i < aSale.length; i++) {
                let oMargin = aMargin.find(margin => margin.org_id === aSale[i].org_id)
                let oMarginRate = aMarginRate.find(marginRate => marginRate.org_id === aSale[i].org_id)
                let oModel;
                if(!!oMarginRate){
                    oModel = {
                        "org_name": aSale[i].org_name ? aSale[i].org_name : aSale[i].account_nm,

                        "target_sale": aSale[i].forecast_value - aSale[i].plan_ratio,
                        "curr_sale": aSale[i].forecast_value,
                        "last_sale": aSale[i].forecast_value - aSale[i].yoy,
                        "yoy_sale_rate": aSale[i].yoy,
                        "yoy_contrast_sale_rate": (aSale[i].forecast_value - aSale[i].yoy) === 0 ? 0 : aSale[i].yoy / (aSale[i].forecast_value - aSale[i].yoy),
                        "sale_plan_ratio": aSale[i].plan_ratio,

                        "target_margin": oMargin.forecast_value - oMargin.plan_ratio,
                        "curr_margin": oMargin.forecast_value,
                        "last_margin": oMargin.forecast_value - oMargin.yoy,
                        "yoy_margin_rate": oMargin.yoy,
                        "yoy_contrast_margin_rate": (oMargin.forecast_value - oMargin.yoy) === 0 ? 0 : oMargin.yoy / (oMargin.forecast_value - oMargin.yoy),
                        "margin_plan_ratio": oMargin.plan_ratio,

                        "target_marginRate": oMarginRate.forecast_value - oMarginRate.plan_ratio,
                        "curr_marginRate": oMarginRate.forecast_value,
                        "last_marginRate": oMarginRate.forecast_value - oMarginRate.yoy,
                        "yoy_marginRate_rate": oMarginRate.yoy,
                        "yoy_contrast_marginRate_rate": (oMarginRate.forecast_value - oMarginRate.yoy) === 0 ? 0 : oMarginRate.yoy / (oMarginRate.forecast_value - oMarginRate.yoy),
                        "marginRate_plan_ratio": oMarginRate.plan_ratio,
                        "marginRate_Data" : true
                    } 
                }else {
                    oModel = {
                        "org_name": aSale[i].org_name ? aSale[i].org_name : aSale[i].account_nm,

                        "target_sale": 0,
                        "curr_sale": aSale[i].forecast_value,
                        "last_sale": aSale[i].forecast_value - aSale[i].yoy,
                        "yoy_sale_rate": aSale[i].yoy,
                        "yoy_contrast_sale_rate": (aSale[i].forecast_value - aSale[i].yoy) === 0 ? 0 : aSale[i].yoy / (aSale[i].forecast_value - aSale[i].yoy),
                        "sale_plan_ratio": aSale[i].plan_ratio,

                        "target_margin": 0,
                        "curr_margin": oMargin.forecast_value,
                        "last_margin": oMargin.forecast_value - oMargin.yoy,
                        "yoy_margin_rate": oMargin.yoy,
                        "yoy_contrast_margin_rate": (oMargin.forecast_value - oMargin.yoy) === 0 ? 0 : oMargin.yoy / (oMargin.forecast_value - oMargin.yoy),
                        "margin_plan_ratio": oMargin.plan_ratio,

                        "target_marginRate": 0,
                        "curr_marginRate": 0,
                        "last_marginRate": 0,
                        "yoy_marginRate_rate": 0,
                        "yoy_contrast_marginRate_rate": 0,
                        "marginRate_plan_ratio": 0,
                        "marginRate_Data" : false
                    } 
                }
                    
                aModelData.push(oModel)

            }


            let aTransData = [];
            aModelData.forEach(
                function (data) {
                    data.org_name = data.org_name.replace(/([A-Za-z])([가-힣])/g, `$1 $2`)
                    let sale_type, sale_size, sale_size2, sale_difference, 
                        margin_type, margin_size, margin_size2, margin_difference,
                        marginRate_type, marginRate_size, marginRate_size2, marginRate_difference;
                    if (data.curr_sale >= data.last_sale) {
                        sale_type = true
                        if (data.target_sale !== 0) {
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
                        if (data.target_sale !== 0) {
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

                    if (data.curr_margin >= data.last_margin) {
                        margin_type = true
                        if (data.target_margin !== 0) {
                            margin_size = data.curr_margin / data.target_margin * 100 + "%"
                            margin_size2 = (100 - (data.curr_margin / data.target_margin * 100)) + "%"

                            if (data.target_margin >= data.curr_margin) {
                                margin_difference = data.target_margin - data.curr_margin
                            } else {
                                margin_difference = 0
                            }
                        } else {
                            margin_size = "100%"
                            margin_size2 = "0%"
                            margin_difference = 0
                        }

                    } else {
                        margin_type = false
                        if (data.target_margin !== 0) {
                            margin_size = data.curr_margin / data.target_margin * 100 + "%"
                            margin_size2 = ((data.last_margin / data.target_margin * 100)-(data.curr_margin / data.target_margin * 100)) + "%"

                            if (data.target_margin >= data.curr_margin) {
                                margin_difference = data.target_margin - data.curr_margin
                            } else {
                                margin_difference = 0
                            }

                        } else {
                            margin_size = "100%"
                            margin_size2 = "0%"
                            margin_difference = 0
                        }
                    }

                    if (data.curr_marginRate >= data.last_marginRate) {
                        marginRate_type = true
                        if (data.target_marginRate !== 0) {
                            marginRate_size = data.curr_marginRate / data.target_marginRate * 100 + "%"
                            marginRate_size2 = (100 - (data.curr_marginRate / data.target_marginRate * 100)) + "%"

                            if (data.target_marginRate >= data.curr_marginRate) {
                                marginRate_difference = data.target_marginRate - data.curr_marginRate
                            } else {
                                marginRate_difference = 0
                            }
                        } else {
                            marginRate_size = "100%"
                            marginRate_size2 = "0%"
                            marginRate_difference = 0
                        }

                    } else {
                        marginRate_type = false
                        if (data.target_marginRate !== 0) {
                            marginRate_size = data.curr_marginRate / data.target_marginRate * 100 + "%"
                            marginRate_size2 = ((data.last_marginRate / data.target_marginRate * 100)-(data.curr_marginRate / data.target_marginRate * 100)) + "%"

                            if (data.target_marginRate >= data.curr_marginRate) {
                                marginRate_difference = data.target_marginRate - data.curr_marginRate
                            } else {
                                marginRate_difference = 0
                            }

                        } else {
                            marginRate_size = "100%"
                            marginRate_size2 = "0%"
                            marginRate_difference = 0
                        }
                    }

                  
                   
               

                    let oModel = {
                        "org_name": data.org_name,

                        "curr_sale": this.onFormatPerformance(data.curr_sale, 'billion'),
                        "sale_type": sale_type,
                        "yoy_sale_rate": this.onFormatPerformance(data.yoy_sale_rate, 'billion2'),
                        "yoy_sale_type": data.yoy_sale_rate >= 0 ? true : false,
                        "yoy_contrast_sale_rate": this.onFormatPerformance(data.yoy_contrast_sale_rate, 'percent'),
                        "yoy_contrast_sale_type": data.yoy_contrast_sale_rate >= 0 ? true : false,
                        "sale_size": sale_size,
                        "sale_size2": "0%",
                        "sale_target": this.onFormatPerformance(data.target_sale, 'billion'),
                        "sale_difference": this.onFormatPerformance(sale_difference, 'billion'),
                        "sale_planRatio": this.onFormatPerformance(data.sale_plan_ratio, 'billion2'),
                        "sale_planRatio_type" : data.sale_plan_ratio >=0 ? true : false,

                        "curr_margin": this.onFormatPerformance(data.curr_margin, 'billion'),
                        "margin_type": margin_type,
                        "yoy_margin_rate": this.onFormatPerformance(data.yoy_margin_rate, 'billion2'),
                        "yoy_margin_type": data.yoy_margin_rate >= 0 ? true : false,
                        "yoy_contrast_margin_rate": this.onFormatPerformance(data.yoy_contrast_margin_rate, 'percent'),
                        "yoy_contrast_margin_type": data.yoy_contrast_margin_rate >= 0 ? true : false,
                        "margin_size": margin_size,
                        "margin_size2": "0%",
                        "margin_target": this.onFormatPerformance(data.target_margin, 'billion'),
                        "margin_difference": this.onFormatPerformance(margin_difference, 'billion'),
                        "margin_planRatio": this.onFormatPerformance(data.margin_plan_ratio, 'billion2'),
                        "margin_planRatio_type" : data.margin_plan_ratio >=0 ? true : false,

                        "curr_marginRate": this.onFormatPerformance(data.curr_marginRate, 'percent'),
                        "marginRate_type": marginRate_type,
                        "yoy_marginRate_rate": this.onFormatPerformance(data.yoy_marginRate_rate, 'percent'),
                        "yoy_marginRate_type": data.yoy_marginRate_rate >= 0 ? true : false,
                        "yoy_contrast_marginRate_rate": this.onFormatPerformance(data.yoy_contrast_marginRate_rate, 'percent'),
                        "yoy_contrast_marginRate_type": data.yoy_contrast_marginRate_rate >= 0 ? true : false,
                        "marginRate_size": marginRate_size,
                        "marginRate_size2": "0%",
                        "marginRate_target": this.onFormatPerformance(data.target_marginRate, 'percent'),
                        "marginRate_difference": this.onFormatPerformance(marginRate_difference, 'percent'),
                        "marginRate_planRatio": this.onFormatPerformance(data.marginRate_plan_ratio, 'percent'),
                        "marginRate_planRatio_type" : data.marginRate_plan_ratio >=0 ? true : false,
                        "marginRate_Data" : data.marginRate_Data
                        
                    }

                    aTransData.push(oModel)
                }.bind(this)
            )

            //console.log(aTransData)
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