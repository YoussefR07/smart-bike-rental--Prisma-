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