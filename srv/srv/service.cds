service ManagementService @(path: '/management') {

    entity Customers {
        key CUSTOMER_ID : Integer;
        NAME            : String(255);
        EMAIL           : String(255);
        PHONE           : String(50);
        SINCE           : Date;
    }

    entity Orders {
        key ORDER_ID    : Integer;
        CUSTOMER_ID     : Integer;
        ORDER_DATE      : Date;
        ADDRESS_ID      : Integer;
    }

    entity OrderItems {
        key ORDER_ID    : Integer;
        key ITEM_ID     : Integer;
        PRODUCT_ID      : Integer;
        QUANTITY        : Integer;
    }

    entity Products {
        key PRODUCT_ID  : Integer;
        DESCRIPTIONS    : String(255);
        UNIT_PRICE      : Double;
        UNIT_COST       : Double;
        UNIT_WEIGHT     : Double;
    }

    entity Addresses {
        key CUSTOMER_ID : Integer;
        key ADDRESS_ID  : Integer;
        STREET          : String(255);
        NUMBER          : Integer;
        COMPLEMENT      : String(255);
        ZIP_CODE        : String(9);
    }

    entity Shipping {
        key ZIP_CODE                : String(9);
        SHIPPING_RATE_PER_WEIGHT    : Double;
    }
}
