const router = require('express').Router();
const ctrl = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');

router.post('/register', ctrl.register);
router.post('/login', ctrl.login);

// temporary test route: shows who the token belongs to
router.get('/whoami', authenticate, (req, res) => res.json(req.user));

module.exports = router;