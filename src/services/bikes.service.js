const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { positiveId } = require('../utils/validation');

// Admins can set these. 'in_use' is only set by unlock and end-ride.
const ADMIN_STATUSES = ['available', 'maintenance', 'reserved', 'retired'];

async function updateStatus(bikeId, status) {
  bikeId = positiveId(bikeId, 'bike ID');
  if (!ADMIN_STATUSES.includes(status)) throw new HttpError(400, 'Invalid status');

  // Keep the availability check in the write so a concurrent unlock cannot be overwritten.
  const updated = await pool.query(
    "UPDATE bikes SET status = $2 WHERE bike_id = $1 AND status <> 'in_use' RETURNING bike_id, status",
    [bikeId, status]
  );
  if (updated.rows[0]) return updated.rows[0];
  const { rows } = await pool.query('SELECT bike_id FROM bikes WHERE bike_id = $1', [bikeId]);
  if (!rows[0]) throw new HttpError(404, 'Bike not found');
  throw new HttpError(409, 'Bike is in use');
}

async function getLockStatus(bikeId) {
  bikeId = positiveId(bikeId, 'bike ID');
  const { rows } = await pool.query('SELECT lock_state FROM bikes WHERE bike_id = $1', [bikeId]);
  if (!rows[0]) throw new HttpError(404, 'Bike not found');
  return { command: rows[0].lock_state === 'UNLOCKED' ? 'UNLOCK' : 'LOCK' };
}



async function listBikes({ status, station_id }) {
  if (status !== undefined && ![...ADMIN_STATUSES, 'in_use'].includes(status)) {
    throw new HttpError(400, 'Invalid status filter');
  }
  if (station_id !== undefined) station_id = positiveId(station_id, 'station_id');
  const { rows } = await pool.query(
    `SELECT * FROM bikes
     WHERE ($1::text IS NULL OR status = $1)
       AND ($2::int  IS NULL OR current_station_id = $2)
     ORDER BY bike_id`,
    [status || null, station_id || null]
  );
  return rows;
}

async function createBike({ bike_code, current_station_id }) {
  if (typeof bike_code !== 'string' || !/^[A-Za-z0-9]{4}$/.test(bike_code)) {
    throw new HttpError(400, 'bike_code must contain exactly four letters or digits');
  }
  current_station_id = positiveId(current_station_id, 'current_station_id');
  const qr_code = `QR-GIU-${bike_code}`;
  const { rows } = await pool.query(
    `INSERT INTO bikes (bike_code, qr_code, status, current_station_id, lock_state)
     VALUES ($1, $2, 'available', $3, 'LOCKED')
     RETURNING *`,
    [bike_code, qr_code, current_station_id]
  );
  return rows[0];
}

module.exports = { updateStatus, getLockStatus, listBikes, createBike };
