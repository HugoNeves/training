const cds = require('@sap/cds')

const ENTITY_CONFIG = {
    Customers:  { table: 'T_CUSTOMERS',   cols: ['CUSTOMER_ID','NAME','EMAIL','PHONE','SINCE'] },
    Orders:     { table: 'T_ORDERS',      cols: ['ORDER_ID','CUSTOMER_ID','ORDER_DATE','ADDRESS_ID'] },
    OrderItems: { table: 'T_ORDER_ITEMS', cols: ['ORDER_ID','ITEM_ID','PRODUCT_ID','QUANTITY'] },
    Products:   { table: 'T_PRODUCTS',    cols: ['PRODUCT_ID','DESCRIPTIONS','UNIT_PRICE','UNIT_COST','UNIT_WEIGHT'] },
    Addresses:  { table: 'T_ADDRESSES',   cols: ['CUSTOMER_ID','ADDRESS_ID','STREET','NUMBER','COMPLEMENT','ZIP_CODE'] },
    Shipping:   { table: 'T_SHIPPING',    cols: ['ZIP_CODE','SHIPPING_RATE_PER_WEIGHT'] }
}

module.exports = class ManagementService extends cds.ApplicationService {
    async init() {
        const db = await cds.connect.to('db')

        for (const [entity, { table, cols }] of Object.entries(ENTITY_CONFIG)) {
            this.on('READ', entity, async (req) => {
                const { where, limit, orderBy } = req.query.SELECT
                const q = SELECT.from(table).columns(cols)
                if (where)   q.where(where)
                if (limit)   q.SELECT.limit   = limit
                if (orderBy) q.SELECT.orderBy = orderBy
                return db.run(q)
            })

            this.on('CREATE', entity, async (req) => {
                await db.run(INSERT.into(table).entries(req.data))
                return req.data
            })
        }

        return super.init()
    }
}
