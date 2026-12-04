
const router = require('express').Router();
const ctrl = require('../controllers/location.controller');
const deviceAuth = require('../middleware/deviceAuth');
const { authenticate } = require('../middleware/auth');

// Device sends the bike's latest GPS coordinates
router.post('/:id/location', deviceAuth, ctrl.updateLocation);

// Authenticated user retrieves the bike's location
router.get('/:id/location', authenticate, ctrl.getLocation);

module.exports = router;
