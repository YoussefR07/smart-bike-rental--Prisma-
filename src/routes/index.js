const express = require('express');
const router = express.Router();

const bikesRoutes = require('./bikes.routes');
const unlockRoutes = require('./unlock.routes');
const authRoutes = require('./auth.routes');
const locationRoutes = require('./location.routes');
const reportsRoutes = require('./reports.routes');
const rentalsRoutes = require('./rentals.routes');
const stationsRoutes = require('./stations.routes');
const usersRoutes = require('./users.routes');

router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.use('/auth', authRoutes);
router.use('/bikes', bikesRoutes);
router.use('/bikes', unlockRoutes);
router.use('/bikes', locationRoutes);
router.use('/reports', reportsRoutes);
if (reportsRoutes.adminRouter) {
  router.use('/admin', reportsRoutes.adminRouter);
}
router.use('/rentals', rentalsRoutes);
router.use('/stations', stationsRoutes);
router.use('/users', usersRoutes);
router.use('/admin', require('./admin.routes'));
router.use('/', require('./account.routes'));
router.use('/', require('./features.routes'));

module.exports = router;
