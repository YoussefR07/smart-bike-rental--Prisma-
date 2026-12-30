const pool = require('../config/db');
const HttpError = require('../utils/httpError');

async function getPricing(db = pool) {
  const { rows } = await db.query(
    'SELECT base_fare::float, price_per_km::float FROM pricing_settings WHERE id = 1');
  return rows[0] ?? { base_fare: 0, price_per_km: 0 };
}

async function updatePricing({ base_fare, price_per_km }) {
  const valid = (n) => typeof n === 'number' && n >= 0 && n <= 10000;
  if (!valid(base_fare) || !valid(price_per_km))
    throw new HttpError(400, 'base_fare and price_per_km must be numbers from 0 to 10000');
  await pool.query(
    'UPDATE pricing_settings SET base_fare = $1, price_per_km = $2, updated_at = NOW() WHERE id = 1',
    [base_fare, price_per_km]);
  return getPricing();
}

function notify(userId, body, db = pool) {
  return db.query(
    "INSERT INTO notifications (user_id, type, body) VALUES ($1, 'info', $2)", [userId, body]);
}

// simulated charge on the rider's default method; returns false if there is none
async function charge(rideId, userId, amount, db = pool) {
  const { rows } = await db.query(
    'SELECT payment_method_id FROM payment_methods WHERE user_id = $1 AND is_default', [userId]);
  if (!rows[0] || !(amount > 0)) return false;
  await db.query(
    `INSERT INTO payments (ride_id, payment_method_id, amount, status, attempt_no)
     SELECT $1, $2, $3, 'succeeded', COALESCE(MAX(attempt_no), 0) + 1
       FROM payments WHERE ride_id = $1`,
    [rideId, rows[0].payment_method_id, amount]);
  return true;
}

module.exports = { getPricing, updatePricing, notify, charge };
