sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/format/NumberFormat",
    "bix/common/library/control/Modules",
], function (BaseController, EventBus, JSONModel, NumberFormat, Module) {
    "use strict";
    
    return BaseController.extend("bix.card.report.monthlyNewRegist.card", {
        _oEventBus: EventBus.getInstance(),
        _sOrgTp: undefined,

        onInit: function () {
            this._oEventBus.publish("aireport", "isCardSubscribed", { 
                cardId: this.getView().getViewName() 
            });

            this._oEventBus.subscribe("aiReport", "monthly-new-regist", this._onComponentDataReceived, this);
            this._oEventBus.subscribe("aireport", "new", this._modelSetting, this);
            this._oEventBus.subscribe("aireport", "infoSet", this._dataSetting, this);
        },

        /**
         * DB에서 컴포넌트 데이터 수신 처리
         */
        _onComponentDataReceived: function(sChannelId, sEventId, oEventData) {
            console.log("컴포넌트 데이터 수신:", sEventId, oEventData);
            
            try {
                if (oEventData && oEventData.data) {
                    this._processComponentData(oEventData.data);
                }
                else {
                    console.warn("컴포넌트 데이터가 없습니다:", oEventData);
                    this._setEmptyModel();
                }
            } catch (error) {
                console.error("컴포넌트 데이터 처리 오류:", error);
                this._setEmptyModel();
            }
        },

        /**
         * 컴포넌트 데이터 처리
         */
        _processComponentData: function(oData) {
            console.log("월별 신규 등록 데이터:", oData);

            // 빈 데이터 체크
            Module.displayStatusForEmpty(this.getOwnerComponent().oCard, oData, this.byId("cardContent"));

            if (!oData || oData.length === 0) {
                this._setEmptyModel();
                return;
            }

            let oSessionData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");
            let sOrgTp = oSessionData.org_tp || "all";

            // 데이터 처리
            this._modelSetting("aiReport", "new", { data: oData, org_tp: sOrgTp });
        },

        /**
         * 세션 기반 데이터 설정
         */
        _dataSetting: function () {
            let oData = JSON.parse(sessionStorage.getItem("aiReport"));
            if (!oData) return;

            if (!this.getView()._sOrgTp) {
                this.getView()._sOrgTp = oData.org_tp;
            }
            if (this.getView()._sOrgTp !== oData.org_tp) return;

            // 세션에서 컴포넌트 데이터 확인
            const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
            const sComponentId = "monthly-new-regist";
            
            if (oComponentData[sComponentId]) {
                console.log("세션에서 컴포넌트 데이터 로드:", sComponentId);
                this._processComponentData(oComponentData[sComponentId].result_data);
            }
        },

        /**
         * 모델 설정
         */
        _modelSetting: function (sChannel, sEventId, oData) {
            console.log("모델 설정 데이터:", oData);
            
            // org_tp 체크 로직 수정
            if (!this.getView()._sOrgTp && oData.org_tp) {
                this.getView()._sOrgTp = oData.org_tp;
            }
            
            // org_tp가 undefined인 경우 필터링 스킵
            if (this.getView()._sOrgTp && oData.org_tp && this.getView()._sOrgTp !== oData.org_tp) {
                return;
            }

            Module.displayStatusForEmpty(this.getOwnerComponent().oCard, oData.data, this.byId("cardContent"));

            let aResult = [...oData.data]; // 원본 데이터 복사
            if (!aResult || aResult.length === 0) {
                this._setEmptyModel();
                return;
            }

            // 기타 항목 찾기 (rodr_cnt가 있는 항목)
            let etcItemIndex = aResult.findIndex(item => item.rodr_cnt !== undefined);
            let etcItem = null;
            
            if (etcItemIndex !== -1) {
                etcItem = aResult.splice(etcItemIndex, 1)[0]; // 기타 항목 제거
            }

            // 총 금액 계산
            let iAmount = 0;
            aResult.forEach((oResult) => iAmount += Number(oResult.rodr_amt));
            if (etcItem) {
                iAmount += Number(etcItem.rodr_amt);
            }

            // 총 건수 계산
            let iCount = aResult.length;
            if (etcItem && etcItem.rodr_cnt) {
                iCount += etcItem.rodr_cnt;
            }

            // Account 코드 삭제 (데이터 가공)
            aResult.forEach(a => {
                if (a.biz_tp_account_nm && a.biz_tp_account_nm !== '기타' && a.biz_tp_account_nm.length > 4) {
                    a.biz_tp_account_nm = a.biz_tp_account_nm.slice(4);
                }
                if (a.biz_opp_nm && a.biz_tp_account_nm === '기타' && a.biz_opp_nm.length > 4) {
                    a.biz_opp_nm = a.biz_opp_nm.slice(4);
                }
            });

            // 기타 항목도 가공
            if (etcItem) {
                if (etcItem.biz_tp_account_nm && etcItem.biz_tp_account_nm !== '기타' && etcItem.biz_tp_account_nm.length > 4) {
                    etcItem.biz_tp_account_nm = etcItem.biz_tp_account_nm.slice(4);
                }
                if (etcItem.biz_opp_nm && etcItem.biz_tp_account_nm === '기타' && etcItem.biz_opp_nm.length > 4) {
                    etcItem.biz_opp_nm = etcItem.biz_opp_nm.slice(4);
                }
            }

            // rodr_amt를 소수점 1자리로 포맷팅
            aResult.forEach(o => {
                if (o.rodr_amt) {
                    o.rodr_amt_formatted = Number(o.rodr_amt).toFixed(1);
                }
            });

            // 모델용 객체 생성
            let oModel = {
                iCount: iCount,
                iAmount: this._formatTotal(iAmount.toFixed()) || 0,
                first: aResult[0] || null,
                second: aResult[1] || null,
                third: aResult[2] || null,
                forth: aResult[3] || null
            };

            // 기타 항목이 있는 경우
            if (etcItem) {
                oModel["account1thName"] = etcItem.biz_opp_nm;
                oModel["etcCount"] = etcItem.rodr_cnt || 0;
                oModel["etcAmount"] = Number(etcItem.rodr_amt).toFixed(1);
                oModel["etcName"] = etcItem.biz_tp_account_nm;
            }

            console.log("생성된 모델:", oModel);
            
            this._oEventBus.publish("aiReport", "newMonthData", oModel);
            this.getOwnerComponent().setModel(new JSONModel(oModel), "Model");

            // 서브타이틀 설정
            let subTitle = `(총 ${iAmount.toFixed(1)}억원 / ${iCount}건)`;
            if (this.getOwnerComponent().oCard.getAggregation("_header")) {
                this.getOwnerComponent().oCard.getAggregation("_header").setProperty("subtitle", subTitle);
            }
        },

        /**
         * 빈 모델 설정
         */
        _setEmptyModel: function() {
            let oEmptyModel = {
                iCount: 0,
                iAmount: 0,
                first: null,
                second: null,
                third: null,
                forth: null
            };
            
            this._oEventBus.publish("aiReport", "newMonthData", oEmptyModel);
            this.getOwnerComponent().setModel(new JSONModel(oEmptyModel), "Model");
        },

        /**
         * 숫자 포맷팅
         */
        _formatTotal: function (sValue) {
            if (!sValue) return "";

            let fNumber = parseFloat(sValue);
            if (Number.isInteger(fNumber)) {
                let oFormatter = NumberFormat.getFloatInstance({
                    groupingEnabled: true
                });
                return oFormatter.format(fNumber);
            }
            else {
                let fTruncated = Math.floor(sValue * 10) / 10;
                let oFormatter = NumberFormat.getFloatInstance({
                    minFractionDigits: 0,
                    maxFractionDigits: 1,
                    groupingEnabled: true
                });
                return oFormatter.format(fTruncated);
            }
        }
    });
});