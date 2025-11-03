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
    return BaseController.extend("bix.card.negotiationStageBau.card", {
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
        this.byId("cardContent").setBusy(true)
        // let { monday, sunday } = this._setDate();

        // let oData = JSON.parse(sessionStorage.getItem("aiWeekReport"));

        const oModel = new ODataModel({
          serviceUrl: "../odata/v4/report/",
          synchronizationMode: "None",
          operationMode: "Server"
        });

        let sPath = `/Component_Result(execution_id='${oResultModel.exId}',component_id='negotiation-stage-bau')/result_data`


        // 데이터 호출 병렬 실행
        // const oModel = new ODataModel({
        //   serviceUrl: "../odata/v4/ai-api/",
        //   synchronizationMode: "None",
        //   operationMode: "Server"
        // });

        // let sPath = oData ? `/ai_agent_bau_view4(start_date='${oData.start_date}',end_date=${oData.end_date})/Set` :
        //   `/ai_agent_bau_view4(start_date='${monday}',end_date=${sunday})/Set`

        await oModel.bindContext(sPath).requestObject().then(
          function (aResult) {
            Module.displayStatusForEmpty(this.getOwnerComponent().oCard, aResult.value, this.byId("cardContent"));
            this._modelSetting(aResult.value);
            this.dataLoad();
          }.bind(this))
          .catch((oErr) => {
            Module.displayStatusForError(this.getOwnerComponent().oCard, oErr, this.byId("cardContent"));
            this.dataLoad();
          });
        this.byId("cardContent").setBusy(false)
      },

      _modelSetting: function (aResult) {
        // 총 건수
        let iCount = 0;
        aResult.forEach((oResult) => iCount += oResult.RECORD_COUNT);

        // 총 금액
        let iAmount = 0;
        aResult.forEach((oResult) => iAmount += Number(oResult.TOTAL_TARGET_AMT) / 100000000)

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
          if (a.BIZ_TP_ACCOUNT_NM) {
            a.BIZ_TP_ACCOUNT_NM = a.BIZ_TP_ACCOUNT_NM.slice(4)
          } else {
            a.BIZ_TP_ACCOUNT_NM = ''
          }
        })
        // 모델용 객체 생성
        let oModel = {
          iCount: iCount || 0,
          iAmount: this._formatTotal(iAmount.toFixed()) || 0,
          first: aResult[0],
          second: aResult[1],
          third: aResult[2],
          forth: aResult[3]
        }

        if (aResult[4]) {
          oModel["etcName"] = aResult[4].BIZ_TP_ACCOUNT_NM
          oModel["etcCount"] = iCount - 4;
          oModel["etcAmount"] = aResult[4].TOTAL_TARGET_AMT;
          oModel["etcReason"] = aResult[4].DESELECTED_REASON
        }



        this._oEventBus.publish("aiReport", "negoBauData", oModel)
        this.getOwnerComponent().setModel(new JSONModel(oModel), "Model");

        let subTitle = `(총 ${iAmount.toFixed(2)}억원 / ${iCount}건)`
        if (this.getOwnerComponent().oCard.getAggregation("_header")) {
          this.getOwnerComponent().oCard.getAggregation("_header").setProperty("subtitle", subTitle)
        }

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
      _formatTotal: function (sValue) {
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
