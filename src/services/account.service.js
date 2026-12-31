const crypto = require('crypto');
const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { charge } = require('./billing.service');

const COLUMNS = 'payment_method_id, method_type, brand, last4, is_default';

async function listMethods(userId) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM payment_methods
      WHERE user_id = $1 AND gateway_token NOT LIKE 'removed_%'
      ORDER BY payment_method_id`, [userId]);
  return rows;
}

// Demo gateway: only a brand and the last 4 digits are ever received or stored
async function addMethod(userId, { method_type, brand, last4 }) {
  if (!['card', 'wallet'].includes(method_type)) throw new HttpError(400, 'Invalid method type');
  if (method_type === 'card' && !/^\d{4}$/.test(last4 ?? ''))
    throw new HttpError(400, 'Enter the last 4 digits only');
  const { rows } = await pool.query(
    `INSERT INTO payment_methods (user_id, method_type, gateway_token, brand, last4, is_default)
     VALUES ($1, $2, $3, $4, $5,
             NOT EXISTS (SELECT 1 FROM payment_methods WHERE user_id = $1 AND is_default))
     RETURNING ${COLUMNS}`,
    [userId, method_type, `tok_demo_${crypto.randomUUID()}`,
     method_type === 'card' ? String(brand || 'Card').slice(0, 30) : null,
     method_type === 'card' ? last4 : null]);
  return rows[0];
}

async function setDefault(userId, id) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE payment_methods SET is_default = FALSE WHERE user_id = $1', [userId]);
    const { rowCount } = await client.query(
      `UPDATE payment_methods SET is_default = TRUE
        WHERE user_id = $1 AND payment_method_id = $2 AND gateway_token NOT LIKE 'removed_%'`,
      [userId, id]);
    if (!rowCount) throw new HttpError(404, 'Payment method not found');
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function removeMethod(userId, id) {
  try {
    await pool.query(
      'DELETE FROM payment_methods WHERE user_id = $1 AND payment_method_id = $2', [userId, id]);
  } catch (err) {
    if (err.code !== '23503' && err.code !== '23001') throw err;
    // used by past payments: keep the record, hide it from the rider
    await pool.query(
      `UPDATE payment_methods SET is_default = FALSE, gateway_token = 'removed_' || gateway_token
        WHERE user_id = $1 AND payment_method_id = $2`, [userId, id]);
  }
}

async function payRide(userId, rideId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT total_cost,
              EXISTS (SELECT 1 FROM payments p WHERE p.ride_id = r.ride_id
                       AND p.status IN ('succeeded', 'settled')) AS paid
         FROM rides r
        WHERE ride_id = $1 AND user_id = $2 AND status = 'completed'
        FOR UPDATE OF r`, [rideId, userId]);
    if (!rows[0]) throw new HttpError(404, 'Ride not found');
    if (rows[0].paid || Number(rows[0].total_cost) === 0) throw new HttpError(409, 'Ride is already paid');
    if (!(await charge(rideId, userId, Number(rows[0].total_cost), client)))
      throw new HttpError(400, 'Add a payment method first');
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function listNotifications(userId) {
  const { rows } = await pool.query(
    `SELECT notification_id, body, sent_at, read_at FROM notifications
      WHERE user_id = $1 ORDER BY sent_at DESC, notification_id DESC LIMIT 50`, [userId]);
  return rows;
}

async function markRead(userId) {
  await pool.query(
    'UPDATE notifications SET read_at = GREATEST(NOW()::timestamp, sent_at) WHERE user_id = $1 AND read_at IS NULL',
    [userId]);
}

module.exports = { listMethods, addMethod, setDefault, removeMethod, payRide, listNotifications, markRead };
