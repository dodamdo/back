sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/format/NumberFormat",
    "bix/common/library/control/Modules",
  ],
  function (BaseController, EventBus, ODataModel, JSONModel, NumberFormat, Module) {
    "use strict";
    return BaseController.extend("bix.card.deselected.card", {
      _oEventBus: EventBus.getInstance(),
      _bFlag: true,

      onInit: function () {
        // this._dataSetting();
        this._oEventBus.subscribe("aiReport", "dateData", this._dataSetting, this);
        this._oEventBus.publish("aireport", "isCardSubscribed", {
          cardId: this.getView().getViewName()
        });
      },

      _dataSetting: async function (oEvent, sEventId, oResultModel) {
        this.byId("cardContent").setBusy(true);
        // let { monday, sunday } = this._setDate();

        // let oData = JSON.parse(sessionStorage.getItem("aiWeekReport"));

        const oModel = new ODataModel({
          serviceUrl: "../odata/v4/report/",
          synchronizationMode: "None",
          operationMode: "Server"
        });

        let sPath = `/Component_Result(execution_id='${oResultModel.exId}',component_id='deselected-dt')/result_data`

        // 데이터 호출 병렬 실행
        // const oModel = new ODataModel({
        //   serviceUrl: "../odata/v4/ai-api/",
        //   synchronizationMode: "None",
        //   operationMode: "Server"
        // });

        // let sPath = oData ? `/ai_agent_view3(start_date='${oData.start_date}',end_date=${oData.end_date})/Set` :
        //   `/ai_agent_view3(start_date='${monday}',end_date=${sunday})/Set`

        // let sPath = `/ai_agent_view3(start_date='${monday}',end_date=${sunday})/Set`
        await oModel.bindContext(sPath).requestObject().then(
          function (aResult) {
            Module.displayStatusForEmpty(this.getOwnerComponent().oCard, aResult.value, this.byId("cardContent"));
            this._modelSetting(aResult.value);

            this.dataLoad();
            this._bLoading = false;
          }.bind(this))
          .catch((oErr) => {
            Module.displayStatusForError(this.getOwnerComponent().oCard, oErr, this.byId("cardContent"));
            this.dataLoad();
          });
        this.byId("cardContent").setBusy(false);
      },

      // Deal Stage별 라벨 결정
      _getReasonLabel: function (sDealStageCd) {
        if (sDealStageCd === "Deselected") {
          return "포기 사유";
        }
        return "실주 사유";
      },

      _modelSetting: function (aResult) {
        // 총 건수
        let iCount = 0;
        aResult.forEach((oResult) => iCount += oResult.RECORD_COUNT);
        // 실주 사유 빈값 처리
        aResult.map((oResult) => {
          if (oResult.DESELECTED_REASON === '') {
            oResult.DESELECTED_REASON = "없음"
          }
        })
        // 총 금액
        let iAmount = 0;
        aResult.forEach((oResult) => iAmount += Number(oResult.TOTAL_TARGET_AMT) / 100000000);

        // 수주금액순 정렬
        if (aResult.length >= 1) {
          aResult.sort((a, b) => b.TOTAL_TARGET_AMT - a.TOTAL_TARGET_AMT)
          // 억 정리
          aResult.forEach((oResult) => oResult.TOTAL_TARGET_AMT = (oResult.TOTAL_TARGET_AMT / 100000000).toFixed(1))
        }
        // 기타를 최하단으로 정렬
        if (aResult) {
          aResult.sort((a, b) => {
            if (a.BIZ_OPP_NM === '기타' && b.BIZ_OPP_NM !== '기타') {
              return 1;
            }
            if (a.BIZ_OPP_NM !== '기타' && b.BIZ_OPP_NM === '기타') {
              return -1;
            }
            return 0;
          })
        }

        // Account 코드 삭제
        aResult.forEach(a => {
          if (a.BIZ_TP_ACCOUNT_NM === '' || a.BIZ_TP_ACCOUNT_NM === null || a.BIZ_TP_ACCOUNT_NM === undefined) {
            a.BIZ_TP_ACCOUNT_NM = ''
          } else {
            a.BIZ_TP_ACCOUNT_NM = a.BIZ_TP_ACCOUNT_NM.slice(4)
          }
        })

        // Deal Stage 별 포기/실주 라벨 부여
        aResult.forEach((o) => {
          const label = this._getReasonLabel(o.DEAL_STAGE_CD);
          o.REASON_LABEL = label;
          o.TOTAL_TEXT = this._formatTotal(o.TOTAL_TARGET_AMT, o.DESELECTED_REASON, o.DEAL_STAGE_CD);
        });

        // 모델용 객체 생성
        let oModel = {
          iCount: iCount || 0,
          iAmount: this._formatAmountTotal(iAmount.toFixed()) || 0,
          first: aResult[0],
          second: aResult[1],
          third: aResult[2],
          forth: aResult[3],
          iTotalAmount: this._formatAmountTotal(iAmount.toFixed()) || 0
        }

        if (aResult[4]) {
          oModel["etcName"] = aResult[4].BIZ_TP_ACCOUNT_NM;
          oModel["etcCount"] = aResult[4].RECORD_COUNT;
          oModel["etcAmount"] = aResult[4].TOTAL_TARGET_AMT;
          oModel["etcReason"] = aResult[4].DESELECTED_REASON || "없음";
        }



        this._oEventBus.publish("aiReport", "deselData", oModel)
        this.getOwnerComponent().setModel(new JSONModel(oModel), "Model");
        let subTitle = `(총 ${iAmount.toFixed(2)}억원 / ${iCount}건)`
        if (this.getOwnerComponent().oCard.getAggregation("_header")) [
          this.getOwnerComponent().oCard.getAggregation("_header").setProperty("subtitle", subTitle)
        ]

      },

      // _setDate: function () {
      //   let today = new Date();
      //   let day = today.getDay();

      //   let monday = new Date(today);
      //   monday.setDate(today.getDate() - ((day + 6) % 7));

      //   let sunday = new Date(monday);
      //   sunday.setDate(monday.getDate() + 6);

      //   return {
      //     monday: this._formatDate(monday),
      //     sunday: this._formatDate(sunday)
      //   }


      // },

      // _formatDate: function (date) {
      //   let year = date.getFullYear();
      //   let month = String(date.getMonth() + 1).padStart(2, '0');
      //   let day = String(date.getDate()).padStart(2, '0');
      //   return `${year}-${month}-${day}`
      // },

      _formatTotal: function (sValue, sDealStageCd, sReason) {
        if (!sValue) return;

        let fNumber = parseFloat(sValue);
        let oNumberFormat = null;
        if (Number.isInteger(fNumber)) {
          oNumberFormat = NumberFormat.getFloatInstance({
            groupingEnabled: true
          });
          sValue = oNumberFormat.format(fNumber);
        } else {
          let fTruncated = Math.floor(sValue * 10) / 10;
          oNumberFormat = NumberFormat.getFloatInstance({
            minFractionDigits: 0,
            maxFractionDigits: 1,
            groupingEnabled: true
          });
          sValue = oNumberFormat.format(fTruncated);
        }

        return `(${sValue}억, ${sDealStageCd} (${sReason || ""}))`
      },
      _formatAmountTotal: function (sValue) {
        if (!sValue) return;

        let fNumber = parseFloat(sValue);
        if (Number.isInteger(fNumber)) {
          let oFormatter = NumberFormat.getFloatInstance({
            groupingEnabled: true
          });
          return oFormatter.format(fNumber);
        } else {
          let fTruncated = Math.floor(sValue * 10) / 10;
          let oFormatter = NumberFormat.getFloatInstance({
            minFractionDigits: 0,
            maxFractionDigits: 1,
            groupingEnabled: true
          });
          return oFormatter.format(fTruncated);
        }
      },
      dataLoad: function () {
        this._oEventBus.publish("CardChannel", "CardFullLoad", {
          cardId: this.getView().getViewName()
        })
        this._bFlag = false;
      },

    })
  }
)
