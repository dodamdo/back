sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel"
], (Controller, JSONModel) => {
    "use strict";

    return Controller.extend("bix.main.controller.NotFound", {
        onInit() {
            const myRoute = this.getOwnerComponent().getRouter().getRoute("Route.main.notfound");
            myRoute.attachPatternMatched(this.onMyRoutePatternMatched, this);
    }   ,

        onMyRoutePatternMatched() {
        
        },
    });
});