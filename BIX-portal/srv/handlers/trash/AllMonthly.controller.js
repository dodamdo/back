sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus"
],
    function (
        Controller,
        EventBus
    ) {
        "use strict";

        return Controller.extend("bix.ai.list.controller.AllMonthly", {
            _oEventBus: EventBus.getInstance(),
            
            onInit: function () {
                // 필요한 경우에만 이벤트 구독
            },

            onPageChanged: function (oEvent) {
                // 초기 페이지 라우팅시 다른페이지 테이블은 병합이 되지않아 
                // 테이블 페이지 이동 시 재호출
                const checkPageId = String(oEvent.getParameter("activePages"));
                if (checkPageId === "3") {  // 테이블이 있는 페이지 index  
                    let oSessionData = JSON.parse(sessionStorage.getItem("aiReport"));
                    this._oEventBus.publish("aireportTable", "qualified", oSessionData);
                }
            }
        });
    });