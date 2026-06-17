sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/Input",
    "sap/m/Label",
    "sap/m/VBox",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/model/resource/ResourceModel",
    "sap/ui/core/Fragment"   // ← adiciona esta linha
], function (Controller, Filter, FilterOperator, Dialog, Button, Input, Label, VBox, MessageToast, MessageBox, ResourceModel, Fragment) {

    var mSearchFields = {
        Customers:  ["NAME", "EMAIL", "PHONE"],
        Orders:     ["CUSTOMER_ID", "ADDRESS_ID"],
        Products:   ["DESCRIPTIONS"],
        Addresses:  ["STREET", "COMPLEMENT", "ZIP_CODE"],
        OrderItems: ["PRODUCT_ID"],
        Shipping:   ["ZIP_CODE"]
    }

    var mTableIds = {
        Customers:  "customersTable",
        Orders:     "ordersTable",
        Products:   "productsTable",
        Addresses:  "addressesTable",
        OrderItems: "orderItemsTable",
        Shipping:   "shippingTable"
    }

    var mKeys = {
        Customers:  [{ name: "CUSTOMER_ID", type: "int" }],
        Orders:     [{ name: "ORDER_ID",    type: "int" }],
        OrderItems: [{ name: "ORDER_ID",    type: "int" }, { name: "ITEM_ID",    type: "int" }],
        Products:   [{ name: "PRODUCT_ID",  type: "int" }],
        Addresses:  [{ name: "CUSTOMER_ID", type: "int" }, { name: "ADDRESS_ID", type: "int" }],
        Shipping:   [{ name: "ZIP_CODE",    type: "string" }]
    }

    var mFormFields = {
        Customers: [
            { id: "CUSTOMER_ID", label: "Customer ID", required: true,  autoId: true },
            { id: "NAME",        label: "Name",        required: true },
            { id: "EMAIL",       label: "Email" },
            { id: "PHONE",       label: "Phone" },
            { id: "SINCE",       label: "Since",       autoDate: true }
        ],
        Orders: [
            { id: "ORDER_ID",    label: "Order ID",    required: true, autoId: true },
            { id: "CUSTOMER_ID", label: "Customer ID", required: true },
            { id: "ORDER_DATE",  label: "Order Date",  autoDate: true },
            { id: "ADDRESS_ID",  label: "Address ID" }
        ],
        Products: [
            { id: "PRODUCT_ID",   label: "Product ID",  required: true, autoId: true },
            { id: "DESCRIPTIONS", label: "Description" },
            { id: "UNIT_PRICE",   label: "Unit Price" },
            { id: "UNIT_COST",    label: "Unit Cost" },
            { id: "UNIT_WEIGHT",  label: "Unit Weight" }
        ],
        Addresses: [
            { id: "CUSTOMER_ID", label: "Customer ID", required: true },
            { id: "ADDRESS_ID",  label: "Address ID",  required: true, autoId: true },
            { id: "STREET",      label: "Street" },
            { id: "NUMBER",      label: "Number" },
            { id: "COMPLEMENT",  label: "Complement" },
            { id: "ZIP_CODE",    label: "ZIP Code" }
        ],
        OrderItems: [
            { id: "ORDER_ID",   label: "Order ID",   required: true },
            { id: "ITEM_ID",    label: "Item ID",    required: true, autoId: true },
            { id: "PRODUCT_ID", label: "Product ID" },
            { id: "QUANTITY",   label: "Quantity" }
        ],
        Shipping: [
            { id: "ZIP_CODE",                 label: "ZIP Code",               required: true },
            { id: "SHIPPING_RATE_PER_WEIGHT", label: "Shipping Rate per Weight" }
        ]
    }

    return Controller.extend("management.controller.Main", {

        onSearch: function (oEvent) {
            var sQuery   = oEvent.getParameter("newValue")
            var sKey     = this.byId("tabBar").getSelectedKey()
            var oBinding = this.byId(mTableIds[sKey]).getBinding("rows")
            if (!sQuery) { oBinding.filter([]); return }
            var aFilters = mSearchFields[sKey].map(function (sField) {
                return new Filter(sField, FilterOperator.Contains, sQuery)
            })
            oBinding.filter(new Filter({ filters: aFilters, and: false }))
        },

        // ── helpers ────────────────────────────────────────────────

        _getSelectedData: function (sEntity) {
            var oTable = this.byId(mTableIds[sEntity])
            var iIndex = oTable.getSelectedIndex()
            if (iIndex < 0) { MessageToast.show("Please select a row first"); return null }
            var oContext = oTable.getRows()[iIndex].getBindingContext()
            var oData = {}
            mFormFields[sEntity].forEach(function (f) {
                oData[f.id] = oContext.getProperty(f.id)
            })
            return oData
        },

        _buildODataKey: function (sEntity, oData) {
            var aKeys = mKeys[sEntity]
            if (aKeys.length === 1) {
                var k = aKeys[0]
                return k.type === "string"
                    ? "('" + oData[k.name] + "')"
                    : "("  + oData[k.name] + ")"
            }
            return "(" + aKeys.map(function (k) {
                return k.name + "=" + (k.type === "string" ? "'" + oData[k.name] + "'" : oData[k.name])
            }).join(",") + ")"
        },

        _openFormDialog: function (sTitle, aItems, fnSave) {
            var oDialog = new Dialog({
                title: sTitle,
                contentWidth: "380px",
                content: [new VBox({ items: aItems }).addStyleClass("sapUiSmallMargin")],
                beginButton: new Button({ text: "Save", type: "Emphasized", press: fnSave }),
                endButton:   new Button({ text: "Cancel", press: function () { oDialog.close() } }),
                afterClose:  function () { oDialog.destroy() }
            })
            this.getView().addDependent(oDialog)
            oDialog.open()
            return oDialog
        },

        // ── NEW ────────────────────────────────────────────────────

        onAdd: function () {
            var sEntity = this.byId("tabBar").getSelectedKey()
            this._sCurrentEntity = sEntity
            this._aInputs = []

            var aItems = []
            mFormFields[sEntity].forEach(function (oField) {
                aItems.push(new Label({ text: oField.label, required: !!oField.required }))
                var oInput = new Input({ placeholder: oField.label, width: "100%" })
                if (oField.autoDate) oInput.setValue(new Date().toISOString().split("T")[0])
                this._aInputs.push({ field: oField, input: oInput })
                aItems.push(oInput)
            }.bind(this))

            this._oAddDialog = this._openFormDialog("New " + sEntity, aItems, this.onSaveNew.bind(this))
            this._prefillIds(sEntity)
        },

        _prefillIds: function (sEntity) {
            mFormFields[sEntity].filter(function (f) { return f.autoId }).forEach(function (oField) {
                fetch("/management/" + sEntity + "?$orderby=" + oField.id + "%20desc&$top=1&$select=" + oField.id)
                    .then(function (r) { return r.json() })
                    .then(function (d) {
                        var nMax = (d.value || []).length > 0 ? (parseInt(d.value[0][oField.id]) || 0) : 0
                        var oEntry = this._aInputs.find(function (i) { return i.field.id === oField.id })
                        if (oEntry) oEntry.input.setValue(String(nMax + 1))
                    }.bind(this))
                    .catch(function () {})
            }.bind(this))
        },

        onSaveNew: function () {
            var oData = {}
            this._aInputs.forEach(function (o) {
                var v = o.input.getValue(); oData[o.field.id] = v !== "" ? v : null
            })
            fetch("/management/" + this._sCurrentEntity, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(oData)
            })
            .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(t) }); return r.json() })
            .then(function () {
                MessageToast.show("Record created")
                this._oAddDialog.close()
                this.byId(mTableIds[this._sCurrentEntity]).getBinding("rows").refresh()
            }.bind(this))
            .catch(function (e) { MessageToast.show("Error: " + e.message) })
        },

        // ── EDIT ───────────────────────────────────────────────────

        onEdit: function () {
            var sEntity = this.byId("tabBar").getSelectedKey()
            var oData   = this._getSelectedData(sEntity)
            if (!oData) return

            this._sCurrentEntity = sEntity
            this._oEditData      = oData
            this._aInputs        = []

            var aKeyNames = mKeys[sEntity].map(function (k) { return k.name })
            var aItems    = []

            mFormFields[sEntity].forEach(function (oField) {
                aItems.push(new Label({ text: oField.label, required: !!oField.required }))
                var oInput = new Input({
                    value:    oData[oField.id] !== null && oData[oField.id] !== undefined ? String(oData[oField.id]) : "",
                    width:    "100%",
                    editable: aKeyNames.indexOf(oField.id) === -1
                })
                this._aInputs.push({ field: oField, input: oInput })
                aItems.push(oInput)
            }.bind(this))

            this._oEditDialog = this._openFormDialog("Edit " + sEntity, aItems, this.onSaveEdit.bind(this))
        },

        onSaveEdit: function () {
            var sEntity = this._sCurrentEntity
            var oData   = {}
            this._aInputs.forEach(function (o) {
                var v = o.input.getValue(); oData[o.field.id] = v !== "" ? v : null
            })
            fetch("/management/" + sEntity + this._buildODataKey(sEntity, this._oEditData), {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(oData)
            })
            .then(function (r) {
                if (!r.ok) return r.text().then(function (t) { throw new Error(t) })
                return r.status === 204 ? null : r.json()
            })
            .then(function () {
                MessageToast.show("Record updated")
                this._oEditDialog.close()
                this.byId(mTableIds[sEntity]).getBinding("rows").refresh()
            }.bind(this))
            .catch(function (e) { MessageToast.show("Error: " + e.message) })
        },

        // ── DELETE ─────────────────────────────────────────────────

        onDelete: function () {
            var sEntity = this.byId("tabBar").getSelectedKey()
            var oTable  = this.byId(mTableIds[sEntity])
            var oData   = this._getSelectedData(sEntity)
            if (!oData) return

            MessageBox.confirm("Delete this record permanently?", {
                onClose: function (sAction) {
                    if (sAction !== MessageBox.Action.OK) return
                    fetch("/management/" + sEntity + this._buildODataKey(sEntity, oData), {
                        method: "DELETE"
                    })
                    .then(function (r) { if (!r.ok) throw new Error("Delete failed") })
                    .then(function () {
                        MessageToast.show("Record deleted")
                        oTable.getBinding("rows").refresh()
                        oTable.setSelectedIndex(-1)
                    }.bind(this))
                    .catch(function (e) { MessageToast.show("Error: " + e.message) })
                }.bind(this)
            })
        },

onLanguageChange: function (oEvent) {
    var sLocale = oEvent.getParameter("selectedItem").getKey();
    sap.ui.getCore().getConfiguration().setLanguage(sLocale);
    this.getView().setModel(
        new ResourceModel({
            bundleName: "management.i18n.i18n",
            supportedLocales: ["", "pt"],
            fallbackLocale: ""
        }), "i18n"
    );
    localStorage.setItem("app_language", sLocale);
    this.byId("languageSelect").setSelectedKey(sLocale);
},

onInit: function () {
    var sSaved = localStorage.getItem("app_language") || "en";
    var oStateModel = new sap.ui.model.json.JSONModel({ language: sSaved });
    this.getView().setModel(oStateModel, "state");

    if (sSaved === "pt") {
        sap.ui.getCore().getConfiguration().setLanguage(sSaved);
        this.getView().setModel(
            new ResourceModel({
                bundleName: "management.i18n.i18n",
                supportedLocales: ["", "pt"],
                fallbackLocale: ""
            }), "i18n"
        );
    }

    this._loadEvents();
},

// Adiciona este método ao Main.controller.js, antes do onTabSelect:

onCustomerRowSelect: function (oEvent) {
    var oTable = this.byId("customersTable");
    var iIndex = oTable.getSelectedIndex();
    if (iIndex < 0) return;
    var oContext    = oTable.getRows()[iIndex].getBindingContext();
    var iCustomerId = oContext.getProperty("CUSTOMER_ID");
    this.getOwnerComponent().getRouter().navTo("customerDetail", {
        customerId: iCustomerId
    });
},

_loadEvents: function () {
    var that = this;
    fetch("/api/events")
        .then(function (r) { return r.json(); })
        .then(function (aEvents) {
            var oModel = new sap.ui.model.json.JSONModel({ all: aEvents, filtered: aEvents });
            that.getView().setModel(oModel, "events");
        });
},
 
_applyEventFilter: function () {
    var oModel    = this.getView().getModel("events");
    var aAll      = oModel.getProperty("/all");
    var sEntity   = this.byId("evEntityFilter")  ? this.byId("evEntityFilter").getSelectedKey()  : "ALL";
    var sPhase    = this.byId("evPhaseFilter")   ? this.byId("evPhaseFilter").getSelectedKey()   : "ALL";
    var aFiltered = aAll.filter(function (ev) {
        return (sEntity === "ALL" || ev.entity === sEntity)
            && (sPhase  === "ALL" || ev.phase  === sPhase);
    });
    oModel.setProperty("/filtered", aFiltered);
},
 
onOpenEventsPanel: function () {
    var oView = this.getView();
    var that  = this;
    if (!this._oEventsPanel) {
        Fragment.load({
            id: oView.getId() + "-events",
            name: "management.view.EventsPanel",
            type: "XML",
            controller: this
        }).then(function (oPopover) {
            that._oEventsPanel = oPopover;
            oView.addDependent(oPopover);
            oPopover.openBy(oView.byId("eventsBtn"));
            that._loadEvents();
        }).catch(function (e) {
            console.error("Fragment error:", e);
        });
    } else {
        this._oEventsPanel.openBy(oView.byId("eventsBtn"));
        this._loadEvents();
    }
},
 
onCloseEventsPanel: function () {
    if (this._oEventsPanel) this._oEventsPanel.close();
},
 
onEventFilterChange: function () {
    this._applyEventFilter();
},
 
onEventToggle: function (oEvent) {
    var oSwitch  = oEvent.getSource();
    var oContext = oSwitch.getBindingContext("events");
    var oModel   = this.getView().getModel("events");
    var sId      = oContext.getProperty("id");
    var bEnabled = oEvent.getParameter("state");
 
    // optimistic update in model
    var aAll = oModel.getProperty("/all");
    aAll.forEach(function (ev) { if (ev.id === sId) ev.enabled = bEnabled; });
    oModel.setProperty("/all", aAll);
    this._applyEventFilter();
 
    // persist to backend
    fetch("/api/events/" + sId, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: bEnabled })
    }).catch(function (e) {
        sap.m.MessageToast.show("Failed to update event: " + e.message);
    });
},
 
onEnableAll: function () {
    var oModel = this.getView().getModel("events");
    var aAll   = oModel.getProperty("/all");
    aAll.forEach(function (ev) { ev.enabled = true; });
    oModel.setProperty("/all", aAll);
    this._applyEventFilter();
    aAll.forEach(function (ev) {
        fetch("/api/events/" + ev.id, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ enabled: true })
        });
    });
},
 
onDisableAll: function () {
    var oModel    = this.getView().getModel("events");
    var aAll      = oModel.getProperty("/all");
    var aFiltered = oModel.getProperty("/filtered");
    var aIds      = aFiltered.map(function (ev) { return ev.id; });
    aAll.forEach(function (ev) {
        if (aIds.indexOf(ev.id) !== -1) ev.enabled = false;
    });
    oModel.setProperty("/all", aAll);
    this._applyEventFilter();
    aIds.forEach(function (sId) {
        fetch("/api/events/" + sId, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ enabled: false })
        });
    });
},

        onTabSelect: function () {}
    })
})
