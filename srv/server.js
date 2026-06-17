const cds = require('@sap/cds')
const express = require('express')

cds.on('bootstrap', (app) => {
    app.use(express.json())

    app.get('/api/events', (req, res) => {
        const svc = cds.services['ManagementService']
        if (!svc || !svc.EVENT_REGISTRY) return res.json([])
        res.json(Object.values(svc.EVENT_REGISTRY))
    })

    app.patch('/api/events/:id', (req, res) => {
        const svc = cds.services['ManagementService']
        if (!svc || !svc.EVENT_REGISTRY) return res.status(503).json({ error: 'Service not ready' })
        const { id } = req.params
        const { enabled } = req.body
        if (!svc.EVENT_REGISTRY[id]) return res.status(404).json({ error: 'Event not found' })
        svc.EVENT_REGISTRY[id].enabled = !!enabled
        res.json(svc.EVENT_REGISTRY[id])
    })
})

module.exports = cds.server