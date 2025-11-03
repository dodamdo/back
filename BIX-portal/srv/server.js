const cds = require('@sap/cds');

cds.on('bootstrap', app => {
    app.get('/health', (req, res) => {
        res.status(200).send('OK');
    });
});

// cds.on('served', () => {
//     const app = cds.app;

//     app.use((req, res, next) => {
//         const as = req.query.__as;
//         if (!as) return next();

//         try {
//             const emp_no = req.query.__empno;

//             req.user = new cds.User({ id: as, emp_no });
//         } catch (e) {

//         }
//     })
// })

module.exports = cds.server;