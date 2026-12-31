const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const admin = require('../services/admin.service');
const billing = require('../services/billing.service');
const rentals = require('../services/rentals.service');

const ratings = require('../services/ratings.service');
const alerts = require('../services/alerts.service');

const guard = [authenticate, authorize('admin')];

router.get('/users', guard, async (req, res) => res.json(await admin.listUsers()));
router.patch('/users/:id', guard, async (req, res) =>
  res.json(await admin.updateUser(req.user.id, Number(req.params.id) || 0, req.body)));
router.get('/rides', guard, async (req, res) => res.json(await admin.listRides()));
router.post('/rides/:id/end', guard, async (req, res) =>
  res.json(await rentals.endRide(Number(req.params.id) || 0, null,
    Number(req.body?.end_station_id) || null)));
router.put('/pricing', guard, async (req, res) =>
  res.json(await billing.updatePricing(req.body ?? {})));

router.get('/ratings', guard, async (req, res) => res.json(await ratings.listRatings()));
router.get('/alerts', guard, async (req, res) => res.json(await alerts.listAlerts()));
router.post('/relocate', guard, async (req, res) =>
  res.json(await alerts.relocate(req.user.id, req.body ?? {})));

module.exports = router;
