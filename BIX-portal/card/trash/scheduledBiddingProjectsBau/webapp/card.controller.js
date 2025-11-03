sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/odata/v4/ODataModel",
    "sap/ui/core/format/NumberFormat",
    "bix/common/library/control/Modules",
  ],
  function (BaseController, EventBus, JSONModel, ODataModel, NumberFormat, Modules) {
    "use strict";
    return BaseController.extend("bix.card.scheduledBiddingProjectsBau.card", {
      _oEventBus: EventBus.getInstance(),

      onInit: function () {
        // this._dataSetting();
        this._oEventBus.subscribe("aiReport", "dateDataTable", this._dataSetting, this);
        this._oEventBus.subscribe("aiReport", "dateLoadTable", this._dataSetting, this);
        this._oEventBus.publish("aireport", "isCardSubscribed", {
          cardId: this.getView().getViewName()
        });
      },

      _dataSetting: async function (oEvent, sEventId, oResultModel) {
        this.byId("cardContent").setBusy(true);
        let { monday, sunday } = this._setDate();

        const oModel = new ODataModel({
          serviceUrl: "../odata/v4/report/",
          synchronizationMode: "None",
          operationMode: "Server"
        });

        let sPath = `/Component_Result(execution_id='${oResultModel.exId}',component_id='scheduled-bidding-bau')/result_data`

        // let oData = JSON.parse(sessionStorage.getItem("aiWeekReport"));
        // let oData = oDataModel
        // const oModel = new ODataModel({
        //   serviceUrl: "../odata/v4/ai-api/",
        //   synchronizationMode: "None",
        //   operationMode: "Server"
        // });

        // let sPath = oData ? `/ai_agent_bau_view6(start_date='${oData.start_date}',end_date=${oData.end_date})/Set` :
        //   `/ai_agent_bau_view6(start_date='${monday}',end_date=${sunday})/Set`

        await oModel.bindContext(sPath).requestObject().then(
          function (aResult) {
            Modules.displayStatusForEmpty(this.byId("table"), aResult.value, this.byId("cardContent"));
            this._modelSetting(aResult.value);
            if (sEventId === 'dateDataTable' || sEventId === undefined) {
              this.dataLoad();
            }
          }.bind(this))
          .catch((oErr) => {
            Modules.displayStatusForError(this.byId("table"), oErr, this.byId("cardContent"));
            this.dataLoad();
          });
        this.byId("cardContent").setBusy(false);
      },

      _modelSetting: function (aResult) {
        // 총 건수
        let iCount = 0;
        aResult.forEach((oResult) => iCount += oResult.RECORD_COUNT);
        // 총 금액
        let iAmount = 0;

        let oModel = aResult;

        // 기타를 최하단으로 정렬
        if (oModel) {
          oModel.sort((a, b) => {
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

        if (oModel[4]) {
          oModel["etcName"] = oModel[4].BIZ_TP_ACCOUNT_NM
          oModel["etcCount"] = iCount - 4;
          oModel["etcAmount"] = oModel[4].TOTAL_TARGET_AMT;
          oModel.splice(4, 1)
        }

        this.getView().setModel(new JSONModel(oModel), "model");
        let oTable = this.byId("table")
        // Module.setTableMerge(oTable, "model", 3);
        oTable.setVisibleRowCountMode("Fixed")
        oTable.setVisibleRowCount(oModel.length)
        Modules.setTableMergeWithAltColor(oTable, "model");

        // oTable.setNoData("차주 입찰 예정 건이 없습니다.")

        let subTitle = `(총 ${iAmount.toFixed(2)}억원 / ${iCount}건)`
        if (this.getOwnerComponent().oCard.getAggregation("_header")) {
          this.getOwnerComponent().oCard.getAggregation("_header").setProperty("subtitle", subTitle)
        }

      },
      onRowsUpdated: function (oEvent) {
        let oTable = this.byId("table")
        // 테이블 필드 병합
        Modules.setTableMergeWithAltColor(oTable);
      },
      _setDate: function () {
        let today = new Date();
        let day = today.getDay();

        let monday = new Date(today);
        monday.setDate(today.getDate() - ((day + 6) % 7));

        let sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);

        return {
          monday: this._formatDate(monday),
          sunday: this._formatDate(sunday)
        }
      },

      _formatDate: function (date) {
        let year = date.getFullYear();
        let month = String(date.getMonth() + 1).padStart(2, '0');
        let day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`
      },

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
      },
    })
  }
)
