const cds = require('@sap/cds')

const ENTITY_CONFIG = {
    Customers:  { table: 'ManagementService.Customers',   cols: ['CUSTOMER_ID','NAME','EMAIL','PHONE','SINCE'],                              keys: ['CUSTOMER_ID'] },
    Orders:     { table: 'ManagementService.Orders',      cols: ['ORDER_ID','CUSTOMER_ID','ORDER_DATE','ADDRESS_ID'],                        keys: ['ORDER_ID'] },
    OrderItems: { table: 'ManagementService.OrderItems',  cols: ['ORDER_ID','ITEM_ID','PRODUCT_ID','QUANTITY'],                              keys: ['ORDER_ID','ITEM_ID'] },
    Products:   { table: 'ManagementService.Products',    cols: ['PRODUCT_ID','DESCRIPTIONS','UNIT_PRICE','UNIT_COST','UNIT_WEIGHT'],        keys: ['PRODUCT_ID'] },
    Addresses:  { table: 'ManagementService.Addresses',   cols: ['CUSTOMER_ID','ADDRESS_ID','STREET','NUMBER','COMPLEMENT','ZIP_CODE'],      keys: ['CUSTOMER_ID','ADDRESS_ID'] },
    Shipping:   { table: 'ManagementService.Shipping',    cols: ['ZIP_CODE','SHIPPING_RATE_PER_WEIGHT'],                                     keys: ['ZIP_CODE'] }
}

module.exports = class ManagementService extends cds.ApplicationService {
    async init() {
        const db = await cds.connect.to('db')

        for (const [entity, { table, cols, keys }] of Object.entries(ENTITY_CONFIG)) {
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

            this.on('UPDATE', entity, async (req) => {
                await db.run(UPDATE(table).set(req.data).where(req.params[0]))
                return { ...req.params[0], ...req.data }
            })

            this.on('DELETE', entity, async (req) => {
                await db.run(DELETE.from(table).where(req.params[0]))
            })
        }

        return super.init()
    }
}
