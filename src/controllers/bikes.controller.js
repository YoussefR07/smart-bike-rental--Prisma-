const bikesService = require('../services/bikes.service');
async function updateStatus(req, res, next) {
  try {
    const result = await bikesService.updateStatus(req.params.id, req.body.status);
    res.json(result);
  } catch (err) {
    if (err.statusCode || err.status) {
      return res.status(err.statusCode || err.status).json({ error: err.message });
    }
    next ? next(err) : res.status(500).json({ error: err.message });
  }
}

async function lockStatus(req, res, next) {
  try {
    const result = await bikesService.getLockStatus(req.params.id);
    res.json(result);
  } catch (err) {
    if (err.statusCode || err.status) {
      return res.status(err.statusCode || err.status).json({ error: err.message });
    }
    next ? next(err) : res.status(500).json({ error: err.message });
  }
}

async function getBikes(req, res) {
  try {
    const bikes = await bikesService.listBikes(req.query, { includeRetired: req.user.role === 'admin' });
    res.json(bikes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createBike(req, res) {
  try {
    const { bike_code, current_station_id } = req.body;

    if (!bike_code || !current_station_id) {
      return res.status(400).json({ error: 'bike_code and current_station_id are required' });
    }
    if (!/^[A-Za-z0-9]{4}$/.test(bike_code)) {
      return res.status(400).json({ error: 'bike_code must be exactly 4 letters or numbers' });
    }

    const bike = await bikesService.createBike({ bike_code, current_station_id });
    res.status(201).json(bike);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A bike with this code already exists' });
    }
    if (err.code === '23503') {
      return res.status(400).json({ error: 'Station does not exist' });
    }
    res.status(500).json({ error: err.message });
  }
}

async function removeBike(req, res, next) {
  try {
    res.json(await bikesService.removeBike(req.params.id));
  } catch (err) { next(err); }
}

module.exports = { removeBike, updateStatus, lockStatus, getBikes, createBike };
