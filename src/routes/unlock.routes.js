const express = require('express');
const router = express.Router();
const { handleUnlock } = require('../controllers/unlock.controller');
const { authenticate } = require('../middleware/auth'); // <-- Added this import

// POST /api/bikes/:id/unlock
router.post('/:id/unlock', authenticate, handleUnlock); // <-- Added 'authenticate' here

module.exports = router;