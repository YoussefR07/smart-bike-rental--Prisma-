const router = require('express').Router();

const { authenticate } = require('../middleware/auth');
const rentalsController = require('../controllers/rentals.controller');

router.get('/history', authenticate, rentalsController.getRideHistory);

router.post('/:id/end', authenticate, rentalsController.endRide);

module.exports = router;