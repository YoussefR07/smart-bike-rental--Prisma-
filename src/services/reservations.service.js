const pool = require('../config/db');
const HttpError = require('../utils/httpError');

const HOLD_MINUTES = 10;

// Releases bikes whose hold ran out. Called before anything that reads bike
// availability, and on a timer in server.js.
async function expireReservations(db = pool) {
  await db.query(
    `WITH gone AS (
       UPDATE reservations SET status = 'expired'
        WHERE status = 'active' AND expires_at <= NOW()
        RETURNING bike_id)
     UPDATE bikes SET status = 'available'
      WHERE status = 'reserved' AND bike_id IN (SELECT bike_id FROM gone)`);
}

async function getMine(userId) {
  await expireReservations();
  const { rows } = await pool.query(
    `SELECT r.reservation_id, r.bike_id, r.expires_at, b.bike_code, s.name AS station_name,
            GREATEST(0, EXTRACT(EPOCH FROM (r.expires_at - NOW())))::int AS seconds_left
       FROM reservations r
       JOIN bikes b ON b.bike_id = r.bike_id
       LEFT JOIN stations s ON s.station_id = b.current_station_id
      WHERE r.user_id = $1 AND r.status = 'active'`, [userId]);
  return rows[0] ?? null;
}

async function reserve(userId, bikeId) {
  await expireReservations();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'SELECT status FROM bikes WHERE bike_id = $1 FOR UPDATE', [bikeId]);
    if (!rows[0]) throw new HttpError(404, 'Bike not found');
    if (rows[0].status !== 'available') throw new HttpError(409, 'Bike is not available');

    const busy = await client.query(
      `SELECT EXISTS (SELECT 1 FROM rides WHERE user_id = $1 AND status = 'active') AS riding,
              EXISTS (SELECT 1 FROM reservations WHERE user_id = $1 AND status = 'active') AS holding,
              (SELECT status FROM users WHERE user_id = $1) AS account`, [userId]);
    const { riding, holding, account } = busy.rows[0];
    if (account === 'suspended') throw new HttpError(403, 'Account suspended');
    if (riding) throw new HttpError(409, 'You already have an active ride.');
    if (holding) throw new HttpError(409, 'You already have a reserved bike.');

    await client.query(
      `INSERT INTO reservations (user_id, bike_id, expires_at)
       VALUES ($1, $2, NOW() + make_interval(mins => $3))`, [userId, bikeId, HOLD_MINUTES]);
    await client.query("UPDATE bikes SET status = 'reserved' WHERE bike_id = $1", [bikeId]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
  return getMine(userId);
}

async function cancel(userId) {
  const { rowCount } = await pool.query(
    `WITH gone AS (
       UPDATE reservations SET status = 'cancelled'
        WHERE user_id = $1 AND status = 'active' RETURNING bike_id),
     freed AS (
       UPDATE bikes SET status = 'available'
        WHERE status = 'reserved' AND bike_id IN (SELECT bike_id FROM gone))
     SELECT 1 FROM gone`, [userId]);
  if (!rowCount) throw new HttpError(404, 'No active reservation');
}

// an admin changed the bike: any hold on it no longer applies
async function cancelForBike(bikeId, db = pool) {
  await db.query(
    "UPDATE reservations SET status = 'cancelled' WHERE bike_id = $1 AND status = 'active'", [bikeId]);
}

module.exports = { expireReservations, getMine, reserve, cancel, cancelForBike };
