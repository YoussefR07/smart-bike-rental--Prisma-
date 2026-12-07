const router = require('express').Router();
const bikesController = require('../controllers/bikes.controller');

router.get('/', bikesController.getBikes);
router.post('/', bikesController.createBike);

module.exports = router;