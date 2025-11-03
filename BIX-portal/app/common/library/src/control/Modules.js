sap.ui.define([
    "sap/ui/core/Fragment",
    "sap/m/MessageBox",
    'sap/m/MessageToast',
    "sap/ui/core/EventBus",
    "sap/ui/core/format/NumberFormat",
    "sap/m/Text",
], function (Fragment, MessageBox, MessageToast, EventBus, NumberFormat, Text) {
    "use strict";

    /**
     * @typedef {sap.ui.model.odata.v4.ODataModel} ODataModel
     * @typedef {sap.ui.model.Context} Context
     * @typedef {sap.ui.model.Sorter} Sorter
     * @typedef {sap.ui.model.Filter} Filter
     */

    let Modules = {};

    /**
    * @ param status (confirm, alert, error, information, warning, success)
    * @ param message  (text of MessageBox)
    * @ param title(optional) (title of MessageBox)
    * 
    * (Example)
    * MessageBox("error", "Error Text");
    * 
    * MessageBoxConfirm("confirm", "message", "title").then((check) => {
    *    console.log(check);  // true or false
    * });
    **/
    Modules.messageBox = function (status, message, title) {
        return new Promise((resolve) => {
            MessageBox[status](message, {
                title: title,
                actions: [MessageBox.Action.OK],
                emphasizedAction: MessageBox.Action.OK,
                onClose: function (oAction) {
                    if (oAction === "OK") {
                        resolve(true);
                    }
                }
            })
        });
    };

    Modules.messageBoxConfirm = function (status, message, title) {
        return new Promise((resolve) => {
            MessageBox[status](message, {
                title: title,
                actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
                emphasizedAction: MessageBox.Action.OK,
                onClose: function (oAction) {
                    if (oAction === "OK") {
                        resolve(true);
                    } else {
                        resolve(false);
                    }
                }
            })
        });
    };

    Modules.DialogSet = function (_this, path, id) {
        let that = _this;

        return new Promise(function (resolve) {
            if (!that.byId(id)) {
                Fragment.load({
                    id: that.getView().getId(),
                    name: path,
                    controller: that,
                }).then(function (oDialog) {
                    that.getView().addDependent(oDialog);
                    oDialog.open(oDialog);
                    resolve(oDialog); // Resolve the promise with oDialog
                });
            } else {
                let dialog = that.byId(id);
                dialog.open(id);
                resolve(dialog); // Resolve the promise with dialog
            }
        });
    };

    // fieldGroupId에 Required가 포함되어 있는지 체크
    Modules._requiredcheck = function (object) {
        if (object.getFieldGroupIds().includes("Required")) {
            object.setValueState("Error");
            return false;
        } else {
            object.setValueState("None");
            return true;
        }
    };
    // fieldGroupId를 기반으로 유효성 검사
    Modules.globalCheck = function (fieldGroupId, _this) {
        let that = this;
        let aCheckList = [];
        let aGrouparray = fieldGroupId.split(",");
        for (const oGroup of aGrouparray) {
            _this.getView().getControlsByFieldGroupId(oGroup).forEach(function (object) {
                aCheckList.push(that.fieldCheck(object));
            })
        }

        for (const oCheck of aCheckList) {
            if (!oCheck) {
                return false;
            }
        }
        return true;
    };

    // 각 필드의 유효성 검사
    Modules.fieldCheck = function (object) {
        let bCheck = false;
        if (object.isA("sap.m.MultiInput")) {
            if (!object.getTokens().length) {
                bCheck = this._requiredcheck(object);
            } else {
                object.setValueState("None");
                bCheck = true;
            }
        } else if (object.isA("sap.m.TextArea")) {
            if (!object.getValue().length) {
                bCheck = this._requiredcheck(object);
            } else {
                object.setValueState("None");
                bCheck = true;
            }
        } else if (object.isA(["sap.m.Input"])) {
            if (object.getValue().trim().length === 0) {
                if (object.mProperties.visible === 'undefined' || object.mProperties.visible === null || !!object.mProperties.visible) {
                    bCheck = this._requiredcheck(object);
                }
            } else if (object.getFieldGroupIds().includes("Title")) {
                if (object.getValue().length > 50) {
                    object.setValueState("Error");
                    object.setValueStateText(Modules.oI18n.getText("enter_a_value_with_no_more_than_50_characters"));
                } else if (object.getValue().length < 1) {
                    object.setValueState("Error");
                    object.setValueStateText(Modules.oI18n.getText("enter_a_value_with_at_least_1_characters"));
                } else {
                    object.setValueState("None");
                    bCheck = true;
                }
            } else if (object.getFieldGroupIds().includes("Quantity")) {
                if (object.getValue() <= 0) {
                    object.setValueState("Error");
                    object.setValueStateText(Modules.oI18n.getText("please_enter_an_integer_greater_than_0"));
                } else {
                    object.setValueState("None");
                    bCheck = true;
                }
            } else if (object.getFieldGroupIds().includes("Quantity2")) {
                if (object.getValue() < 0) {
                    object.setValueState("Error");
                    object.setValueStateText(Modules.oI18n.getText("please_enter_an_integer_greater_than_0"));
                } else {
                    object.setValueState("None");
                    bCheck = true;
                }
            } else if (object.getFieldGroupIds().includes("Email")) {
                let oEmailExp = /^[0-9a-zA-Z]([-_.]?[0-9a-zA-Z])*@[0-9a-zA-Z]([-_.]?[0-9a-zA-Z])*.[a-zA-Z]{2,3}$/i;
                if (object.getValue().match(oEmailExp) == null) {
                    object.setValueState("Error");
                    object.setValueStateText(Modules.oI18n.getText("invalid_email_format"));
                } else {
                    object.setValueState("None");
                    bCheck = true;
                }
            } else if (object.getFieldGroupIds().includes("Url")) {
                let oUrlRegExp = /^(ftp|http|https):\/\/[^ "]+$/;
                if (object.getValue().match(oUrlRegExp) == null) {
                    object.setValueState("Error");
                    object.setValueStateText(Modules.oI18n.getText("invalid_url_format"));
                } else {
                    object.setValueState("None");
                    bCheck = true;
                }
            } else if (object.getFieldGroupIds().includes("Integer")) {
                let numbersOnly = object.getFieldGroupIds().filter(item => /^\d+$/.test(item));
                let oIntegerExp = /^[0-9]*$/;
                if (object.getValue().match(oIntegerExp) == null || object.getValue().length > parseInt(numbersOnly)) {
                    object.setValueState("Error");
                    object.setValueStateText(Modules.oI18n.getText("invalid_number_format"));
                } else {
                    object.setValueState("None");
                    bCheck = true;
                }
            } else if (object.getFieldGroupIds().includes("VIN")) {
                let oVinRegex = /^[A-Z0-9]{17}$/;
                if (object.getValue().trim().match(oVinRegex) == null) {
                    object.setValueState("Error");
                    object.setValueStateText(Modules.oI18n.getText("the_vin_number_can_only_be_entered_as_a_17_digit_code"));
                } else {
                    object.setValueState("None");
                    bCheck = true;
                }
            } else if (object.getFieldGroupIds().includes("Special")) {
                let specialCharOrSpaceExp = /[0-9!@#$%^&*(),.?":{}|<>_\-+=~`[\]\\;'/\\]/;
                if (object.getValue().match(specialCharOrSpaceExp) !== null) {
                    object.setValueState("Error");
                    object.setValueStateText(Modules.oI18n.getText("special_characters_or_spaces_are_not_allowed"));
                } else {
                    object.setValueState("None");
                    bCheck = true
                }
            } else if (object.getFieldGroupIds().includes("Length10")) {
                if (object.getValue().length != 10) {
                    object.setValueState("Error");
                    object.setValueStateText(Modules.oI18n.getText("enter_a_value_10_characters"));
                } else {
                    object.setValueState("None");
                    bCheck = true;
                }

            } else if (object.getFieldGroupIds().includes("Phone")) {
                let numbersOnly = object.getFieldGroupIds().filter(item => /^\d+$/.test(item));
                let oIntegerExp = /^[0-9]*$/;
                if (object.getValue().match(oIntegerExp) == null || object.getValue().length > parseInt(numbersOnly)) {
                    object.setValueState("Error");
                    object.setValueStateText(Modules.oI18n.getText("invalid_number_format"));
                } else {
                    if (object.getValue().length != 10) {
                        object.setValueState("Error");
                        object.setValueStateText(Modules.oI18n.getText("enter_a_value_10_characters"));
                    } else {
                        object.setValueState("None");
                        bCheck = true;
                    }
                }
            } else if (object.getFieldGroupIds().includes("CAPostal")) {
                let oPostalExp = /^[A-Za-z]\d[A-Za-z]\s\d[A-Za-z]\d$/;
                if (object.getValue().match(oPostalExp) == null) {
                    object.setValueState("Error");
                    object.setValueStateText(Modules.oI18n.getText("invalid_postal_code"));
                } else {
                    object.setValueState("None");
                    bCheck = true;
                }
            } else {
                object.setValueState("None");
                bCheck = true;
            }
        } else if (object.isA("sap.m.ComboBox") || object.isA("sap.m.TimePicker") || object.isA("sap.ui.unified.FileUploader")) {
            if (object.getValue().length == 0) {
                bCheck = this._requiredcheck(object);
            } else {
                object.setValueState("None");
                bCheck = true;
            }
        } else if (object.isA("sap.m.DatePicker")) {
            let dataValid = object.isValidValue();
            if (object.getValue().length === 0) {
                bCheck = this._requiredcheck(object);
            } else if (!dataValid) {
                object.setValueState("Error");
            } else {
                object.setValueState("None");
                bCheck = true;
            }
        } else if (object.isA("sap.m.Select")) {
            if (object.getSelectedKey() === 'select' || !object.getSelectedKey() || !object.getItems().map(item => item.getKey()).includes(object.getSelectedKey())) {
                bCheck = this._requiredcheck(object);
            } else {
                object.setValueState("None");
                bCheck = true;
            }
        } else if (object.isA("sap.ui.richtexteditor.RichTextEditor")) {
            if (!!object.getValue().length) {
                bCheck = true;
            }
        } else if (object.isA("sap.m.MultiComboBox")) {
            if (!object.getSelectedKeys().length) {
                bCheck = this._requiredcheck(object);
            } else {
                object.setValueState("None");
                bCheck = true;
            }
        } else if (object.isA("sap.m.RadioButtonGroup")) {
            if (object.getSelectedIndex() === 0 || object.getSelectedIndex() === 1) {
                object.setValueState("None");
                bCheck = true;
            } else {
                bCheck = this._requiredcheck(object);
            }
        }
        else {
            bCheck = true;
        }

        return bCheck;
    };

    // fieldGroupId를 기반으로 필드 초기화
    Modules.globalClear = function (fieldGroupId, _this) {
        let that = this;
        let aGrouparray = fieldGroupId.split(",");
        for (const oGroup of aGrouparray) {
            _this.getView().getControlsByFieldGroupId(oGroup).forEach(function (object) {
                that.fieldClear(object);
            })
        }
    };

    // 각 필드의 초기화
    Modules.fieldClear = function (object) {
        if (object.isA("sap.m.MultiInput")) {
            object.removeAllTokens();
            object.setValue(null);
            object.setValueState("None");
        } else if (object.isA(["sap.m.Input", "sap.m.DatePicker", "sap.m.TimePicker", "sap.m.TextArea"])) {
            if (object.isA("sap.m.DatePicker")) {
                object.setMaxDate(null);
                object.setMinDate(null);
            }
            object.setValue(null);
            object.setValueState("None");
        } else if (object.isA("sap.m.Select")) {
            object.setSelectedKey(null);
            object.setValueState("None");
        } else if (object.isA("sap.ui.richtexteditor.RichTextEditor")) {
            object.setValue(null);
        } else if (object.isA("sap.m.upload.UploadSet")) {
            object.removeAllItems();
            object.setUploadEnabled(true);
        } else if (object.isA("sap.m.CheckBox")) {
            object.setSelected(false);
        } else if (object.isA("sap.m.ComboBox")) {
            object.setValue(null);
            object.setValueState("None");
            object.setSelectedKey(null);
        } else if (object.isA("sap.m.MultiComboBox")) {
            object.removeAllSelectedItems();
            object.setValueState("None");
        } else if (object.isA("sap.ui.unified.FileUploader")) {
            object.clear();
            object.setValue(null);
            object.setValueState("None");
        }
    };

    //home ui
    Modules.cardSetting = function (card) {
        let oWidgetJson = {
            id: card.ID,
            type: "sap.card",
            descriptor: {
                value: {
                    "sap.app": {
                        "id": "bix.card." + card.cardFolder,
                        "type": "card",
                        "title": card.name,
                        "applicationVersion": {
                            "version": "1.0.0"
                        },
                        "info": card.category,
                        "tags": {
                            "keywords": [
                                "card"
                            ]
                        },
                        "richText": card.richText,
                        "dataSources": {
                        "plService": {
                            "uri": "../../../odata/v4/pl_api/",
                            "type": "OData",
                            "settings": {
                            "odataVersion": "4.0"
                            }
                        },
                        "cmService": {
                            "uri": "../../../odata/v4/cm/",
                            "type": "OData",
                            "settings": {
                            "odataVersion": "4.0"
                            }
                        },
                        "sgaService": {
                            "uri": "../../../odata/v4/sga-api/",
                            "type": "OData",
                            "settings": {
                            "odataVersion": "4.0"
                            }
                        },
                        "publishService": {
                            "uri": "../../odata/v4/publish/",
                            "type": "OData",
                            "settings": {
                            "odataVersion": "4.0"
                            }
                        }
                        }
                    },
                    "sap.ui": {
                        "technology": "UI5"
                    },
                    "sap.ui5": {
                        "rootView": {
                            "viewName": "bix.card." + card.cardFolder + ".card",
                            "type": "XML",
                            "async": true,
                            "id": "app"
                        },
                        "dependencies": {
                            "minUI5Version": "1.38",
                            "libs": {
                                "sap.m": {},
                                "sap.ui.core": {}
                            }
                        },
                        "models": {
                            "i18n": {
                                "type": "sap.ui.model.resource.ResourceModel",
                                "settings": {
                                "bundleUrl": "../../bix/portal/i18n/i18n.properties",
                                "supportedLocales": [
                                    "ko",
                                    "en"
                                ],
                                "fallbackLocale": "ko"
                                }
                            },
                            "pl": {
                                "dataSource": "plService",
                                "preload": true,
                                "settings": {
                                "operationMode": "Server",
                                "autoExpandSelect": true,
                                "earlyRequests": true
                                }
                            },
                            "cm": {
                                "dataSource": "cmService",
                                "preload": true,
                                "settings": {
                                "operationMode": "Server",
                                "autoExpandSelect": true,
                                "earlyRequests": true
                                }
                            },
                            "sga": {
                                "dataSource": "sgaService",
                                "preload": true,
                                "settings": {
                                "operationMode": "Server",
                                "autoExpandSelect": true,
                                "earlyRequests": true
                                }
                                    },
                            "publish": {
                                "dataSource": "publishService",
                                "preload": true,
                                "settings": {
                                "operationMode": "Server",
                                "autoExpandSelect": true,
                                "earlyRequests": true
                                }
                            }
                        }
                    },
                    "sap.card": {
                        "type": "Component",
                        "header": {
                            "title": card.name
                        }
                    }
                }
            },
            descriptorResources: {
                baseUrl: "../",
                descriptorPath: card.cardComponent + "/" + card.cardFolder
            }
        }
        if (card.category === 'gallery') {
            oWidgetJson['descriptor']['value']['sap.app']['id'] = 'cardcomponent.photo';
            oWidgetJson['descriptor']['value']['sap.app']['title'] = card.name;;
            oWidgetJson['descriptor']['value']['sap.card']['header'] = null;
            oWidgetJson['descriptor']['value']['sap.app']['tags']['keywords'] = [];
            if (card.image.length > 0) {
                oWidgetJson['descriptor']['value']['sap.app']['tags']['keywords'].push(card.image[0].dmsFileId);
            }
            oWidgetJson['descriptor']['value']['sap.ui5']['rootView']['viewName'] = 'cardcomponent.photo.card';
            oWidgetJson['descriptorResources']['descriptorPath'] = 'cardcomponent/photo';
        }
        else if (card.category === 'banner') {
            oWidgetJson['descriptor']['value']['sap.app']['tags']['data'] = card;
            oWidgetJson['descriptor']['value']['sap.app']['id'] = 'cardcomponent.banner';
            oWidgetJson['descriptor']['value']['sap.app']['title'] = card.name;
            oWidgetJson['descriptor']['value']['sap.card']['header'] = null;
            oWidgetJson['descriptor']['value']['sap.app']['tags']['keywords'] = [];
            for (const cardImg of card.image) {
                oWidgetJson['descriptor']['value']['sap.app']['tags']['keywords'].push(cardImg.dmsFileId);
            }
            oWidgetJson['descriptor']['value']['sap.ui5']['rootView']['viewName'] = 'cardcomponent.banner.card';
            oWidgetJson['descriptorResources']['descriptorPath'] = 'cardcomponent/banner';
        }
        return oWidgetJson;
    };

    Modules.tileSetting = function (tile) {
        let oWidgetJson = {
            id: tile.seq,
            type: "sap.ushell.StaticAppLauncher",
            descriptor: {
                value: {
                    "sap.app": {
                        id: tile.menuSeq,
                        title: tile.name,
                        info: tile.uriPattern
                    },
                    "sap.ui": {
                        icons: {
                            icon: tile.iconSrc,
                        },
                    },
                    "sap.flp": {
                        type: "tile",
                        vizOptions: {
                            displayFormats: {
                                supported: [
                                    "standard",
                                    "standardWide",
                                    "flat",
                                    "flatWide",
                                    "compact",
                                ],
                                default: "standard",
                            },
                        },
                        target: {
                            semanticObject: "Action",
                            action: "ontest",
                        }
                    },
                }
            }
        }
        return oWidgetJson;
    };

    let oComponent
    Modules.init = function (component) {
        oComponent = component
    }

    //해쉬값을 통한 상단 , 사이드 탭 설정 고정
    Modules.setIconTab = function (oEvent) {
        const oData = oComponent.getData();
        const aHash = oEvent.getParameter("config")['path'].split(".").filter(Boolean).splice(1, 2);
        const sRoute = oEvent.getParameter("name");
        const oInfo = oData.filter(item => item.category === aHash[0] && item.code === aHash[1])

        let result = []
        if (oInfo.length < 1) {
            oData.forEach(parent => {
                if (parent.Child && parent.Child.length > 0) {
                    parent.Child.forEach(child => {
                        if (child.category === aHash[0] && child.code === aHash[1]) {
                            result.push(child);
                        }
                    })
                }
            })
        } else {
            result.push(oInfo[0])
        }
        const [id, parentId] = [result[0].ID, result[0].Parent_ID]

        EventBus.getInstance().publish("main", "routeHash", [id, parentId]);
    };

    /**
     * @param {String} sType 매출, 마진, 마진율,....percent(진척률)
     * @param {Number} iValue1 
     * @param {Number} iValue2 gap일경우
     * @param {String} tooltipType tooltip, targetTooltip
     * @returns 
     */
    Modules.valueFormat = function (sType, iValue1, iValue2, tooltipType) {
        // 값이 없을 때 return
        // infoLabel로 텍스트 커스텀할 경우 emptyIndicatroMode "–"표시용으로 tooltipType 응용
        if (!iValue1 && !iValue2 && tooltipType === "infoLabel") return "–";
        if (!iValue1 && !iValue2) return;

        // iValue2가 있을 때 iValue2 - iValue1
        let iNewValue = (iValue2 && !isNaN(iValue2)) ? (iValue1 - iValue2) : iValue1;
        let sAddText = "";
        if (tooltipType === "infoLabel") {
            // 양수일 시 텍스트에 + 추가
            if (iNewValue > 0) {
                sAddText = "+ ";
            }
            // 기호 표시하기 위해 절대값 처리
            iNewValue = Math.abs(iNewValue);
        }
         if( sType === "off-percent"){
            iNewValue = Math.abs(iNewValue)
            var oNumberFormat = NumberFormat.getFloatInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
                decimals: 2,
            });
            return sAddText + oNumberFormat.format(iNewValue) + "%";
        } else if (sType === "chartpercentage") {
            iNewValue = Math.abs(iNewValue)
            var oNumberFormat = NumberFormat.getIntegerInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
                decimals: 0,
            });
            return oNumberFormat.format(iNewValue) + '%';
        } else if (sType === "percentage") {
            iNewValue = Math.abs(iNewValue)
            var oNumberFormat = NumberFormat.getFloatInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
                decimals: 2,
            });
            return oNumberFormat.format(iNewValue) + '%';
        } else if (sType === "billion") {
            var oNumberFormat = NumberFormat.getFloatInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
                decimals: 0,
            });
            return oNumberFormat.format(iNewValue);
        } else if (sType === "delExpense" ) {
            var oNumberFormat = NumberFormat.getFloatInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
            });
            return oNumberFormat.format(Number(iNewValue));
        } else if (sType === "BR") {
            if (!iNewValue) {
                return '0%'
            }
            if (tooltipType === "tooltip" || tooltipType === "targetTooltip") {
                var oNumberFormat = NumberFormat.getPercentInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3
                });
                if ((0 < iNewValue && iNewValue < 0.0001) || (-0.0001 < iNewValue && iNewValue < 0)) {
                    iNewValue = iNewValue.toPrecision(1)
                    return oNumberFormat.format(iNewValue);
                }
                iNewValue = Math.floor(iNewValue * 1000000) / 1000000

                return oNumberFormat.format(iNewValue);
            } else {
                if (0 < iNewValue && iNewValue < 0.0001) {
                    iNewValue = 0.0001
                }
                if (-0.0001 < iNewValue && iNewValue < 0) {
                    iNewValue = -0.0001
                }
                var oNumberFormat = NumberFormat.getPercentInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                    decimals: 1,
                });
                return sAddText + oNumberFormat.format(iNewValue);
            }
        } else if (sType === "마진율" || sType === "영업이익률" || sType === "percent") {
            if (!iNewValue) {
                return '0%'
            }
            if (tooltipType === "tooltip" || tooltipType === "targetTooltip") {
                var oNumberFormat = NumberFormat.getPercentInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3
                });
                if ((0 < iNewValue && iNewValue < 0.0001) || (-0.0001 < iNewValue && iNewValue < 0)) {
                    iNewValue = iNewValue.toPrecision(2)
                    return oNumberFormat.format(iNewValue);
                }
                iNewValue = Math.floor(iNewValue * 1000000) / 1000000

                return oNumberFormat.format(iNewValue);
            } else {
                if (0 < iNewValue && iNewValue < 0.0001) {
                    iNewValue = 0.0001
                }
                if (-0.0001 < iNewValue && iNewValue < 0) {
                    iNewValue = -0.0001
                }
                var oNumberFormat = NumberFormat.getPercentInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                    decimals: 2,
                });
                return sAddText + oNumberFormat.format(iNewValue);
            }
        } else if (sType === "RoHC") {
            if (tooltipType === 'tooltip') {
                if ((0 < iNewValue && iNewValue < 0.01) || (-0.01 < iNewValue && iNewValue < 0)) {
                    return iNewValue.toPrecision(2)
                }
                iNewValue = Math.floor(iNewValue * 10000) / 10000
                var oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                });
                return oNumberFormat.format(iNewValue);
            } else {
                if (0 < iNewValue && iNewValue < 0.01) {
                    iNewValue = 0.01
                }
                if (-0.01 < iNewValue && iNewValue < 0) {
                    iNewValue = -0.01
                }
                var oNumberFormat = NumberFormat.getFloatInstance({
                    groupingEnabled: true,
                    groupingSeparator: ',',
                    groupingSize: 3,
                    decimals: 2,
                });
                return sAddText + oNumberFormat.format(iNewValue);
            }
        } else if(sType === "MM") {
            var oNumberFormat = NumberFormat.getIntegerInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
                decimals: 1,
            });
            return sAddText + oNumberFormat.format(iNewValue);
        } else if (sType === "건수") {
            var oNumberFormat = NumberFormat.getIntegerInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
            });
            return sAddText + oNumberFormat.format(iNewValue);
        } else if (tooltipType === "tooltip") {
            var oNumberFormat = NumberFormat.getIntegerInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
            });
            return oNumberFormat.format(iNewValue);
        } else if (tooltipType === "targetTooltip") {
            var oNumberFormat = NumberFormat.getIntegerInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
            });

            return oNumberFormat.format(iNewValue * 100000000);
        } else if (tooltipType === "target") {
            var oNumberFormat = NumberFormat.getIntegerInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
            });
            return oNumberFormat.format(iNewValue);
        } else {
            if (0 < iNewValue && iNewValue < 100000000) {
                iNewValue = 100000000
            }
            if (-100000000 < iNewValue && iNewValue < 0) {
                iNewValue = -100000000
            }
            var oNumberFormat = NumberFormat.getFloatInstance({
                groupingEnabled: true,
                groupingSeparator: ',',
                groupingSize: 3,
                decimals: 0
            });            
            return sAddText + oNumberFormat.format(iNewValue / 100000000);
        }
    };

    // 커스텀한 InfoLabel 색상 및 icon 포맷팅 (적용컬럼 : GAP)
    Modules.infoLabelFormat = function (iValue1, iValue2, sType) {
        if (!iValue1 && !iValue2 && sType === "icon") return "";
        if (!iValue1 && !iValue2) return 1;

        let iNewValue = (iValue2 && !isNaN(iValue2)) ? (iValue1 - iValue2) : iValue1;

        if (sType === "icon") {
            // 음수 일시 빨강색 삼각형 표시
            if (iNewValue < 0) {
                return "sap-icon://up";
            } else {
                return "";
            }
        } else {
            // colorScheme => 양수 : 8, 음수: 2, 0: 1
            if (iNewValue === 0) {
                return 1
            } else if (iNewValue > 0) {
                return 8
            } else {
                return 2
            }
        }
    }

    /**
     * 현재 URL을 기준으로 해시 배열을 반환
     * @returns {Array}
     */
    Modules.getHashArray = function () {
        // HashChanger의 getHash 메소드가 이전 URL 해시를 불러오는 경우가 있어서 보류
        // let sCurrHash = HashChanger.getInstance().getHash();
        let sCurrHash = location.hash;
        // let aHash = sCurrHash.split("#")[1]?.split("/");
        let aHash = sCurrHash.split("#")[2]?.split("/");
        if (aHash.length > 0) {
            aHash.shift();
        }

        return aHash;
    };

    // 테이블인 경우 해당 테이블의 객체 ex) this.byId(tableID)
    // 카드인 경우 해당 카드의 객체
    Modules.displayStatus = function (oApplyContent, sStatus, oThis) {
        // let sCallStatus = oResult["status"]; // rejected or fulfilled
        if (oApplyContent.isA("sap.ui.table.Table")) {
            if (sStatus.startsWith("2")) {
                if (sStatus === "204") {
                    oApplyContent.setNoData("데이터가 없습니다")
                } else {
                    oApplyContent.setNoData(` `)
                }
            } else {
                oApplyContent.setNoData(`${sStatus} ERROR\n 관리자에게 문의해 주세요`)
                oThis.setBusy(false);
                return false
            }
            return true
        } else if (oApplyContent.isA("sap.ui.integration.widgets.Card")) {
            if (sStatus.startsWith("2")) {
                if (sStatus === "204") {
                    if (oThis.isA("sap.m.Panel") || oThis.isA("sap.ui.layout.form.SimpleForm")) {
                        oThis.addContent(new sap.m.Text({
                            text: "데이터가 없습니다",
                            textAlign: "Center",
                        }).addStyleClass("custom-card-status"))
                    } else {
                        oThis.addItem(new sap.m.Text({
                            text: "데이터가 없습니다",
                            textAlign: "Center",
                        }).addStyleClass("custom-card-status"))
                    }
                }
            } else {
                if (oThis.isA("sap.m.Panel") || oThis.isA("sap.ui.layout.form.SimpleForm")) {
                    oThis.addContent(new sap.m.Text({
                        text: `${sStatus} ERROR\n 관리자에게 문의해 주세요`,
                        textAlign: "Center",
                    }).addStyleClass("custom-card-status"))
                } else {
                    oThis.addItem(new sap.m.Text({
                        text: `${sStatus} ERROR\n 관리자에게 문의해 주세요`,
                        textAlign: "Center",
                    }).addStyleClass("custom-card-status"))
                }
                oThis.setBusy(false);
                return false;
            }
            return true;
        }
    };

    // 테이블인 경우 해당 테이블의 객체 ex) this.byId(tableID)
    // 카드인 경우 해당 카드의 객체
    Modules.displayStatusForError = function (oApplyContent, oErr, oThis) {
        if (!oApplyContent || !oThis) return;
        let aStatusCode = Modules._findValueByKey(oErr, "status")
        let sErroMessage = aStatusCode.length > 0 ? aStatusCode[0] + " Error" : "Code Error";


        if (oApplyContent.isA("sap.ui.table.Table")) {
            oApplyContent.setNoData(`${sErroMessage}\n 관리자에게 문의해 주세요`)
            oThis.setBusy(false);
        } else if (oApplyContent.isA("sap.ui.integration.widgets.Card")) {
            Modules.resetByChart(oApplyContent, oThis);
            if (oThis.isA("sap.m.Panel") || oThis.isA("sap.ui.layout.form.SimpleForm")) {
                oThis.addContent(new sap.m.Text({
                    text: `${sErroMessage}\n 관리자에게 문의해 주세요`,
                    textAlign: "Center",
                }).addStyleClass("custom-card-status"))
            } else {
                oThis.addItem(new sap.m.Text({
                    text: `${sErroMessage}\n 관리자에게 문의해 주세요`,
                    textAlign: "Center",
                }).addStyleClass("custom-card-status"))
            }
            oThis.setBusy(false);
        }
    };

    Modules._findValueByKey = function (oObject, sKey) {
        let aResult = [];

        function search(oObj) {
            if (Array.isArray(oObj)) {
                oObj.forEach(search);
            } else if (oObj != null && typeof oObj === "object") {
                for (const key in oObj) {
                    if (key === sKey) {
                        aResult.push(oObj[key])
                    }
                    search(oObj[key])
                }
            }
        }

        search(oObject);
        return aResult;
    };

    // 차트카드 상태초기화
    // 정상통신시 빈값/에러메세지 초기화
    Modules.resetByChart = function (oApplyContent, oThis) {
        if (oApplyContent.isA("sap.ui.integration.widgets.Card")) {
            if (oThis.isA("sap.m.Panel") || oThis.isA("sap.ui.layout.form.SimpleForm")) {
                let aErrBox = oThis.getContent().filter(oCt => oCt.hasStyleClass("custom-card-status"));
                aErrBox.forEach((oEBox) => {
                    oEBox.destroy();
                })
            } else {
                let aErrBox = oThis.getItems().filter(oCt => oCt.hasStyleClass("custom-card-status"));
                aErrBox.forEach((oEBox) => {
                    oEBox.destroy();
                })
            }
        } else {
            MessageToast.show("Card 컨트롤이 아닙니다")
        }
    };

    // 카드 빈값처리
    // 카드는 기본적으로 Chart.js을 사용해서 빈데이터시 0인채로 반영예정
    // 해당 함수는 예외적으로 Chart.js을 사용하지않는 카드의 차트카드의 경우 데이터없음 표시를 위함
    Modules.displayEmptyByChart = function (oApplyContent, oData, oThis) {
        if (oApplyContent.isA("sap.ui.integration.widgets.Card")) {
            Modules.resetByChart(oApplyContent, oThis);
            if (oData.length <= 0) {
                if (oThis.isA("sap.m.Panel") || oThis.isA("sap.ui.layout.form.SimpleForm")) {
                    oThis.addContent(new sap.m.Text({
                        text: `데이터가 없습니다`,
                        textAlign: "Center",
                    }).addStyleClass("custom-card-status"))
                } else {
                    oThis.addItem(new sap.m.Text({
                        text: `데이터가 없습니다`,
                        textAlign: "Center",
                    }).addStyleClass("custom-card-status"))
                }
            }
        } else {
            MessageToast.show("Card 컨트롤이 아닙니다")
        }
    };

    // 200, 204 로만 구분
    // oData = 해당 데이터
    // 현재는 테이블에만 적용 
    Modules.displayStatusForEmpty = function (oApplyContent, oData, oThis) {
        // let sCallStatus = oResult["status"]; // rejected or fulfilled
        if (oApplyContent.isA("sap.ui.table.Table")) {
            if (oData.length <= 0) {
                oApplyContent.setNoData("데이터가 없습니다")
            } else {
                oApplyContent.setNoData(` `)
            }
        } else if (oApplyContent.isA("sap.ui.integration.widgets.Card")) {
            if (oThis.isA("sap.m.Panel") || oThis.isA("sap.ui.layout.form.SimpleForm")) {
                let aContent = oThis.getContent();
                aContent.forEach((oContent) => {
                    if (oContent.hasStyleClass("custom-card-status")) {
                        oThis.removeContent(oContent);
                    }
                })
            } else {
                let aItems = oThis.getItems();
                aItems.forEach((oItem) => {
                    if (oItem.hasStyleClass("custom-card-status")) {
                        oThis.removeItem(oItem);
                    }
                })
            }
            if (oData.length <= 0) {
                if (oThis.isA("sap.m.Panel") || oThis.isA("sap.ui.layout.form.SimpleForm")) {
                    oThis.addContent(new sap.m.Text({
                        text: "데이터가 없습니다",
                        textAlign: "Center",
                    }).addStyleClass("custom-card-status"))
                } else {
                    oThis.addItem(new sap.m.Text({
                        text: "데이터가 없습니다",
                        textAlign: "Center",
                    }).addStyleClass("custom-card-status"))
                }
            }
        }
    };

    // AI 팝업 띄우기 확인
    // oData 는 객체형태로 각 행의 데이터
    // bAllCheck : true, aCheckCol => 전체검사에서 빼야할 key
    // bAllCheck : false, aCheckCol => 확인해야할 key 
    Modules.checkAiPopupDisplay = function (oData, aCheckCol = [], bAllCheck) {
        let bResult = true;
        if (!bAllCheck && aCheckCol.every(oCheckCol => oData[oCheckCol] === 0 || oData[oCheckCol] === null || oData[oCheckCol] === undefined)) {
            bResult = !bResult
        } else if (bAllCheck) {
            let aCheckKeys = Object.keys(oData).filter((sKey) => !aCheckCol.includes(sKey));
            if (aCheckKeys.every((oCheckCol) => oData[oCheckCol] === 0 || oData[oCheckCol] === null || oData[oCheckCol] === undefined)) {
                bResult = !bResult
            }
        }

        // if (!bResult) {
        //     MessageToast.show("세부 데이터가 없습니다")
        // }
        return bResult;
    };

    /* TableMerge 수정 250701 */
    Modules.setTableMergeWithAltColor = function (oTable, oModel, bHorizonFlag) {
        oTable.attachEventOnce("rowsUpdated", () => {
            setTimeout(() => {
                this.performCellMergeWithAltColor(oTable, oModel, bHorizonFlag);
            }, 0);
        });
    };

    /* TableMerge 수정 250701 */
    Modules.performCellMergeWithAltColor = function (oTable, oModel, bHorizonFlag) {
        const aVisibleRows = oTable.getRows(); // 현재 화면에 보이는 행들을 가져온다.

        const oMergeColumns = [];

        // customData에서 mergeKey로 지정한 목록을 찾는다.
        // 2~3단 merge도 있을 수 있기 때문에, forEach로 전체를 뒤져야 한다.
        // 현재 보여지는 테이블 컬럼 기준으로 설정
        oTable.getColumns().filter(oCol => oCol.getVisible()).forEach((oColumn, i) => {
            const oCustomData = oColumn.getCustomData().find(data => data.getKey() === "mergeKey");
            if (oCustomData) {
                oMergeColumns.push({
                    mergeKey: oCustomData.getValue(),
                    columnIndex: i,
                    previousValue: null,
                    previousCell: null,
                    previousValueInRow: null,
                    previousCellInRow: null
                });
            }
        });

        if (oMergeColumns.length < 1) {
            return; // merge할 column이 없으면 끝.
        }

        let bAltRow = true; // 색상 변경을 위한 Switch

        aVisibleRows.forEach((oRow, i) => {
            var oContext
            if (oModel) {
                oContext = oRow.getBindingContext(oModel);
            } else {
                oContext = oRow.getBindingContext();
            }

            if (!oContext) {
                return; // Context가 빈(데이터가 없는) 행은 건너뛴다.
            }

            // 전체 Context 중에 몇 번째 index인지
            let iContextIndex = oTable.getBinding("rows").getContexts().indexOf(oContext);
            // let 

            oMergeColumns.forEach((mergeCol, j) => {
                const sCurrentValue = oContext.getProperty(mergeCol.mergeKey);
                const oCurrentCell = oRow.getCells()[mergeCol.columnIndex];
                if (bHorizonFlag && oMergeColumns[j+1]) {
                    oMergeColumns[j+1].previousValueInRow = sCurrentValue;
                    oMergeColumns[j+1].previousCellInRow = oCurrentCell;
                }
                /**
                 * mergedCell : 문자 제거 - display : none
                 * mergedContainer : 라인 제거 - border-bottom : none
                 */
                // 행이 무조건 재사용되므로 이전 스타일은 항상 초기화한다.
                oCurrentCell.removeStyleClass("mergedCell");
                if (mergeCol.previousCell) { // 0번 row는 null이므로...
                    mergeCol.previousCell.removeStyleClass("mergedContainer");
                }
                if (mergeCol.previousCellInRow) {
                    mergeCol.previousCellInRow.removeStyleClass("mergedInRow");
                }

                if (i > 0 && sCurrentValue === mergeCol.previousValue) {
                    // 이전 행과 값이 같으면 mergedCell 적용
                    oCurrentCell.addStyleClass("mergedCell");
                    // border-bottom(top이 아니다!)을 없애야 하므로...미리 저장해둔 "직전" Cell을 찾아서 스타일 클래스"만" 적용
                    // <td>를 찾아서 적용해야 한다. Cell은 <span>에 적용되므로 css에서 has()를 통해 찾을 예정이라, 클래스는 실제론 없고 flag로만 사용한다.
                    mergeCol.previousCell.addStyleClass("mergedContainer");
                } else {
                    // 값이 다르거나 첫 번째 행이면 merge 하지 않는다.
                    mergeCol.previousValue = sCurrentValue;
                    // 값이 다른 첫 번째 행이면 색상을 바꿔야 하는데, 색상은 0번 컬럼의 merge을 기준으로 toggle 한다.
                    if (j === 0) {
                        bAltRow = !bAltRow;
                    }
                }

                if (bHorizonFlag && j > 0 && sCurrentValue === mergeCol.previousValueInRow) {
                    oCurrentCell.addStyleClass("mergedCell");
                    mergeCol.previousCellInRow.addStyleClass("mergedInRow");
                }

                // 항상 직전 Cell을 저장해둔다...직전 Cell에 style을 적용해야 하므로.
                mergeCol.previousCell = oCurrentCell;
            });

            // Row(<td>)도 항상 재사용되므로, 초기화를 일단 시키고 toggle에 따라 색상 Style을 적용한다.
            oRow.removeStyleClass("altColor");

            if (bAltRow) {
                oRow.addStyleClass("altColor");
            }
        });
    };

    //테이블 pdf로 추출 다운로드
    Modules.pdfTableDownload = async function (oTable, pdfName, dom) {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF("portrait", "mm", "a4");


        //글씨체 등록
        pdf.addFileToVFS(
            window.NanumGothicLightFontData.name,
            window.NanumGothicLightFontData.data,
        );
        pdf.addFont(window.NanumGothicLightFontData.name, "NanumGothicLight", "normal");
        pdf.setFont("NanumGothicLight");

        //pdf내에서 object 위치 Y값 설정
        let currentY = 25;

        //header span값을 포함한 값 추출
        const head = this.extractTableHeader(oTable);

        //body 값 추출
        const oBinding = oTable.getBinding("rows");
        const aColumns = oTable.getColumns();
        const aContexts = oBinding.getContexts(0, oBinding.getLength());
        const aData = aContexts.map(ctx => {
            const rowData = ctx.getObject();
            return aColumns.map(col => {
                const oTemplate = col.getTemplate();
                const sPath = oTemplate?.getBindingPath("text") || oTemplate?.getBindingPath("value");
                return sPath ? rowData[sPath] ?? "" : "";
            })
        });


        //autoTable jspdf를 이용하여 table 생성
        pdf.autoTable({
            head: head,
            body: aData,
            startY: currentY,
            styles: {
                font: "NanumGothicLight",
                fontSize: 10
            }
        });

        //하단에 추가할 dom이 있는 경우 
        if (dom) {
            //위의 테이블의 길이에 +10
            const nextY = pdf.lastAutoTable.finalY + 10;
            const canvas = await html2canvas(dom);
            const imgData = canvas.toDataURL("image/png");
            const imgWidth = pdf.internal.pageSize.getWidth();
            const imgHeight = canvas.height * imgWidth / canvas.width;

            pdf.addImage(imgData, "PNG", 0, nextY, imgWidth, imgHeight);

        }


        //pdf 입력받은 이름으로 저장
        pdf.save(pdfName + ".pdf");

    };

    //Header 추출 및 colspan 체크 가로병합만 체크
    Modules.extractTableHeader = function (oTable) {
        const aColumns = oTable.getColumns();
        const headerRow = [];

        aColumns.forEach((oCol, colIndex) => {

            //header 에서 span 추출
            const span = oCol.getHeaderSpan();
            //기본값인 경우에는 undefined 인 경우 1 
            const nColspan = typeof span === "number" ? span : 1;

            //멀티헤더 값을 가져옴 , 단일헤더는 안됨
            const oMultiLabels = oCol.getMultiLabels?.() || [];

            //단일헤더인지 확인 후 단일헤더인경우 getLabel로 추출
            const aLabels = oMultiLabels.length > 0 ? oMultiLabels : [oCol.getLabel?.()].filter(Boolean);

            aLabels.forEach((oLabel, rowIndex) => {
                const text = oLabel.getText?.() || "";
                //다음 행 없는 경우 행 추가
                if (!headerRow[rowIndex]) {
                    headerRow[rowIndex] = [];
                }

                const row = headerRow[rowIndex];
                const last = row[row.length - 1];

                //이전 내용과 같은경우 병합카운트 추가
                if (last && last.content === text) {
                    last.colSpan += nColspan;
                } else { //다를시 headerRow에 push
                    headerRow[rowIndex].push({
                        colSpan: nColspan,
                        content: text,
                        styles: {
                            lineColor: [0, 0, 0],
                            lineWidth: 0.2
                        }
                    });
                }
            });
        })
        return headerRow;
    };

    //row data excel download
    Modules.rowExcelDownload = async function (aData, sFilename) {
        const workbook = new ExcelJS.Workbook();
        let i = 1
        const aColName = [
            { key: 'company', header: '본사/자회사', sort: i++, width: 12, align: 'right' },
            { key: 'actual_yn', header: '확보/미확보', sort: i++, width: 12, align: 'right' },
            { key: 'type', header: '범주', sort: i++, width: 12, align: 'right' },
            { key: 'year', header: '회계연도', sort: i++, width: 12, align: 'right' },
            { key: 'month', header: '마감월', sort: i++, width: 11, align: 'right' },
            { key: 'prj_no', header: '수행계획코드', sort: i++, width: 22, align: 'left' },
            { key: 'seq', header: 'SEQ', sort: i++, width: 8, align: 'center' },
            { key: 'src_type', header: '데이터 구분', sort: i++, width: 15, align: 'center' },
            { key: 'prj_nm', header: '프로젝트명', sort: i++, width: 60, align: 'left' },
            { key: 'biz_opp_nm', header: '사업기회명', sort: i++, width: 50 },
            { key: 'biz_opp_no', header: '사업기회번호', sort: i++, width: 18, align: 'right' },
            { key: 'deal_stage_chg_dt', header: 'Deal Stage 변경일', sort: i++, width: 20, align: 'right' },
            { key: 'expected_contract_date', header: '예상계약일', sort: i++, width: 28, align: 'right' },
            { key: 'prj_prfm_str_dt', header: '수행 시작일', sort: i++, width: 18, align: 'right' },
            { key: 'prj_prfm_end_dt', header: '수행 종료일', sort: i++, width: 18, align: 'right' },
            { key: 'cstco_nm', header: '고객사', sort: i++, width: 46, align: 'left' },
            { key: 'cstco_cd', header: '고객코드', sort: i++, width: 14, align: 'right' },
            { key: 'biz_tp_account_nm', header: 'Account구분', sort: i++, width: 28, align: 'left' },
            { key: 'biz_tp_account_cd', header: 'Account구분코드', sort: i++, width: 21, align: 'left' },
            { key: 'if_source', header: '인터페이스 출처', sort: i++, width: 25, align: 'center' },
            { key: 'origin_ccorg_cd', header: '원본 조직 코드', sort: i++, width: 25, align: 'right' },
            { key: 'org_name', header: '조직', sort: i++, width: 25, align: 'left' },
            { key: 'ccorg_cd', header: '조직 코드', sort: i++, width: 25, align: 'right' },
            { key: 'org_no_info', header: '조직 누락', sort: i++, width: 20, align: 'center' },
            { key: 'rodr_ccorg_cd', header: '수주조직 코드', sort: i++, width: 25, align: 'right' },
            { key: 'sale_ccorg_cd', header: '매출조직 코드', sort: i++, width: 25, align: 'right' },
            { key: 'rodr_div_name', header: '수주부문', sort: i++, width: 25, align: 'left' },
            { key: 'rodr_div_ccorg_cd', header: '수주부문 코드', sort: i++, width: 18, align: 'right' },
            { key: 'rodr_hdqt_name', header: '수주본부', sort: i++, width: 25, align: 'left' },
            { key: 'rodr_hdqt_ccorg_cd', header: '수주본부 코드', sort: i++, width: 18, align: 'right' },
            { key: 'rodr_team_name', header: '수주팀', sort: i++, width: 27, align: 'left' },
            { key: 'rodr_team_ccorg_cd', header: '수주팀 코드', sort: i++, width: 18, align: 'right' },
            { key: 'div_name', header: '매출부문', sort: i++, width: 25, align: 'left' },
            { key: 'div_ccorg_cd', header: '매출부문 코드', sort: i++, width: 18, align: 'right' },
            { key: 'hdqt_name', header: '매출본부', sort: i++, width: 25, align: 'left' },
            { key: 'hdqt_ccorg_cd', header: '매출본부 코드', sort: i++, width: 18, align: 'right' },
            { key: 'team_name', header: '매출팀', sort: i++, width: 27, align: 'left' },
            { key: 'team_ccorg_cd', header: '매출팀 코드', sort: i++, width: 18, align: 'right' },
            { key: 'crov_div_yn', header: '신규/이월여부', sort: i++, width: 14, align: 'center' },
            { key: 'deal_stage_cd', header: 'Deal Stage', sort: i++, width: 17, align: 'left' },
            { key: 'ovse_biz_yn', header: '해외사업여부', sort: i++, width: 13, align: 'center' },
            { key: 'relsco_yn', header: '관계사여부', sort: i++, width: 11, align: 'center' },//
            { key: 'cnvg_biz_yn', header: '융복합사업여부', sort: i++, width: 15, align: 'center' },
            { key: 'quote_target_no', header: '견적대상번호', sort: i++, width: 18, align: 'left' },
            { key: 'quote_issue_no', header: '견적발행번호', sort: i++, width: 18, align: 'right' },
            { key: 'prj_tp_cd', header: '프로젝트 유형', sort: i++, width: 20, align: 'center' },
            { key: 'prj_tp_nm', header: '프로젝트 타입명', sort: i++, width: 22, align: 'left' },
            { key: 'si_os_div_cd', header: 'SI/OS구분', sort: i++, width: 14, align: 'center' },
            { key: 'itsm_div_yn', header: 'ISTM여부', sort: i++, width: 14, align: 'center' },
            { key: 'tech_nm', header: '적용기술', sort: i++, width: 35, align: 'left' },
            { key: 'brand_nm', header: '브랜드명', sort: i++, width: 31, align: 'left' },
            { key: 'dgtr_task_cd', header: 'DT과제코드', sort: i++, width: 15, align: 'left' },
            { key: 'dgtr_task_nm', header: 'DT과제명', sort: i++, width: 24, align: 'left' },
            { key: 'bd_n1_cd', header: '매출BD1', sort: i++, width: 16, align: 'left' },
            { key: 'bd_n2_cd', header: '매출BD2', sort: i++, width: 16, align: 'left' },
            { key: 'bd_n3_cd', header: '매출BD3', sort: i++, width: 16, align: 'left' },
            { key: 'bd_n4_cd', header: '매출BD4', sort: i++, width: 16, align: 'left' },
            { key: 'bd_n5_cd', header: '매출BD5', sort: i++, width: 16, align: 'left' },
            { key: 'bd_n6_cd', header: '매출BD6', sort: i++, width: 16, align: 'left' },
            { key: 'org_div_name', header: '부문명', sort: i++, width: 25, align: 'left' },
            { key: 'org_div_ccorg_cd', header: '부문 코드', sort: i++, width: 18, align: 'right' },
            { key: 'org_hdqt_name', header: '본부명', sort: i++, width: 25, align: 'left' },
            { key: 'org_hdqt_ccorg_cd', header: '본부 코드', sort: i++, width: 18, align: 'right' },
            { key: 'org_team_name', header: '팀명', sort: i++, width: 27, align: 'left' },
            { key: 'org_team_ccorg_cd', header: '팀 코드', sort: i++, width: 18, align: 'right' },
            { key: 'gl_account', header: '계정코드', sort: i++, width: 28, align: 'left' },
            { key: 'gl_name', header: '계정명', sort: i++, width: 28, align: 'left' },
            { key: 'commitment_item', header: '중계정코드', sort: i++, width: 28, align: 'left' },
            { key: 'comm_name', header: '중계정명', sort: i++, width: 28, align: 'left' },
            { key: 'rodr_m1_amt', header: '수주 1월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_m2_amt', header: '수주 2월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_m3_amt', header: '수주 3월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_m4_amt', header: '수주 4월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_m5_amt', header: '수주 5월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_m6_amt', header: '수주 6월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_m7_amt', header: '수주 7월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_m8_amt', header: '수주 8월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_m9_amt', header: '수주 9월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_m10_amt', header: '수주 10월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_m11_amt', header: '수주 11월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_m12_amt', header: '수주 12월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_q12_amt', header: '수주 1Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_q12_amt', header: '수주 2Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_q12_amt', header: '수주 3Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_q12_amt', header: '수주 4Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'rodr_year_amt', header: '연간 수주금액', sort: i++, width: 18, align: 'right', number: true },
            { key: 'sale_m1_amt', header: '매출 1월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_m2_amt', header: '매출 2월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_m3_amt', header: '매출 3월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_m4_amt', header: '매출 4월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_m5_amt', header: '매출 5월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_m6_amt', header: '매출 6월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_m7_amt', header: '매출 7월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_m8_amt', header: '매출 8월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_m9_amt', header: '매출 9월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_m10_amt', header: '매출 10월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_m11_amt', header: '매출 11월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_m12_amt', header: '매출 12월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_q1_amt', header: '매출 1Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_q2_amt', header: '매출 2Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_q3_amt', header: '매출 3Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_q4_amt', header: '매출 4Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'sale_year_amt', header: '연간 매출금액', sort: i++, width: 18, align: 'right', number: true },
            { key: 'prj_prfm_m1_amt', header: '수행금액 1월', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_m2_amt', header: '수행금액 2월', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_m3_amt', header: '수행금액 3월', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_m4_amt', header: '수행금액 4월', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_m5_amt', header: '수행금액 5월', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_m6_amt', header: '수행금액 6월', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_m7_amt', header: '수행금액 7월', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_m8_amt', header: '수행금액 8월', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_m9_amt', header: '수행금액 9월', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_m10_amt', header: '수행금액 10월', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_m11_amt', header: '수행금액 11월', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_m12_amt', header: '수행금액 12월', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_q1_amt', header: '수행금액 1Q', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_q2_amt', header: '수행금액 2Q', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_q3_amt', header: '수행금액 3Q', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_q4_amt', header: '수행금액 4Q', sort: i++, width: 22, align: 'right', number: true },
            { key: 'prj_prfm_year_amt', header: '연간 수행금액', sort: i++, width: 18, align: 'right', number: true },
            { key: 'margin_m1_amt', header: '마진금액 1월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_m2_amt', header: '마진금액 2월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_m3_amt', header: '마진금액 3월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_m4_amt', header: '마진금액 4월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_m5_amt', header: '마진금액 5월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_m6_amt', header: '마진금액 6월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_m7_amt', header: '마진금액 7월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_m8_amt', header: '마진금액 8월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_m9_amt', header: '마진금액 9월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_m10_amt', header: '마진금액 10월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_m11_amt', header: '마진금액 11월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_m12_amt', header: '마진금액 12월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_q1_amt', header: '마진금액 1Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_q2_amt', header: '마진금액 2Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_q3_amt', header: '마진금액 3Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_q4_amt', header: '마진금액 4Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'margin_year_amt', header: '연간 마진금액', sort: i++, width: 18, align: 'right', number: true },
            { key: 'm1_amt', header: '1월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'm2_amt', header: '2월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'm3_amt', header: '3월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'm4_amt', header: '4월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'm5_amt', header: '5월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'm6_amt', header: '6월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'm7_amt', header: '7월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'm8_amt', header: '8월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'm9_amt', header: '9월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'm10_amt', header: '10월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'm11_amt', header: '11월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'm12_amt', header: '12월', sort: i++, width: 16, align: 'right', number: true },
            { key: 'q1_amt', header: '1Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'q2_amt', header: '2Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'q3_amt', header: '3Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'q4_amt', header: '4Q', sort: i++, width: 16, align: 'right', number: true },
            { key: 'h1_amt', header: '1H', sort: i++, width: 16, align: 'right', number: true },
            { key: 'h2_amt', header: '1H', sort: i++, width: 16, align: 'right', number: true },
            { key: 'year_amt', header: '연간', sort: i++, width: 16, align: 'right', number: true },
        ];

        let sSheetname = Object.keys(aData);
        sSheetname.forEach(data => {
            const worksheet = workbook.addWorksheet(data);

            let aColumns = [];
            let aCenter = [];
            let aLeft = [];
            let aNubmerKey = [];
            let aKeys = Object.keys(aData[data][0]);
            aKeys.forEach(data2 => {
                let oColData = aColName.find(data3 => data2 === data3.key);
                if (!!oColData) {
                    if (oColData.align === 'center') {
                        aCenter.push(oColData.key)
                    } else if (oColData.align === 'left') {
                        aLeft.push(oColData.key)
                    }

                    if (oColData.number) {
                        aNubmerKey.push(oColData.key)
                    }

                    let oTemp = {}
                    oTemp[`${data2}`] = oColData.key
                    aColumns.push(oColData);
                }
            })
            aColumns.sort((a, b) => a.sort - b.sort);
            let aFinalCol = aColumns.map(({ header, key, width }) => ({ header, key, width }))
            worksheet.columns = aFinalCol;
            worksheet.addRow(aFinalCol.map(col => col.key))
            worksheet.autoFilter = {
                from: { row: 1, column: 1 },
                to: { row: 1, column: aFinalCol.length }
            }
            let headerRow = worksheet.getRow(1);
            let multiHeaderRow = worksheet.getRow(2);
            const margin_rate_index = aFinalCol.findIndex(cell => cell.key === 'margin_rate') + 1
            const aCenterIndex = aFinalCol.reduce((acc, col, index) => {
                if (aCenter.includes(col.key)) {
                    acc.push(index + 1)
                }
                return acc
            }, [])
            const aLeftIndex = aFinalCol.reduce((acc, col, index) => {
                if (aLeft.includes(col.key)) {
                    acc.push(index + 1)
                }
                return acc
            }, [])


            headerRow.height = 33
            multiHeaderRow.height = 20
            headerRow.eachCell((cell) => {
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFF2CC' }
                };
                cell.alignment = {
                    horizontal: 'center',
                    wrapText: true,
                    vertical: 'middle'
                };
                cell.font = {
                    bold: true
                };
            });
            multiHeaderRow.eachCell((cell) => {
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFF2CC' }
                };
                cell.alignment = {
                    horizontal: 'center',
                    wrapText: true,
                    vertical: 'middle'
                };
                cell.border = {
                    bottom: { style: 'double' }
                }
            });

            // 데이터 설정
            for (let i = 0; i < aData[data].length; i++) {
                aNubmerKey.forEach(key => {
                    aData[data][i][key] = aData[data][i][key] === null ? aData[data][i][key] : Number(aData[data][i][key])
                })
                worksheet.addRow(aData[data][i]);
            }
            worksheet.eachRow((row, index) => {
                if (index > 2) {
                    row.eachCell((cell, cellIndex) => {
                        if (cellIndex === margin_rate_index) {
                            cell.numFmt = '#,##0.00'
                        } else {
                            cell.numFmt = '#,##0'
                        }

                        let sHorizontal = 'right'
                        if (aCenterIndex.includes(cellIndex)) {
                            sHorizontal = 'center'
                        } else if (aLeftIndex.includes(cellIndex)) {
                            sHorizontal = 'left'
                        }
                        cell.alignment = { horizontal: sHorizontal }
                    })
                }
            })

        })

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = sFilename;
        link.click();

        setTimeout(() => { URL.revokeObjectURL(url) }, 100);
    };

    Modules.setTableMerge = function (oTable, sModelId, maxColIndex, iLength, iColumnCount) {

        oTable.attachEventOnce("rowsUpdated", async  () => {
            //컬럼 사이즈 변경시 병합초기화 되지않게 방지
            oTable.attachEvent("columnResize",() => {
                setTimeout(async () => {
                    await oTable.rerender();
                    this.merge(oTable, sModelId, maxColIndex);
                }, 0);
            });
            //스크롤 이동시 병합
            oTable.attachFirstVisibleRowChanged(async () => {
                await oTable.rerender();
                this.merge(oTable, sModelId, maxColIndex);
            });

            //처음 한번 병합
            await oTable.rerender();
            this.merge(oTable, sModelId, maxColIndex);
        });


    };

    //가로 병합후 세로 병합 진행
    Modules.merge = function (oTable, sModelId, Index) {
        var aRows = oTable.getRows()

        //가로병합
        for (let rowIndex = 0; rowIndex < aRows.length; rowIndex++) {
            var iSkipcount = 0;
            let oRow = aRows[rowIndex];
            let oBindingContext = oRow.getBindingContext(sModelId);
            if (!oBindingContext) continue;
            for (let maxIndex = 0; maxIndex < Index; maxIndex++) {
                //iSkipcount 겹치는게 있는 경우 병합을 위해 cell 안의 값 제거
                if (iSkipcount > 0) {
                    const oCell = document.getElementById(`${oRow.getId()}-col${maxIndex}`);
                    oCell.remove();
                    iSkipcount--;
                } else {
                    const oCurrentCell = document.getElementById(`${oRow.getId()}-col${maxIndex}`);
                    if (!oCurrentCell || oCurrentCell.rowSpan > 1) continue;
                    const sCurrentText = oCurrentCell.innerText.trim();
                    var iColSpan = 1;

                    for (let j = maxIndex + 1; j < Index; j++) {
                        const oCompareCell = document.getElementById(`${oRow.getId()}-col${j}`);
                        if (!oCompareCell) break;
                        const sCompareText = oCompareCell.innerText.trim();
                        //비교되는 행의 값이 없는 경우도 병합
                        if (sCurrentText !== sCompareText && sCompareText !== "" && sCurrentText !== "") {
                            break;
                        }
                        iColSpan++
                    }
                    const oCell = document.getElementById(`${oRow.getId()}-col${maxIndex}`);
                    oCell.setAttribute("colspan", String(iColSpan));
                    iSkipcount = iColSpan - 1;
                }
            }
        }
        //세로병합
        for (let maxIndex = 0; maxIndex < Index; maxIndex++) {
            var iSkipcount = 0;
            for (let i = 0; i < aRows.length; i++) {
                let oRow = aRows[i];
                let oBindingContext = oRow.getBindingContext(sModelId);
                if (!oBindingContext) continue;
                if (iSkipcount > 0) {
                    const oCell = document.getElementById(`${oRow.getId()}-col${maxIndex}`);
                    oCell?.remove();
                    iSkipcount--;
                } else {
                    const oCurrentCell = document.getElementById(`${oRow.getId()}-col${maxIndex}`);
                    if (!oCurrentCell) continue;
                    const sCurrentText = oCurrentCell.innerText.trim();
                    const iCurrentColSpan = oCurrentCell.colSpan;

                    var iRowSpan = 1;
                    for (let j = i + 1; j < aRows.length; j++) {
                        let oCompareRow = aRows[j];
                        let oCompareContext = oCompareRow.getBindingContext(sModelId);
                        if (!oCompareContext) break;

                        const oCompareCell = document.getElementById(`${oCompareRow.getId()}-col${maxIndex}`);
                        if (!oCompareCell) break;
                        const sCompareText = oCompareCell.innerText.trim();
                        const iCompareColSpan = oCompareCell.colSpan;

                        if (sCurrentText !== sCompareText || iCompareColSpan !== iCurrentColSpan) {
                            break;
                        }
                        iRowSpan++

                    }
                    const oCell = document.getElementById(`${oRow.getId()}-col${maxIndex}`);
                    oCell.setAttribute("rowspan", String(iRowSpan));
                    iSkipcount = iRowSpan - 1;
                }
            }
        }
    };

    Modules.mergeHeader = function (oTable) {
        if (!oTable.getDomRef()) return;
        let iRowCnt = oTable.getDomRef().querySelectorAll(".sapUiTableColHdrCnt .sapUiTableCtrlScr .sapUiTableCtrl .sapUiTableRow").length;
        let aLabel = oTable.getColumns().filter(oCol => Array.isArray(oCol.getAggregation("multiLabels")) && oCol.getAggregation("multiLabels").length === 0)
        aLabel.forEach(oLabel => {
            oLabel.getDomRef().setAttribute("rowspan", iRowCnt);
            oLabel.getDomRef().classList.add("one-label");
        });
        let aEmptyLabel = oTable.getDomRef().querySelectorAll(".sapUiTableColHdrCnt .sapUiTableCtrl .sapUiTableCell:not(:has(.sapMLabel))");
        for (const oEmptyLabel of aEmptyLabel) {
            oEmptyLabel.remove();
        }
    };

    // 데이터행 양수/음수 구분색 부여
    Modules.setTableCellClass = function (oTable) {
        let aCells = oTable.getDomRef().querySelectorAll(".sapUiTableCCnt .sapUiTableCtrlScr .sapMText.status-color")
        for (const oCell of aCells) {
            let oText = oCell.textContent;
            if (typeof oText === "string" && oText !== "" && isFinite(Number(oText.replace(/,/g, '')))) {
                if (Number(oText.replace(/,/g, '')) > 0) {
                    oCell.classList.add("positive")
                } else if (Number(oText.replace(/,/g, '')) < 0) {
                    oCell.classList.add("negative")
                }
            }
        }
    };

    // alternate color 적용
    Modules.setMergeTableAlternateColor = function (oTable, aRowMergeInfo) {
        let aDataRow = Array.from(oTable.getDomRef().querySelectorAll(".sapUiTableCCnt .sapUiTableCtrlScr .sapUiTableRow"));
        let aFixedDataRow = Array.from(oTable.getDomRef().querySelectorAll(".sapUiTableCCnt .sapUiTableCtrlScrFixed .sapUiTableRow"));

        aFixedDataRow.forEach((oFixedRow) => oFixedRow.classList.remove("row-alternate-color"))
        aDataRow.forEach((oDataRow) => oDataRow.classList.remove("row-alternate-color"))
        if (aRowMergeInfo) {
            for (let i = 0; i < aRowMergeInfo.length; i++) {
                if (aRowMergeInfo[i]["alternate"]) {
                    aFixedDataRow[i].classList.add("row-alternate-color");
                    aDataRow[i].classList.add("row-alternate-color")
                }
            }
        }
    };

    // 셀병합 테이블 테이블 호버 이벤트
    Modules.setMergeTableHover = function (oTable, aRowMergeInfo) {
        let oTableContent = oTable.getDomRef().querySelector(".sapUiTableCCnt");
        let aDataRow = Array.from(oTable.getDomRef().querySelectorAll(".sapUiTableCCnt .sapUiTableCtrlScr .sapUiTableRow"));
        let aFixedDataRow = Array.from(oTable.getDomRef().querySelectorAll(".sapUiTableCCnt .sapUiTableCtrlScrFixed .sapUiTableRow"));
        let aFixedDataCell = Array.from(oTable.getDomRef().querySelectorAll(".sapUiTableCCnt .sapUiTableCtrlScrFixed .sapUiTableRow .sapUiTableCell"));



        oTableContent.addEventListener("mouseleave", () => {
            aFixedDataCell.forEach(oCell => oCell.classList.remove("row-hover-highlight"));
        });
        if (aRowMergeInfo) {
            for (let i = 0; i < aRowMergeInfo.length; i++) {
                aFixedDataRow[i].addEventListener("mouseenter", () => {
                    aFixedDataCell.forEach(oCell => oCell.classList.remove("row-hover-highlight"));
                    for (let j = 0; j < Object.keys(aRowMergeInfo[i]).length - 1; j++) {
                        aRowMergeInfo[i]["merge_" + j].classList.add("row-hover-highlight");
                    }
                });
                aDataRow[i].addEventListener("mouseenter", () => {
                    aFixedDataCell.forEach(oCell => oCell.classList.remove("row-hover-highlight"));
                    for (let j = 0; j < Object.keys(aRowMergeInfo[i]).length - 1; j++) {
                        aRowMergeInfo[i]["merge_" + j].classList.add("row-hover-highlight");
                    }
                });
            }
        }
    };

    // 셀병합 테이블 셀렉션 세팅
    Modules.setMergeTableRowClick = function (oTable, aRowMergeInfo) {
        let aFixedDataRow = Array.from(oTable.getDomRef().querySelectorAll(".sapUiTableCCnt .sapUiTableCtrlScrFixed .sapUiTableRow"));
        let aFixedDataCell = Array.from(oTable.getDomRef().querySelectorAll(".sapUiTableCCnt .sapUiTableCtrlScrFixed .sapUiTableRow .sapUiTableCell"));
        aFixedDataCell.forEach((oFixedRow) => oFixedRow.classList.remove("row-active-highlight"))
        if (aRowMergeInfo) {
            for (let i = 0; i < aRowMergeInfo.length; i++) {
                if (aFixedDataRow[i].classList.contains("sapUiTableRowSel")) {
                    for (let j = 0; j < Object.keys(aRowMergeInfo[i]).length - 1; j++) {
                        if (j === 0) aRowMergeInfo[i]["merge_" + j].classList.add("first-row");
                        aRowMergeInfo[i]["merge_" + j].classList.add("row-active-highlight");
                    }
                }
            }
        }
    };

    Modules._tableRowGrouping = function (oTable) {
        let aRows = oTable.getRows();
        let aFixedDataRow = Array.from(oTable.getDomRef().querySelectorAll(".sapUiTableCCnt .sapUiTableCtrlScrFixed .sapUiTableRow"));
        if (aFixedDataRow.length > 0) {
            let iDepthMax;
            let aGroup = [];
            for (let i = 0; i < aRows.length; i++) {
                let aFixedCell = aFixedDataRow[i].querySelectorAll(".sapUiTableCell");
                let oMergeInfo = {};
                if (i === 0) {
                    iDepthMax = aFixedCell.length;
                }
                if (aFixedCell.length === iDepthMax) {
                    for (let j = 0; j < aFixedCell.length; j++) {
                        oMergeInfo["merge_" + j] = aFixedCell[j]
                    }
                    oMergeInfo["alternate"] = i === 0 ? false : !aGroup[i - 1]["alternate"];
                    aGroup.push(oMergeInfo);
                } else {
                    let iMergeGap = iDepthMax - aFixedCell.length;
                    for (let j = 0; j < iDepthMax; j++) {
                        if (j < iMergeGap) {
                            oMergeInfo["merge_" + j] = aGroup[i - 1]["merge_" + j]
                        } else {
                            oMergeInfo["merge_" + j] = aFixedCell[j - iMergeGap]
                        }
                    }
                    oMergeInfo["alternate"] = aGroup[i - 1]["alternate"]
                    aGroup.push(oMergeInfo);
                }
            }
            return aGroup;
        }
    };

    /**
   * 카드 팝업(다이얼로그) 호출 여부 체크
   * true - dialog
   * @param {*} oThis 
   * @returns 
   */
    Modules.checkIsDialog = (oThis) => {
        let oParent = oThis.getOwnerComponent().oContainer;

        while (oParent) {
            if (oParent.isA("sap.m.Dialog")) {
                return true;
            }
            if (oParent.isA("sap.ui.core.mvc.View")) {
                return false;
            }
            oParent = oParent.getParent();
        }
    };

    Modules._getTreeData = async function (aBaseData, sNodeIDColumn, sPranetIdColumn) { //flat데이터,  노드 id 해당 컬럼(보통의 id), 부모연결을 확인할 컬럼

        // tree 구조로 만들기
        // 구조 생성전 맵으로 형성과 동시에 자식 객체 넣을 공간과 metadata 빈값으로 처리
        // flatData의 데이터를 data에 map 형식으로 입력
        let aFlat = {};

        for (const oRow of aBaseData) {
            if (oRow) {
                let sKey = oRow[sNodeIDColumn]; // id 컬럼으로 key 형성
                aFlat[sKey] = oRow; // key 와 데이터 매핑
                aFlat[sKey].__metadata = ''; // key 해당객체에 __metadata의 값을 없앰(null 일 경우 빈칸 나타나는 현상 처리용)
                aFlat[sKey].children = []; // key 해당객체에 자식 객체 밀어넣을 속성 생성
            }
        }

        // parent - child 관계 형성
        for (let i in aFlat) {
            let sParentkey = Object(aFlat[i])[sPranetIdColumn] //자식 객체의 parent 값으로 부모키 설정
            if (aFlat[sParentkey]) { // 부모키 해당하는 객체가 있을경우(최상위 객체 제외)
                aFlat[sParentkey].children.push(aFlat[i]); // 부모 객체의 자식 속성에 자식 객체 밀어넣기 
            }
        }

        // 최상위 부모값 찾기
        let aRoot = [];
        for (let i in aFlat) {
            let sParentkey = Object(aFlat[i])[sPranetIdColumn];
            if (!aFlat[sParentkey]) { // 부모값이 없는 최상위 값
                aRoot.push(aFlat[i]); // aRoot에 밀어넣기
            }
        }

        return aRoot;
    };

    Modules.preventPage = function () {
        MessageBox.error("[권한부족]/[잘못된 경로 입력] 등 비정상적인 접근입니다. \n 이 외 상황이 반복될 경우 관리자 문의바랍니다.", {
            actions: ["메인으로 이동"],
            emphasizedAction: "메인으로 이동",
            onClose: (sAction) => {
                window.location.replace('/');
            }
        })
    };

    /**
     * 테이블 스크롤 초기화
     * @param {*} oTable 
     */
    Modules.resetTableScroll = function (oTable) {
        let oVerticalScroll = oTable._getScrollExtension()?.getVerticalScrollbar();
        oVerticalScroll?.scrollTo(0, 0);

        let oHorizontalScroll = oTable._getScrollExtension()?.getHorizontalScrollbar();
        oHorizontalScroll?.scrollTo(0, 0);
    };

    /**
     * OData V4 Model의 bindList 메소드를 이용하여 바인딩된 데이터를 배열로 반환
     * @param {ODataModel} oModel 사용할 OData V4 Model
     * @param {String} sPath 데이터를 불러올 경로
     * @param {Context} oContext 컨텍스트
     * @param {Sorter | Array<Sorter>} aSorter 정렬
     * @param {Filter | Array<Filter>} aFilter 필터
     * @param {Object} oParam 기타 파라미터
     */
    Modules.getBindListData = async function (oModel, sPath, oContext = {}, aSorter = [], aFilter = [], oParam = {}) {
        const oBinding = await oModel.bindList(sPath, oContext, aSorter, aFilter, oParam).requestContexts(0, Infinity);
        const aData = await Promise.all(oBinding.map(oContext => oContext.requestObject()));
        return aData;
    }
    Modules.setVisibleRowCount = async function (oTable, iLength, oThis, sParamName) {
        if (!oTable || !oTable.getDomRef() || iLength === undefined || iLength === null) return;
        // 처음 화면 렌더링시 table의 visibleCountMode auto 와 <FlexItemData growFactor="1"/>상태에서
        // 화면에 꽉 찬 테이블의 row 갯수를 전역변수에 저장하기 위함
        if (oThis[sParamName] === null || oThis[sParamName] === undefined) {
            oThis[sParamName] = oTable.getRows().length;
        }

        // 전역변수의 row 갯수 기준을 넘어가면 rowcountmode를 자동으로 하여 넘치는것을 방지
        // 전역변수의 row 갯수 기준 이하면 rowcountmode를 수동으로 하고, 각 데이터의 길이로 지정
        if (iLength > oThis[sParamName] || iLength === 0) {
            oTable.setRowMode(new sap.ui.table.rowmodes.Auto);
        } else {
            oTable.setRowMode(new sap.ui.table.rowmodes.Fixed({
                rowCount : iLength
            }));
        }
    }
    return Modules;
})