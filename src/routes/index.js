const router = require('express').Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));
router.use('/auth', require('./auth.routes'));
router.use('/bikes', require('./location.routes'));
router.use('/rentals', require('./rentals.routes'));

module.exports = router;