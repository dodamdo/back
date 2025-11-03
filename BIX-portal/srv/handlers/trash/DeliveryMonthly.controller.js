sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/EventBus"
],
    function (
        Controller,
        EventBus
    ) {
        "use strict";

        return Controller.extend("bix.ai.list.controller.DeliveryMonthly", {
            _oEventBus: EventBus.getInstance(),
            
            onInit: function () {
                // 필요한 경우에만 이벤트 구독
                //this._oEventBus.subscribe("aireport", "infoSet", this._onInfoSet, this);
            },

            /**
             * 세션 정보 설정 이벤트 (최소한의 로깅만)
             
            _onInfoSet: function() {
                const oData = JSON.parse(sessionStorage.getItem("aiReport") || "{}");
                console.log("DeliveryMonthly - 세션 데이터:", oData);
            },
            */

            /**
             * 페이지 변경 이벤트 - AllMonthly와 동일
             */
            onPageChanged: function (oEvent) {
                // 초기 페이지 라우팅시 다른페이지 테이블은 병합이 되지않아 
                // 테이블 페이지 이동 시 재호출
                const checkPageId = String(oEvent.getParameter("activePages"));
                
                // DeliveryMonthly는 4페이지 구성이므로 테이블 페이지가 있다면 해당 index 확인
                // 현재 View를 보면 테이블 페이지가 없어 보이므로 필요시 추가
                
                let oSessionData = JSON.parse(sessionStorage.getItem("aiReport"));
                if (oSessionData) {
                    this._oEventBus.publish("aireportTable", "qualified", oSessionData);
                }
            }
        });
    });