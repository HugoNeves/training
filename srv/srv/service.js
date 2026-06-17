const cds = require('@sap/cds')

const ENTITY_CONFIG = {
    Customers:  { table: 'T_CUSTOMERS',   cols: ['CUSTOMER_ID','NAME','EMAIL','PHONE','SINCE'],                              keys: ['CUSTOMER_ID'] },
    Orders:     { table: 'T_ORDERS',      cols: ['ORDER_ID','CUSTOMER_ID','ORDER_DATE','ADDRESS_ID'],                        keys: ['ORDER_ID'] },
    OrderItems: { table: 'T_ORDER_ITEMS', cols: ['ORDER_ID','ITEM_ID','PRODUCT_ID','QUANTITY'],                              keys: ['ORDER_ID','ITEM_ID'] },
    Products:   { table: 'T_PRODUCTS',    cols: ['PRODUCT_ID','DESCRIPTIONS','UNIT_PRICE','UNIT_COST','UNIT_WEIGHT'],        keys: ['PRODUCT_ID'] },
    Addresses:  { table: 'T_ADDRESSES',   cols: ['CUSTOMER_ID','ADDRESS_ID','STREET','NUMBER','COMPLEMENT','ZIP_CODE'],      keys: ['CUSTOMER_ID','ADDRESS_ID'] },
    Shipping:   { table: 'T_SHIPPING',    cols: ['ZIP_CODE','SHIPPING_RATE_PER_WEIGHT'],                                     keys: ['ZIP_CODE'] }
}

// ── Event registry ─────────────────────────────────────────────────────────────
// Each event has: enabled (bool), phase (BEFORE/ON/AFTER), operation, entity, description
const EVENT_REGISTRY = {}

function registerEvent(id, phase, operation, entity, description) {
    EVENT_REGISTRY[id] = { id, phase, operation, entity, description, enabled: true }
}

function isEnabled(id) {
    return EVENT_REGISTRY[id]?.enabled !== false
}

// Register all events upfront so the UI can show them
for (const entity of Object.keys(ENTITY_CONFIG)) {
    for (const op of ['READ', 'CREATE', 'UPDATE', 'DELETE']) {
        const descriptions = {
            READ:   `BEFORE READ on ${entity}: runs before data is fetched. Used for authorization checks, input validation, or logging.`,
            CREATE: `BEFORE CREATE on ${entity}: runs before a new record is inserted. Used to validate or enrich incoming data.`,
            UPDATE: `BEFORE UPDATE on ${entity}: runs before a record is modified. Used to check constraints or audit changes.`,
            DELETE: `BEFORE DELETE on ${entity}: runs before a record is removed. Used to enforce referential integrity.`
        }
        registerEvent(`BEFORE_${op}_${entity}`, 'BEFORE', op, entity, descriptions[op])
    }
    for (const op of ['READ', 'CREATE', 'UPDATE', 'DELETE']) {
        const descriptions = {
            READ:   `ON READ on ${entity}: the main handler that fetches data from the database and returns it to the client.`,
            CREATE: `ON CREATE on ${entity}: the main handler that inserts a new record into the database.`,
            UPDATE: `ON UPDATE on ${entity}: the main handler that applies changes to an existing record in the database.`,
            DELETE: `ON DELETE on ${entity}: the main handler that removes a record from the database.`
        }
        registerEvent(`ON_${op}_${entity}`, 'ON', op, entity, descriptions[op])
    }
    for (const op of ['READ', 'CREATE', 'UPDATE', 'DELETE']) {
        const descriptions = {
            READ:   `AFTER READ on ${entity}: runs after data is fetched. Used to transform results, add computed fields, or log access.`,
            CREATE: `AFTER CREATE on ${entity}: runs after a record is inserted. Used to trigger side effects like notifications or audit logs.`,
            UPDATE: `AFTER UPDATE on ${entity}: runs after a record is modified. Used to sync related data or send notifications.`,
            DELETE: `AFTER DELETE on ${entity}: runs after a record is removed. Used to clean up related data or log the deletion.`
        }
        registerEvent(`AFTER_${op}_${entity}`, 'AFTER', op, entity, descriptions[op])
    }
}

// ── Disabled event error ───────────────────────────────────────────────────────
function disabledError(phase, op, entity) {
    const ev = EVENT_REGISTRY[`${phase}_${op}_${entity}`]
    const msg = ev
        ? `[Event Disabled] ${phase} ${op} on ${entity} is currently disabled.\n\nWhat this event does:\n${ev.description}`
        : `[Event Disabled] ${phase} ${op} on ${entity} is currently disabled.`
    const err = new Error(msg)
    err.statusCode = 503
    return err
}

module.exports = class ManagementService extends cds.ApplicationService {
    async init() {
        const db = await cds.connect.to('db')

        // ── REST endpoints via cds.on('listening') ─────────────────────────
        cds.on('listening', () => {
            const app = cds.app
            const express = require('express')
            app.use(express.json())

            app.get('/management/api/events', (req, res) => {
                res.json(Object.values(EVENT_REGISTRY))
            })

            app.patch('/management/api/events/:id', (req, res) => {
                const { id } = req.params
                const { enabled } = req.body
                if (!EVENT_REGISTRY[id]) return res.status(404).json({ error: 'Event not found' })
                EVENT_REGISTRY[id].enabled = !!enabled
                res.json(EVENT_REGISTRY[id])
            })
        })

        // ── Register handlers per entity ───────────────────────────────────────
        for (const [entity, { table, cols, keys }] of Object.entries(ENTITY_CONFIG)) {

            // BEFORE hooks
            this.before('READ', entity, async (req) => {
                if (!isEnabled(`BEFORE_READ_${entity}`)) throw disabledError('BEFORE', 'READ', entity)
                // example: log the incoming request
                cds.log('events').debug(`BEFORE READ ${entity}`, req.query.SELECT?.where)
            })
            this.before('CREATE', entity, async (req) => {
                if (!isEnabled(`BEFORE_CREATE_${entity}`)) throw disabledError('BEFORE', 'CREATE', entity)
                cds.log('events').debug(`BEFORE CREATE ${entity}`, req.data)
            })
            this.before('UPDATE', entity, async (req) => {
                if (!isEnabled(`BEFORE_UPDATE_${entity}`)) throw disabledError('BEFORE', 'UPDATE', entity)
                cds.log('events').debug(`BEFORE UPDATE ${entity}`, req.params)
            })
            this.before('DELETE', entity, async (req) => {
                if (!isEnabled(`BEFORE_DELETE_${entity}`)) throw disabledError('BEFORE', 'DELETE', entity)
                cds.log('events').debug(`BEFORE DELETE ${entity}`, req.params)
            })

            // ON handlers (main logic)
            this.on('READ', entity, async (req) => {
                if (!isEnabled(`ON_READ_${entity}`)) throw disabledError('ON', 'READ', entity)

                const { where, limit, orderBy, one } = req.query.SELECT
                const q = SELECT.from(table).columns(cols)

                if (req.params?.length > 0) {
                    const keyParam = req.params[0]
                    keys.forEach(k => {
                        const val = typeof keyParam === 'object' ? keyParam[k] : keyParam
                        q.where(`${k} =`, val)
                    })
                } else if (where) {
                    q.where(where)
                }

                if (limit)   q.SELECT.limit   = limit
                if (orderBy) q.SELECT.orderBy = orderBy

                const result = await db.run(q)
                if (one) return result[0] ?? null
                return result
            })

            this.on('CREATE', entity, async (req) => {
                if (!isEnabled(`ON_CREATE_${entity}`)) throw disabledError('ON', 'CREATE', entity)
                await db.run(INSERT.into(table).entries(req.data))
                return req.data
            })

            this.on('UPDATE', entity, async (req) => {
                if (!isEnabled(`ON_UPDATE_${entity}`)) throw disabledError('ON', 'UPDATE', entity)
                await db.run(UPDATE(table).set(req.data).where(req.params[0]))
                return { ...req.params[0], ...req.data }
            })

            this.on('DELETE', entity, async (req) => {
                if (!isEnabled(`ON_DELETE_${entity}`)) throw disabledError('ON', 'DELETE', entity)
                await db.run(DELETE.from(table).where(req.params[0]))
            })

            // AFTER hooks
            this.after('READ', entity, async (results, req) => {
                if (!isEnabled(`AFTER_READ_${entity}`)) throw disabledError('AFTER', 'READ', entity)
                cds.log('events').debug(`AFTER READ ${entity} → ${Array.isArray(results) ? results.length : 1} record(s)`)
            })
            this.after('CREATE', entity, async (result, req) => {
                if (!isEnabled(`AFTER_CREATE_${entity}`)) throw disabledError('AFTER', 'CREATE', entity)
                cds.log('events').debug(`AFTER CREATE ${entity}`, result)
            })
            this.after('UPDATE', entity, async (result, req) => {
                if (!isEnabled(`AFTER_UPDATE_${entity}`)) throw disabledError('AFTER', 'UPDATE', entity)
                cds.log('events').debug(`AFTER UPDATE ${entity}`, result)
            })
            this.after('DELETE', entity, async (result, req) => {
                if (!isEnabled(`AFTER_DELETE_${entity}`)) throw disabledError('AFTER', 'DELETE', entity)
                cds.log('events').debug(`AFTER DELETE ${entity}`)
            })
        }

        this.EVENT_REGISTRY = EVENT_REGISTRY

        return super.init()
    }
}