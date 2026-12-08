const bikesService = require('../services/bikes.service');

async function updateStatus(req, res) {
  res.json(await bikesService.updateStatus(req.params.id, req.body.status));
}

async function lockStatus(req, res) {
  res.json(await bikesService.getLockStatus(req.params.id));
}


async function getBikes(req, res) {
  res.json(await bikesService.listBikes(req.query));
}

async function createBike(req, res) {
  res.status(201).json(await bikesService.createBike(req.body));
}

module.exports = { updateStatus, lockStatus, getBikes, createBike };
