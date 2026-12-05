const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const { deviceAuth } = require('../middleware/deviceAuth');
const ctrl = require('../controllers/bikes.controller');

const router = express.Router();

// Member 4: status and lock-status
router.patch('/:id/status', authenticate, authorize('admin'), ctrl.updateStatus);
router.get('/:id/lock-status', deviceAuth, ctrl.lockStatus);

// Other members add their routes below: GET /, POST /, unlock, location

module.exports = router;