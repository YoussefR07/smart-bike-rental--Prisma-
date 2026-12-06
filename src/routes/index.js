const router = require('express').Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));
router.use('/auth', require('./auth.routes'));
router.use('/bikes', require('./location.routes'));
router.use('/bikes', require('./bikes.routes'));
router.use('/rentals', require('./rentals.routes'));
router.use('/stations', require('./stations.routes'));
module.exports = router;