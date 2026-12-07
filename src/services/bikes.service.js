const pool = require('../config/db');
const HttpError = require('../utils/httpError');

// Admins can set these. 'in_use' is only set by unlock and end-ride.
const ADMIN_STATUSES = ['available', 'maintenance', 'reserved', 'retired'];

async function updateStatus(bikeId, status) {
  if (!ADMIN_STATUSES.includes(status)) throw new HttpError(400, 'Invalid status');

  const { rows } = await pool.query('SELECT status FROM bikes WHERE bike_id = $1', [bikeId]);
  if (!rows[0]) throw new HttpError(404, 'Bike not found');
  if (rows[0].status === 'in_use') throw new HttpError(409, 'Bike is in use');

  const updated = await pool.query(
    'UPDATE bikes SET status = $2 WHERE bike_id = $1 RETURNING bike_id, status',
    [bikeId, status]
  );
  return updated.rows[0];
}

async function getLockStatus(bikeId) {
  const { rows } = await pool.query('SELECT lock_state FROM bikes WHERE bike_id = $1', [bikeId]);
  if (!rows[0]) throw new HttpError(404, 'Bike not found');
  return { command: rows[0].lock_state === 'UNLOCKED' ? 'UNLOCK' : 'LOCK' };
}

module.exports = { updateStatus, getLockStatus };
const pool = require('../config/db'); // check the real file name in src/config

async function listBikes({ status, station_id }) {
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
  const qr_code = `QR-GIU-${bike_code}`;
  const { rows } = await pool.query(
    `INSERT INTO bikes (bike_code, qr_code, status, current_station_id, lock_state)
     VALUES ($1, $2, 'available', $3, 'LOCKED')
     RETURNING *`,
    [bike_code, qr_code, current_station_id]
  );
  return rows[0];
}

module.exports = { listBikes, createBike };
