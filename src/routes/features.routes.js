const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const reservations = require('../services/reservations.service');
const subscriptions = require('../services/subscriptions.service');
const ratings = require('../services/ratings.service');
const { getLeaderboard } = require('../services/leaderboard.service');

const id = (value) => Number(value) || 0;

router.get('/reservations/me', authenticate, async (req, res) =>
  res.json(await reservations.getMine(req.user.id)));
router.delete('/reservations/me', authenticate, async (req, res) => {
  await reservations.cancel(req.user.id);
  res.status(204).end();
});
router.post('/bikes/:id/reserve', authenticate, async (req, res) =>
  res.status(201).json(await reservations.reserve(req.user.id, id(req.params.id))));

router.get('/subscriptions', authenticate, async (req, res) =>
  res.json(await subscriptions.overview(req.user.id)));
router.post('/subscriptions', authenticate, async (req, res) =>
  res.status(201).json(await subscriptions.subscribe(req.user.id, id(req.body?.pricing_plan_id))));

router.post('/rides/:id/rating', authenticate, async (req, res) =>
  res.status(201).json(await ratings.rateRide(req.user.id, id(req.params.id), req.body ?? {})));

router.get('/leaderboard', authenticate, async (req, res) =>
  res.json(await getLeaderboard(req.user.id)));

module.exports = router;
