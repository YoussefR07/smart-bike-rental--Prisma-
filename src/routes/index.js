const router = require('express').Router();
const bikesRoutes = require('./bikes.routes');

router.get('/health', (req, res) => res.json({ status: 'ok' }));

// Other members add their mounts here as their route files get written
router.use('/bikes', bikesRoutes);

module.exports = router;