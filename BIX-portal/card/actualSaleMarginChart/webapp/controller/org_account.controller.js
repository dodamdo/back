sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
    "sap/ui/core/format/NumberFormat",
    "sap/ui/model/json/JSONModel",
    "bix/common/library/control/Modules"
], function (Controller, EventBus, NumberFormat, JSONModel, Modules) {
    "use strict";


    /**
     * @typedef {sap.m.Select} Select
     */
    return Controller.extend("bix.card.actualSaleMarginChart.controller.org_account", {
        _oEventBus: EventBus.getInstance(),
        _oSearchData: {},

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
            this.getView().setModel(new JSONModel([]), "model3")

            let oModel = this.getOwnerComponent()?.getModel("pl")


            let aBindingPath = {};

            aBindingPath["org_account"] = (`/get_actual_sale_org_pl(year='${iYear}',month='${sMonth}',org_id='${oData.orgId}',org_tp='account',display_type='chart')`);

            let aData = []; 

            let aList = Object.keys(aBindingPath)
            let aPath = [];

            aList.forEach((sName)=>{
                aPath.push(aBindingPath[sName])
            })
            
            await Promise.all(
                aPath.map(sPath => oModel?.bindContext(sPath).requestObject()))
            .then(function (aResults) {
                let i = 0;
                aList.forEach((sName)=>{
                     if(sName === "org_account"){
                        let oModel = this._chartSetting_type(aResults[i].value)
                        this.getView().setModel(new JSONModel(oModel), "model3")
                        Modules.displayEmptyByChart(this.getOwnerComponent().oCard, aResults[i].value,this.byId("loadingBox4"));
                        i++
                    }
              
            })
            }.bind(this))
            .catch((oErr) => {
                if(this.getOwnerComponent()?.oCard)Modules.displayStatusForError(this.getOwnerComponent().oCard, oErr, this.byId("flexBox"));

            });

            // this._setBusy(false)
            this._oEventBus.publish("pl", "setBusy");

        },

        _setBusy: function (bollean){
            this.byId("loadingBox1")?.setBusy(bollean)
            this.byId("loadingBox2")?.setBusy(bollean)
            this.byId("loadingBox3")?.setBusy(bollean)
            this.byId("loadingBox4")?.setBusy(bollean)
        },

        _chartSetting_type: function (aData) {
            
            let aModelData = [];
            let aSale = aData.filter(data => data.type === '매출')
            let aMargin = aData.filter(data => data.type === '마진')
            let aMarginRate = aData.filter(data => data.type === '마진율')

            for (let i = 0; i < aSale.length; i ++) {
                let oMargin = aMargin.find(margin => margin.org_id === aSale[i].org_id)
                let oMarginRate = aMarginRate.find(marginRate => marginRate.org_id === aSale[i].org_id)
                let oModel;
                if(!!oMarginRate){
                    oModel = {
                        "org_name": aSale[i].org_name ? aSale[i].org_name : aSale[i].account_nm,
                        "curr_sale": aSale[i].actual_curr_ym_value,
                        "last_sale": aSale[i].actual_last_ym_value,
                        "target_sale": aSale[i].target_curr_y_value * 100000000,
                        "yoy_sale_rate": (aSale[i].actual_last_ym_value) === 0 ? 0 : (aSale[i].actual_curr_ym_value - aSale[i].actual_last_ym_value) / Math.abs(aSale[i].actual_last_ym_value) * 100,
                        "curr_margin": oMargin.actual_curr_ym_value,
                        "last_margin": oMargin.actual_last_ym_value,
                        "target_margin": oMargin.target_curr_y_value * 100000000,
                        "yoy_margin_rate": (oMargin.actual_last_ym_value) === 0 ? 0 : (oMargin.actual_curr_ym_value - oMargin.actual_last_ym_value) / Math.abs(oMargin.actual_last_ym_value) * 100,
                        "curr_marginRate": oMarginRate.actual_curr_ym_value * 100,
                        "last_marginRate": oMarginRate.actual_last_ym_value  * 100,
                        "target_marginRate": oMarginRate.target_curr_y_value  * 100,
                        "yoy_marginRate_rate": (oMarginRate.actual_curr_ym_value - oMarginRate.actual_last_ym_value)  * 100,
                        "marginRate_data" : true
                    }
                } else {
                    oModel = {
                        "org_name": aSale[i].org_name ? aSale[i].org_name : aSale[i].account_nm,
                        "curr_sale": aSale[i].actual_curr_ym_value,
                        "last_sale": aSale[i].actual_last_ym_value,
                        "target_sale": aSale[i].target_curr_y_value * 100000000,
                        "yoy_sale_rate": (aSale[i].actual_last_ym_value) === 0 ? 0 : (aSale[i].actual_curr_ym_value - aSale[i].actual_last_ym_value) / Math.abs(aSale[i].actual_last_ym_value) * 100,
                        "curr_margin": oMargin.actual_curr_ym_value,
                        "last_margin": oMargin.actual_last_ym_value,
                        "target_margin": oMargin.target_curr_y_value * 100000000,
                        "yoy_margin_rate": (oMargin.actual_last_ym_value) === 0 ? 0 : (oMargin.actual_curr_ym_value - oMargin.actual_last_ym_value) / Math.abs(oMargin.actual_last_ym_value) * 100,
                        "curr_marginRate": 0,
                        "last_marginRate": 0,
                        "target_marginRate": 0,
                        "yoy_marginRate_rate": 0,
                        "marginRate_data" : false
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
                            margin_size2 = ((data.last_margin / data.target_margin * 100) - (data.curr_margin / data.target_margin * 100)) + "%"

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
                            marginRate_size2 = ((data.last_marginRate / data.target_marginRate * 100) - (data.curr_marginRate / data.target_marginRate * 100)) + "%"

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
                        "yoy_sale_rate": this.onFormatPerformance(data.yoy_sale_rate, 'percent'),
                        "yoy_sale_type": data.yoy_sale_rate >= 0 ? true : false,
                        "sale_size": sale_size,
                        "sale_size2": "0%",
                        "sale_target": this.onFormatPerformance(data.target_sale, 'billion'),
                        "sale_difference": this.onFormatPerformance(sale_difference, 'billion'),

                        "curr_margin": this.onFormatPerformance(data.curr_margin, 'billion'),
                        "margin_type": margin_type,
                        "yoy_margin_rate": this.onFormatPerformance(data.yoy_margin_rate, 'percent'),
                        "yoy_margin_type": data.yoy_margin_rate >= 0 ? true : false,
                        "margin_size": margin_size,
                        "margin_size2": "0%",
                        "margin_target": this.onFormatPerformance(data.target_margin, 'billion'),
                        "margin_difference": this.onFormatPerformance(margin_difference, 'billion'),

                        "curr_marginRate": this.onFormatPerformance(data.curr_marginRate, 'percent'),
                        "marginRate_type": marginRate_type,
                        "yoy_marginRate_rate": this.onFormatPerformance(data.yoy_marginRate_rate, 'percent'),
                        "yoy_marginRate_type": data.yoy_marginRate_rate >= 0 ? true : false,
                        "marginRate_size": marginRate_size,
                        "marginRate_size2": "0%",
                        "marginRate_target": this.onFormatPerformance(data.target_marginRate, 'percent'),
                        "marginRate_difference": this.onFormatPerformance(marginRate_difference, 'percent'),
                        "marginRate_data" : data.marginRate_data

                       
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
                return oNumberFormat.format(iValue) + "%";
            } else if (sType === "percent2") {
                if (iValue < 0) { iValue = -iValue };
                if (iValue > 100) { iValue = 100 };
                var oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: false,
                    groupingSeparator: ',',
                    groupingSize: 3,
                    decimals: 1,
                });
                return oNumberFormat.format(iValue) + "%";
            } else if (sType === "percent3") {
                if (iValue < 0) { iValue = -iValue };
                var oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: false,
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
            } else if (sType === "map") {
                var oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                    decimals: 1
                });
                return "매출 : " + oNumberFormat.format(iValue / 100000000) + "억원";
            } else if (sType === "map2") {
                var oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                    decimals: 1
                });
                return "마진 : " + oNumberFormat.format(iValue / 100000000) + "억원";
            };
        },     

        




    });
});           