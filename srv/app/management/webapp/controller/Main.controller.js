sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/Input",
    "sap/m/Label",
    "sap/m/VBox",
    "sap/m/MessageToast"
], function (Controller, Filter, FilterOperator, Dialog, Button, Input, Label, VBox, MessageToast) {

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

    var mFormFields = {
    Customers: [
        { id: "CUSTOMER_ID", label: "Customer ID", required: true, autoId: true },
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

        onAdd: function () {
    var sEntity = this.byId("tabBar").getSelectedKey()
    this._sCurrentEntity = sEntity
    this._aInputs = []

    var aItems = []
    mFormFields[sEntity].forEach(function (oField) {
        aItems.push(new Label({ text: oField.label, required: !!oField.required }))
        var oInput = new Input({ placeholder: oField.label, width: "100%" })

        if (oField.autoDate) {
            oInput.setValue(new Date().toISOString().split("T")[0])
        }

        this._aInputs.push({ field: oField, input: oInput })
        aItems.push(oInput)
    }.bind(this))

    var oDialog = new Dialog({
        title: "New " + sEntity,
        contentWidth: "380px",
        content: [new VBox({ items: aItems }).addStyleClass("sapUiSmallMargin")],
        beginButton: new Button({ text: "Save", type: "Emphasized", press: this.onSaveNew.bind(this) }),
        endButton:   new Button({ text: "Cancel", press: function () { oDialog.close() } }),
        afterClose:  function () { oDialog.destroy() }
    })

    this.getView().addDependent(oDialog)
    this._oAddDialog = oDialog
    oDialog.open()

    this._prefillIds(sEntity)   // ← fetch max IDs async after dialog opens
},

_prefillIds: function (sEntity) {
    mFormFields[sEntity]
        .filter(function (f) { return f.autoId })
        .forEach(function (oField) {
            fetch("/management/" + sEntity + "?$orderby=" + oField.id + "%20desc&$top=1&$select=" + oField.id)
                .then(function (res) { return res.json() })
                .then(function (data) {
                    var aRows = data.value || []
                    var nMax  = aRows.length > 0 ? (parseInt(aRows[0][oField.id]) || 0) : 0
                    var oEntry = this._aInputs.find(function (i) { return i.field.id === oField.id })
                    if (oEntry) oEntry.input.setValue(String(nMax + 1))
                }.bind(this))
                .catch(function () {})
        }.bind(this))
},


        onSaveNew: function () {
            var oData = {}
            this._aInputs.forEach(function (oItem) {
                var sVal = oItem.input.getValue()
                oData[oItem.field.id] = sVal !== "" ? sVal : null
            })

            fetch("/management/" + this._sCurrentEntity, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(oData)
            })
            .then(function (res) {
                if (!res.ok) return res.text().then(function (t) { throw new Error(t) })
                return res.json()
            })
            .then(function () {
                MessageToast.show("Record created successfully")
                this._oAddDialog.close()
                this.byId(mTableIds[this._sCurrentEntity]).getBinding("rows").refresh()
            }.bind(this))
            .catch(function (err) {
                MessageToast.show("Error: " + err.message)
            })
        },

        onTabSelect: function () {}
    })
})
