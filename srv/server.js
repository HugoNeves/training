const cds = require('@sap/cds')

cds.on('bootstrap', app => {
    app.get('/', (req, res) => {
        res.redirect('/management/webapp/index.html')
    })
})

module.exports = cds.server