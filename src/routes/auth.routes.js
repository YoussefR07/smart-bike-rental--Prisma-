const router = require('express').Router();
const ctrl = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');

router.post('/register', ctrl.register);
router.post('/login', ctrl.login);

const passwords = require('../services/passwordReset.service');
router.post('/forgot-password', async (req, res) => {
  await passwords.requestReset(req.body ?? {});
  res.json({ message: 'If the account exists, a reset link has been sent.' });
});
router.post('/reset-password', async (req, res) => {
  await passwords.resetPassword(req.body ?? {});
  res.status(204).end();
});

// temporary test route: shows who the token belongs to
router.get('/whoami', authenticate, (req, res) => res.json(req.user));

module.exports = router;