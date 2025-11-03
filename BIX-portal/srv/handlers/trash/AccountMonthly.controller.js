sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus"
],
    function (
        Controller,
        EventBus
    ) {
        "use strict";

        return Controller.extend("bix.ai.list.controller.AccountMonthly", {
            _oEventBus: EventBus.getInstance(),
            
            onInit: function () {
                // 새로운 이벤트 구독만 유지
                this._oEventBus.subscribe("aireport", "infoSet", this._onInfoSet, this);
            },

            /**
             * 세션 정보 설정 이벤트
             */
            _onInfoSet: function() {
                const oData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");
                
                // account 타입인 경우에만 처리
                if (oData.org_tp === "account") {
                    console.log("AccountMonthly - 세션 데이터 업데이트:", oData);
                    // 필요한 경우 추가 UI 로직 처리
                }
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