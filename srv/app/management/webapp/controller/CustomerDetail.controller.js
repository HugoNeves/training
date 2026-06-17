sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/resource/ResourceModel",
    "sap/m/Panel",
    "sap/m/VBox",
    "sap/m/HBox",
    "sap/m/Label",
    "sap/m/Text",
    "sap/m/Title",
    "sap/ui/core/library"
], function (Controller, JSONModel, ResourceModel, Panel, VBox, HBox, Label, Text, Title) {

    return Controller.extend("management.controller.CustomerDetail", {

        onInit: function () {
            // language state
            var sSaved = localStorage.getItem("app_language") || "en";
            this.getView().setModel(new JSONModel({ language: sSaved }), "state");
            if (sSaved === "pt") {
                sap.ui.getCore().getConfiguration().setLanguage(sSaved);
                this.getView().setModel(new ResourceModel({
                    bundleName: "management.i18n.i18n",
                    supportedLocales: ["", "pt"],
                    fallbackLocale: ""
                }), "i18n");
            }

            // empty detail model
            this.getView().setModel(new JSONModel({
                customer: {},
                addresses: [],
                orders: []
            }), "detail");

            // listen to route
            var oRouter = this.getOwnerComponent().getRouter();
            oRouter.getRoute("customerDetail").attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function (oEvent) {
            var sCustomerId = oEvent.getParameter("arguments").customerId;
            this._loadAll(parseInt(sCustomerId));
        },

        _loadAll: function (iId) {
    var oModel = this.getView().getModel("detail");
    var that   = this;

    // 1. Customer
    fetch("/management/Customers(" + iId + ")")
        .then(function (r) { return r.json(); })
        .then(function (d) {
            oModel.setProperty("/customer", d);
            that.getView().byId("customerDetailPage").setTitle(d.NAME || "Customer");
        });

    // 2. Addresses + shipping rates
    fetch("/management/Addresses?$filter=CUSTOMER_ID eq " + iId)
        .then(function (r) { return r.json(); })
        .then(function (d) {
            var aAddresses = d.value || [];
            var aPromises = aAddresses.map(function (oAddr) {
                var sZip = oAddr.ZIP_CODE;  // captura aqui, fora do fetch
                return fetch("/management/Shipping('" + sZip + "')")
                    .then(function (r) { return r.ok ? r.json() : null; })
                    .then(function (oShip) {
                        oAddr.shippingRate = oShip
                            ? oShip.SHIPPING_RATE_PER_WEIGHT.toFixed(2)
                            : "N/A";
                        return oAddr;
                    });
            });
            return Promise.all(aPromises);
        })
        .then(function (aAddresses) {
            oModel.setProperty("/addresses", aAddresses);
        });

    // 3. Orders + items + products
    fetch("/management/Orders?$filter=CUSTOMER_ID eq " + iId)
        .then(function (r) { return r.json(); })
        .then(function (d) {
            var aOrders = d.value || [];
            var aOrderPromises = aOrders.map(function (oOrder) {
                var iOrderId = oOrder.ORDER_ID;  // captura aqui
                return fetch("/management/OrderItems?$filter=ORDER_ID eq " + iOrderId)
                    .then(function (r) { return r.json(); })
                    .then(function (oItems) {
                        var aItems = oItems.value || [];
                        var aItemPromises = aItems.map(function (oItem) {
                            var iProdId = oItem.PRODUCT_ID;  // captura aqui
                            return fetch("/management/Products(" + iProdId + ")")
                                .then(function (r) { return r.ok ? r.json() : null; })
                                .then(function (oProd) {
                                    oItem.PRODUCT_NAME = oProd ? oProd.DESCRIPTIONS : "—";
                                    oItem.UNIT_PRICE   = oProd ? oProd.UNIT_PRICE   : 0;
                                    return oItem;
                                });
                        });
                        return Promise.all(aItemPromises).then(function (aEnriched) {
                            oOrder.items = aEnriched;
                            return oOrder;
                        });
                    });
            });
            return Promise.all(aOrderPromises);
        })
        .then(function (aOrders) {
            oModel.setProperty("/orders", aOrders);
            that._renderOrders(aOrders);
        });
},

        _renderOrders: function (aOrders) {
            var oContainer = this.byId("ordersContainer");
            oContainer.destroyItems();
            var oView = this.getView();

            if (!aOrders.length) {
                oContainer.addItem(new Text({ text: "No orders found." }));
                return;
            }

            aOrders.forEach(function (oOrder) {
                // order header
                var oHeader = new HBox({ wrap: "Wrap", alignItems: "Center" }).addStyleClass("sapUiSmallMarginBottom");
                oHeader.addItem(new Title({ text: "Order #" + oOrder.ORDER_ID, level: "H4" }).addStyleClass("sapUiSmallMarginEnd"));
                oHeader.addItem(new Text({ text: oOrder.ORDER_DATE }).addStyleClass("sapUiSmallMarginEnd"));
                oHeader.addItem(new Label({ text: "Address ID: " + oOrder.ADDRESS_ID }));

                // items rows
                var oItemsBox = new VBox().addStyleClass("sapUiSmallMarginBegin");

                // header row
                var oItemHeader = new HBox();
                ["#", "Product", "Qty", "Unit Price", "Subtotal"].forEach(function (sCol, i) {
                    var oLbl = new Label({ text: sCol, design: "Bold" });
                    oLbl.addStyleClass("sapUiSmallMarginEnd");
                    oLbl.setWidth(i === 1 ? "280px" : "90px");
                    oItemHeader.addItem(oLbl);
                });
                oItemsBox.addItem(oItemHeader);

                var fTotal = 0;
                (oOrder.items || []).forEach(function (oItem) {
                    var fSub = (oItem.QUANTITY || 0) * (oItem.UNIT_PRICE || 0);
                    fTotal += fSub;
                    var oRow = new HBox({ alignItems: "Center" });
                    [
                        { val: oItem.ITEM_ID,       w: "90px" },
                        { val: oItem.PRODUCT_NAME,  w: "280px" },
                        { val: oItem.QUANTITY,       w: "90px" },
                        { val: "$" + (oItem.UNIT_PRICE || 0).toFixed(2), w: "90px" },
                        { val: "$" + fSub.toFixed(2), w: "90px" }
                    ].forEach(function (o) {
                        var oTxt = new Text({ text: String(o.val) });
                        oTxt.addStyleClass("sapUiSmallMarginEnd");
                        oTxt.setWidth(o.w);
                        oRow.addItem(oTxt);
                    });
                    oItemsBox.addItem(oRow);
                });

                // total row
                var oTotalRow = new HBox();
                var oSpacer   = new Text({ text: "" }); oSpacer.setWidth("550px");
                var oTotalLbl = new Label({ text: "Total: $" + fTotal.toFixed(2), design: "Bold" });
                oTotalRow.addItem(oSpacer);
                oTotalRow.addItem(oTotalLbl);
                oItemsBox.addItem(oTotalRow);

                var oOrderPanel = new Panel({
                    headerText: "",
                    expandable: true,
                    expanded: true
                }).addStyleClass("sapUiSmallMarginBottom");
                oOrderPanel.addContent(oHeader);
                oOrderPanel.addContent(oItemsBox);

                oContainer.addItem(oOrderPanel);
            });
        },

        onLanguageChange: function (oEvent) {
            var sLocale = oEvent.getParameter("selectedItem").getKey();
            sap.ui.getCore().getConfiguration().setLanguage(sLocale);
            this.getView().setModel(new ResourceModel({
                bundleName: "management.i18n.i18n",
                supportedLocales: ["", "pt"],
                fallbackLocale: ""
            }), "i18n");
            localStorage.setItem("app_language", sLocale);
            this.byId("langSelect").setSelectedKey(sLocale);
            this.getView().getModel("state").setProperty("/language", sLocale);
        },

        onNavBack: function () {
            this.getOwnerComponent().getRouter().navTo("main");
        }
    });
});