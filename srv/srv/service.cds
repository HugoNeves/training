service ManagementService @(path: '/management') {

    @cds.persistence.exists
    @cds.persistence.name: 'T_CUSTOMERS'
    entity Customers {
        key CUSTOMER_ID : Integer   @title: '{i18n>CUSTOMER_ID}';
            NAME        : String(255) @title: '{i18n>NAME}';
            EMAIL       : String(255) @title: '{i18n>EMAIL}';
            PHONE       : String(50)  @title: '{i18n>PHONE}';
            SINCE       : Date        @title: '{i18n>SINCE}';
    }

    @cds.persistence.exists
    @cds.persistence.name: 'T_ORDERS'
    entity Orders {
        key ORDER_ID    : Integer   @title: '{i18n>ORDER_ID}';
            CUSTOMER_ID : Integer   @title: '{i18n>CUSTOMER_ID}';
            ORDER_DATE  : Date      @title: '{i18n>ORDER_DATE}';
            ADDRESS_ID  : Integer   @title: '{i18n>ADDRESS_ID}';
    }

    @cds.persistence.exists
    @cds.persistence.name: 'T_ORDER_ITEMS'
    entity OrderItems {
        key ORDER_ID    : Integer   @title: '{i18n>ORDER_ID}';
        key ITEM_ID     : Integer   @title: '{i18n>ITEM_ID}';
            PRODUCT_ID  : Integer   @title: '{i18n>PRODUCT_ID}';
            QUANTITY    : Integer   @title: '{i18n>QUANTITY}';
    }

    @cds.persistence.exists
    @cds.persistence.name: 'T_PRODUCTS'
    entity Products {
        key PRODUCT_ID   : Integer    @title: '{i18n>PRODUCT_ID}';
            DESCRIPTIONS : String(255) @title: '{i18n>DESCRIPTIONS}';
            UNIT_PRICE   : Double     @title: '{i18n>UNIT_PRICE}';
            UNIT_COST    : Double     @title: '{i18n>UNIT_COST}';
            UNIT_WEIGHT  : Double     @title: '{i18n>UNIT_WEIGHT}';
    }

    @cds.persistence.exists
    @cds.persistence.name: 'T_ADDRESSES'
    entity Addresses {
        key CUSTOMER_ID : Integer    @title: '{i18n>CUSTOMER_ID}';
        key ADDRESS_ID  : Integer    @title: '{i18n>ADDRESS_ID}';
            STREET      : String(255) @title: '{i18n>STREET}';
            NUMBER      : Integer    @title: '{i18n>NUMBER}';
            COMPLEMENT  : String(255) @title: '{i18n>COMPLEMENT}';
            ZIP_CODE    : String(9)  @title: '{i18n>ZIP_CODE}';
    }

    @cds.persistence.exists
    @cds.persistence.name: 'T_SHIPPING'
    entity Shipping {
        key ZIP_CODE                 : String(9) @title: '{i18n>ZIP_CODE}';
            SHIPPING_RATE_PER_WEIGHT : Double    @title: '{i18n>SHIPPING_RATE_PER_WEIGHT}';
    }
}