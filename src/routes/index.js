const router = require('express').Router();
const unlockRoutes = require('./unlock.routes'); //new change
router.get('/health', (req, res) => res.json({ status: 'ok' }));
router.use('/auth', require('./auth.routes'));
router.use('/bikes', unlockRoutes); //new change
module.exports = router;