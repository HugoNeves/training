sap.ui.define(["sap/ui/core/UIComponent", "sap/ui/model/odata/v4/ODataModel"], function (UIComponent, ODataModel) {
    return UIComponent.extend("management.Component", {
        metadata: { manifest: "json" },

        init: function () {
            UIComponent.prototype.init.apply(this, arguments);

            var oModel = new ODataModel({
                serviceUrl: "/management/",
                synchronizationMode: "None",
                operationMode: "Server"
            });
            this.setModel(oModel);
        }
    });
});