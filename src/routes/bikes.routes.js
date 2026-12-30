const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const deviceAuth = require('../middleware/deviceAuth');
const ctrl = require('../controllers/bikes.controller');

const router = express.Router();

// Member 4: status and lock-status
router.patch('/:id/status', authenticate, authorize('admin'), ctrl.updateStatus);
router.get('/:id/lock-status', deviceAuth, ctrl.lockStatus);

router.delete('/:id', authenticate, authorize('admin'), ctrl.removeBike);

// Other bike routes
router.get('/', authenticate, ctrl.getBikes);
router.post('/', authenticate, authorize('admin'), ctrl.createBike);

module.exports = router;
