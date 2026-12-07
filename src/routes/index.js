const router = require('express').Router();
const bikesRoutes = require('./bikes.routes');

router.get('/health', (req, res) => res.json({ status: 'ok' }));

// Other members add their mounts here as their route files get written
router.use('/bikes', bikesRoutes);

module.exports = router;
const unlockRoutes = require('./unlock.routes'); 
router.get('/health', (req, res) => res.json({ status: 'ok' }));
router.use('/auth', require('./auth.routes'));
router.use('/bikes', unlockRoutes); 
router.use('/bikes', require('./location.routes'));
router.use('/reports', require('./reports.routes'));
router.use('/admin', require('./reports.routes').adminRouter);
router.use('/bikes', require('./bikes.routes'));
router.use('/rentals', require('./rentals.routes'));
router.use('/stations', require('./stations.routes'));
router.use('/users', require('./users.routes'));
module.exports = router;
