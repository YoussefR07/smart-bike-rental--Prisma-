const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const ctrl = require('../controllers/users.controller');

router.get('/me', authenticate, ctrl.getMe);
router.patch('/me', authenticate, ctrl.updateMe);
router.get('/me/stats', authenticate, ctrl.getMyStats);

module.exports = router;