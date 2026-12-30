const stationsService = require('../services/stations.service');

async function list(req, res, next) {
  try {
    const includeInactive = req.user.role === 'admin';
    res.json(await stationsService.listWithOccupancy({ includeInactive }));
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const station = await stationsService.createStation(req.body);
    res.status(201).json(station);
  } catch (err) { next(err); }
}

async function listFavorites(req, res, next) {
  try {
    res.json(await stationsService.listFavorites(req.user.id));
  } catch (err) { next(err); }
}

async function addFavorite(req, res, next) {
  try {
    await stationsService.addFavorite(req.user.id, req.params.id);
    res.status(204).end();
  } catch (err) { next(err); }
}

async function removeFavorite(req, res, next) {
  try {
    await stationsService.removeFavorite(req.user.id, req.params.id);
    res.status(204).end();
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    res.json(await stationsService.removeStation(req.params.id));
  } catch (err) { next(err); }
}

module.exports = { remove, list, create, listFavorites, addFavorite, removeFavorite };