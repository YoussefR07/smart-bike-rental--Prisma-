const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { expireReservations } = require('./reservations.service');

// GET: every station + how many bikes are free there
async function listWithOccupancy({ includeInactive = false } = {}) {
  await expireReservations();
  const { rows } = await pool.query(
    `SELECT s.station_id, s.name,
            s.latitude::float AS latitude, s.longitude::float AS longitude,
            s.dock_capacity, s.min_bikes_threshold, s.max_bikes_threshold,
            s.is_active,
            COUNT(b.bike_id) FILTER (WHERE b.status = 'available')::int AS available_bikes
     FROM stations s
     LEFT JOIN bikes b ON b.current_station_id = s.station_id
     WHERE ($1 OR s.is_active)
     GROUP BY s.station_id
     ORDER BY s.station_id`,
    [includeInactive]
  );
  return rows;
}

// POST: validate, then insert
async function createStation(body) {
  const { name, latitude, longitude, dock_capacity } = body;
  // optional fields: default min = 0, default max = the station capacity
  const min = body.min_bikes_threshold ?? 0;
  const max = body.max_bikes_threshold ?? dock_capacity;

  if (typeof name !== 'string' || !name.trim())
    throw new HttpError(400, 'name is required');
  if (typeof latitude !== 'number' || latitude < -90 || latitude > 90)
    throw new HttpError(400, 'latitude must be a number between -90 and 90');
  if (typeof longitude !== 'number' || longitude < -180 || longitude > 180)
    throw new HttpError(400, 'longitude must be a number between -180 and 180');
  if (!Number.isInteger(dock_capacity) || dock_capacity <= 0)
    throw new HttpError(400, 'dock_capacity must be a positive integer');
  if (!Number.isInteger(min) || min < 0)
    throw new HttpError(400, 'min_bikes_threshold must be 0 or more');
  if (!Number.isInteger(max) || max < min || max > dock_capacity)
    throw new HttpError(400, 'max_bikes_threshold must be between min_bikes_threshold and dock_capacity');

  try {
    const { rows } = await pool.query(
      `INSERT INTO stations
         (name, latitude, longitude, dock_capacity, min_bikes_threshold, max_bikes_threshold)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING station_id, name,
                 latitude::float AS latitude, longitude::float AS longitude,
                 dock_capacity, min_bikes_threshold, max_bikes_threshold, is_active`,
      [name.trim(), latitude, longitude, dock_capacity, min, max]
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'Station already exists');
    throw err;
  }
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Invalid station id');
  return id;
}

async function listFavorites(userId) {
  const { rows } = await pool.query(
    'SELECT station_id FROM favorite_stations WHERE user_id = $1', [userId]);
  return rows.map((r) => r.station_id);
}

async function addFavorite(userId, stationId) {
  try {
    await pool.query(
      `INSERT INTO favorite_stations (user_id, station_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [userId, parseId(stationId)]);
  } catch (err) {
    if (err.code === '23503') throw new HttpError(404, 'Station not found');
    throw err;
  }
}

async function removeFavorite(userId, stationId) {
  await pool.query(
    'DELETE FROM favorite_stations WHERE user_id = $1 AND station_id = $2',
    [userId, parseId(stationId)]);
}

// DELETE: erase an unused station, deactivate one that has history
async function removeStation(stationId) {
  const id = parseId(stationId);

  const bikes = await pool.query(
    'SELECT COUNT(*)::int AS n FROM bikes WHERE current_station_id = $1 AND status <> \'retired\'', [id]);
  if (bikes.rows[0].n > 0)
    throw new HttpError(409, 'This station still has bikes. Move or retire them first.');

  await pool.query(
    "UPDATE bikes SET current_station_id = NULL WHERE current_station_id = $1 AND status = 'retired'", [id]);

  try {
    const { rowCount } = await pool.query('DELETE FROM stations WHERE station_id = $1', [id]);
    if (!rowCount) throw new HttpError(404, 'Station not found');
    return { deleted: true };
  } catch (err) {
    // 23503 / 23001: past rides or admin actions still point at it
    if (err.code !== '23503' && err.code !== '23001') throw err;
    await pool.query('UPDATE stations SET is_active = FALSE WHERE station_id = $1', [id]);
    return { deleted: false };
  }
}

async function updateStation(stationId, body = {}) {
  const id = parseId(stationId);
  const found = await pool.query('SELECT * FROM stations WHERE station_id = $1', [id]);
  if (!found.rows[0]) throw new HttpError(404, 'Station not found');

  const next = { ...found.rows[0], ...body };
  const name = String(next.name ?? '').trim();
  const lat = Number(next.latitude), lng = Number(next.longitude);
  const capacity = Number(next.dock_capacity);
  if (!name) throw new HttpError(400, 'name is required');
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180))
    throw new HttpError(400, 'Invalid location');
  if (!Number.isInteger(capacity) || capacity <= 0)
    throw new HttpError(400, 'dock_capacity must be a positive integer');

  const max = Math.min(Number(next.max_bikes_threshold), capacity);
  try {
    await pool.query(
      `UPDATE stations SET name = $2, latitude = $3, longitude = $4, dock_capacity = $5,
              max_bikes_threshold = $6, min_bikes_threshold = LEAST(min_bikes_threshold, $6),
              is_active = $7
        WHERE station_id = $1`,
      [id, name, lat, lng, capacity, max, Boolean(next.is_active)]);
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'A station with this name already exists');
    throw err;
  }
}

module.exports = { updateStation, removeStation, listWithOccupancy, createStation , listFavorites, addFavorite, removeFavorite };