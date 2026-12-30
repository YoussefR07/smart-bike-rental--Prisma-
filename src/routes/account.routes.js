const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const account = require('../services/account.service');
const billing = require('../services/billing.service');

router.get('/pricing', authenticate, async (req, res) => res.json(await billing.getPricing()));

router.get('/payment-methods', authenticate, async (req, res) =>
  res.json(await account.listMethods(req.user.id)));
router.post('/payment-methods', authenticate, async (req, res) =>
  res.status(201).json(await account.addMethod(req.user.id, req.body ?? {})));
router.put('/payment-methods/:id/default', authenticate, async (req, res) => {
  await account.setDefault(req.user.id, Number(req.params.id) || 0);
  res.status(204).end();
});
router.delete('/payment-methods/:id', authenticate, async (req, res) => {
  await account.removeMethod(req.user.id, Number(req.params.id) || 0);
  res.status(204).end();
});
router.post('/rides/:id/pay', authenticate, async (req, res) => {
  await account.payRide(req.user.id, Number(req.params.id) || 0);
  res.status(204).end();
});

router.get('/notifications', authenticate, async (req, res) =>
  res.json(await account.listNotifications(req.user.id)));
router.post('/notifications/read', authenticate, async (req, res) => {
  await account.markRead(req.user.id);
  res.status(204).end();
});

module.exports = router;
