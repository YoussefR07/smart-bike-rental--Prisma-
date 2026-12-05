const router = require('express').Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));
router.use('/auth', require('./auth.routes'));
router.use('/bikes', require('./location.routes'));
router.use('/reports', require('./reports.routes'));
router.use('/admin', require('./reports.routes').adminRouter);

module.exports = router;