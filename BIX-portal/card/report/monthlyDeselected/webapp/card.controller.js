sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/core/EventBus",
  "sap/ui/model/json/JSONModel",
  "sap/ui/core/format/NumberFormat",
  "bix/common/library/control/Modules",
], function (BaseController, EventBus, JSONModel, NumberFormat, Module) {
  "use strict";
  
  return BaseController.extend("bix.card.report.monthlyDeselected.card", {
      _oEventBus: EventBus.getInstance(),
      _sOrgTp: undefined,

      onInit: function () {
          this._oEventBus.publish("aireport", "isCardSubscribed", { 
              cardId: this.getView().getViewName() 
          });

          this._oEventBus.subscribe("aiReport", "monthly-deselected", this._onComponentDataReceived, this);
          this._oEventBus.subscribe("aireport", "lost", this._modelSetting, this);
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
          console.log("월별 탈락 데이터:", oData);

          // 빈 데이터 체크
          Module.displayStatusForEmpty(this.getOwnerComponent().oCard, oData, this.byId("cardContent"));

          if (!oData || oData.length === 0) {
              this._setEmptyModel();
              return;
          }

          // org_tp를 세션에서 가져오기
          let oSessionData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");
          let sOrgTp = oSessionData.org_tp || "all";

          // 데이터 처리
          this._modelSetting("aiReport", "lost", { 
              data: oData, 
              org_tp: sOrgTp
          });
      },

      /**
       * 세션 기반 데이터 설정
       */
      _dataSetting: function () {
          let oData = JSON.parse(sessionStorage.getItem("aiReport"));
          if (!this.getView()._sOrgTp) {
              this.getView()._sOrgTp = oData.org_tp;
          }
          if (this.getView()._sOrgTp !== oData.org_tp) return;

          // 세션에서 컴포넌트 데이터 확인
          const oComponentData = JSON.parse(sessionStorage.getItem("aiReportComponents") || "{}");
          const sComponentId = "monthly-deselected";
          
          if (oComponentData[sComponentId]) {
              console.log("세션에서 컴포넌트 데이터 로드:", sComponentId);
              this._processComponentData(oComponentData[sComponentId].result_data);
          }
      },

      /**
       * 모델 설정
       */
      _modelSetting: function (aResChannel, sEventId, oData) {
          console.log("모델 설정 데이터:", oData);
          
          // org_tp 체크 로직 수정
          if (!this.getView()._sOrgTp && oData.org_tp) {
              this.getView()._sOrgTp = oData.org_tp;
          }
          if (oData.org_tp && this.getView()._sOrgTp !== oData.org_tp) return;

          Module.displayStatusForEmpty(this.getOwnerComponent().oCard, oData.data, this.byId("cardContent"));

          let aResult = oData.data;
          if (!aResult || aResult.length === 0) {
              this._setEmptyModel();
              return;
          }

          // 총 금액 계산
          let iAmount = 0;
          aResult.forEach((oResult) => iAmount += Number(oResult.rodr_amt || 0));

          // 실주 사유 빈값 처리
          aResult.map((oResult) => {
              if (oResult.cls_rsn_tp_nm === '') {
                  oResult.cls_rsn_tp_nm = "없음";
              }
          });

          // 기타를 최하단으로 정렬
          if (aResult) {
              aResult.sort((a, b) => {
                  if (a.biz_tp_account_nm === '기타' && b.biz_tp_account_nm !== '기타') {
                      return 1;
                  }
                  if (a.biz_tp_account_nm !== '기타' && b.biz_tp_account_nm === '기타') {
                      return -1;
                  }
                  return 0;
              });
          }

          // 총 건수 계산
          let iCount = aResult.length;
          if (aResult[4] && aResult[4].rodr_cnt) {
              iCount = 4 + aResult[4].rodr_cnt;
          }

          // Account 코드 제거 로직 수정
          aResult.forEach(a => {
              if (a.biz_tp_account_nm && a.biz_tp_account_nm !== '기타') {
                  if (a.biz_tp_account_nm.includes('. ')) {
                      a.biz_tp_account_nm = a.biz_tp_account_nm.substring(a.biz_tp_account_nm.indexOf('. ') + 2);
                  }
              }
              else if (a.biz_tp_account_nm === '기타' && a.biz_opp_nm) {
                  if (a.biz_opp_nm.includes('. ')) {
                      a.biz_opp_nm = a.biz_opp_nm.substring(a.biz_opp_nm.indexOf('. ') + 2);
                  }
              }
          });

          // 소수점 정리
          aResult.forEach(o => {
              if (o.rodr_amt) {
                  o.rodr_amt = Number(o.rodr_amt.toFixed(1));
              }
          });

          // Deal Stage 별 라벨 및 텍스트 설정
            aResult.forEach(o => {
                o.REASON_LABEL = o.deal_stage_cd === "Deselected" ? "포기 사유" : "실주 사유";
                o.TOTAL_TEXT = this._formatTotal(o.rodr_amt, o.REASON_LABEL, o.DEAL_STAGE_CD);
            });

          // 모델용 객체 생성
          let oModel = {
              iCount: iCount || 0,
              iAmount: this._formatAmountTotal(iAmount.toFixed()) || "0",
              first: aResult[0] || null,
              second: aResult[1] || null,
              third: aResult[2] || null,
              forth: aResult[3] || null
          };

          // 기타 항목 처리
          if (aResult[4] && aResult[4].biz_tp_account_nm === '기타') {
              oModel["account1thName"] = aResult[4].biz_opp_nm;
              oModel["etcCount"] = aResult[4].rodr_cnt || 0;
              oModel["etcAmount"] = (aResult[4].rodr_amt || 0).toFixed(1);
              oModel["etcName"] = aResult[4].biz_tp_account_nm;
              oModel["cls_rsn_tp_nm"] = aResult[4].cls_rsn_tp_nm;
          }

          console.log("최종 모델 데이터:", oModel);
          
          this._oEventBus.publish("aiReport", "deselMonthData", oModel);
          this.getOwnerComponent().setModel(new JSONModel(oModel), "Model");

          // 서브타이틀 설정
          let subTitle = `(총 ${iAmount.toFixed(2)}억원 / ${iCount}건)`;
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
              iAmount: "0",
              first: null,
              second: null,
              third: null,
              forth: null
          };

          this.dataLoad();
          
          
          this._oEventBus.publish("aiReport", "deselMonthData", oEmptyModel);
          this.getOwnerComponent().setModel(new JSONModel(oEmptyModel), "Model");

          // 빈 서브타이틀 설정
          if (this.getOwnerComponent().oCard.getAggregation("_header")) {
              this.getOwnerComponent().oCard.getAggregation("_header").setProperty("subtitle", "(총 0억원 / 0건)");
          }
      },

      /**
       * 숫자 포맷팅
       */
      _formatTotal: function (sValue, sReasonLabel, sReason) {
          if (!sValue) return "";
          
          let fNumber = parseFloat(sValue);
          let oFormatter = NumberFormat.getFloatInstance({
              minFractionDigits: 0,
              maxFractionDigits: Number.isInteger(fNumber) ? 0 : 1,
              groupingEnabled: true
          });
          
          let formattedValue = oFormatter.format(Number.isInteger(fNumber) ? fNumber : Math.floor(sValue * 10) / 10);
        
          return `(${formattedValue}억, ${sReasonLabel} (${sReason || ""}))`;
      },

      /**
       * 금액 총합 포맷팅
       */
      _formatAmountTotal: function (sValue) {
          if (!sValue) return "";
          
          let fNumber = parseFloat(sValue);
          let oFormatter = NumberFormat.getFloatInstance({
              minFractionDigits: 0,
              maxFractionDigits: Number.isInteger(fNumber) ? 0 : 1,
              groupingEnabled: true
          });
          return oFormatter.format(Number.isInteger(fNumber) ? fNumber : Math.floor(sValue * 10) / 10);
        }
  });
});