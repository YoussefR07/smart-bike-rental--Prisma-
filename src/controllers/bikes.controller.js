const bikesService = require('../services/bikes.service');

async function updateStatus(req, res) {
  res.json(await bikesService.updateStatus(req.params.id, req.body.status));
}

async function lockStatus(req, res) {
  res.json(await bikesService.getLockStatus(req.params.id));
}

module.exports = { updateStatus, lockStatus };