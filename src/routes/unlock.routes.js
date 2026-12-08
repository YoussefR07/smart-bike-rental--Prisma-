const express = require('express');
const router = express.Router();
const { handleUnlock } = require('../controllers/unlock.controller');
const { authenticate, authorize } = require('../middleware/auth');

// POST /api/bikes/:id/unlock
router.post('/:id/unlock', authenticate, authorize('rider'), handleUnlock);

module.exports = router;
