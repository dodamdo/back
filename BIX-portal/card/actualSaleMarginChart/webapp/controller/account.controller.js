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
    return Controller.extend("bix.card.actualSaleMarginChart.controller.account", {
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
            let dYearMonth = new Date(oData.yearMonth);
            let iYear = dYearMonth.getFullYear();
            let sMonth = String(dYearMonth.getMonth() + 1).padStart(2, "0");

            let oModel = this.getOwnerComponent()?.getModel("pl")

            let aBindingPath = {};

            aBindingPath["account"] = `/get_actual_sale_account_pl(year='${iYear}',month='${sMonth}',org_id='${oData.orgId}')`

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
                    if(sName === "account"){
                        let oModel = this._chartSetting_account(aResults[i].value)
                        this.getView().setModel(new JSONModel(oModel), "accountModel")
                        Modules.displayEmptyByChart(this.getOwnerComponent().oCard, aResults[i].value,this.byId("loadingBox1"));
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

        _chartSetting_account: function (aData) {
            let aModelData = [];


            for (let i = 0; i < aData.length; i++) {
                let oModel = {
                    "org_name": aData[i].account_nm,
                    "curr_sale": aData[i].actual_curr_ym_value,
                    "last_sale": aData[i].actual_last_ym_value,
                    "target_sale": aData[i].target_curr_y_value * 100000000,
                    "yoy_sale_rate": (aData[i].actual_last_ym_value) === 0 ? 0 : (aData[i].actual_curr_ym_value - aData[i].actual_last_ym_value) / Math.abs(aData[i].actual_last_ym_value) * 100,
                }
                aModelData.push(oModel)
            }

            let aTransData = [];
            aModelData.forEach(
                function (data) {
                    data.org_name = data.org_name.replace(/([A-Za-z])([가-힣])/g, `$1 $2`)
                    let sale_type, sale_size, sale_size2, sale_difference;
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
                            sale_size2 = ((data.last_sale / data.target_sale * 100)-(data.curr_sale / data.target_sale * 100)) + "%"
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
                        "sale_type": sale_type,
                        "yoy_sale_rate": this.onFormatPerformance(data.yoy_sale_rate, 'percent'),
                        "yoy_sale_type": data.yoy_sale_rate >= 0 ? true : false,
                        "sale_size": sale_size,
                        "sale_size2": "0%",
                        "sale_target": this.onFormatPerformance(data.target_sale, 'billion'),
                        "sale_difference": this.onFormatPerformance(sale_difference, 'billion'),
                    }                    
                    aTransData.push(oModel)
                }.bind(this)
            )

            
            return aTransData;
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