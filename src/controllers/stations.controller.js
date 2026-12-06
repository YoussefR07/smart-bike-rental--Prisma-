const stationsService = require('../services/stations.service');

async function list(req, res, next) {
  try {
    res.json(await stationsService.listWithOccupancy());
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const station = await stationsService.createStation(req.body);
    res.status(201).json(station);
  } catch (err) { next(err); }
}

module.exports = { list, create };