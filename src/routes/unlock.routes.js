const express = require('express');
const router = express.Router();
const { handleUnlock } = require('../controllers/unlock.controller');

// POST /api/bikes/:id/unlock
router.post('/:id/unlock', handleUnlock);

module.exports = router;