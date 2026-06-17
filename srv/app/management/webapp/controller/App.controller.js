sap.ui.define([
    "sap/ui/core/mvc/Controller"
], function (Controller) {
    return Controller.extend("management.controller.App", {
        onInit: function () {
            this.getOwnerComponent().getRouter().initialize();
        }
    });
});