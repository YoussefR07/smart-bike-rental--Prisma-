const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { notify } = require('./billing.service');

const DAYS = { daily: 1, weekly: 7, monthly: 30 };

const FINAL_PRICE = `ROUND(price * (1 - CASE
    WHEN discount_valid_until IS NULL OR discount_valid_until >= CURRENT_DATE
    THEN discount_percent ELSE 0 END / 100), 2)`;

async function getActive(userId, db = pool) {
  const { rows } = await db.query(
    `SELECT s.subscription_id, s.pricing_plan_id, p.name, p.duration_type,
            s.price_paid::float AS price_paid, s.starts_at, s.ends_at
       FROM subscriptions s
       JOIN pricing_plans p ON p.pricing_plan_id = s.pricing_plan_id
      WHERE s.user_id = $1 AND s.starts_at <= NOW() AND s.ends_at > NOW()
      ORDER BY s.ends_at DESC LIMIT 1`, [userId]);
  return rows[0] ?? null;
}

// plans for the rider's own category (student, staff or other)
async function overview(userId) {
  const { rows } = await pool.query(
    `WITH plans AS (
       SELECT DISTINCT ON (rider_category, duration_type)
              pricing_plan_id, name, duration_type, rider_category,
              ${FINAL_PRICE}::float AS final_price
         FROM pricing_plans
        WHERE is_active AND duration_type <> 'per_ride'
        ORDER BY rider_category, duration_type, pricing_plan_id)
     SELECT p.pricing_plan_id, p.name, p.duration_type, p.rider_category, p.final_price,
            o.final_price AS standard_price
       FROM plans p
       LEFT JOIN plans o ON o.duration_type = p.duration_type AND o.rider_category = 'other'
      WHERE p.rider_category = (SELECT affiliation FROM users WHERE user_id = $1)
      ORDER BY array_position(ARRAY['daily', 'weekly', 'monthly']::varchar[], p.duration_type)`,
    [userId]);
  return { plans: rows, active: await getActive(userId) };
}

// Demo gateway: the default payment method is recorded, no money moves
async function subscribe(userId, planId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // lock the rider so two clicks can't buy two passes
    const user = (await client.query(
      'SELECT affiliation, status FROM users WHERE user_id = $1 FOR UPDATE', [userId])).rows[0];
    if (user?.status === 'suspended') throw new HttpError(403, 'Account suspended');

    const { rows } = await client.query(
      `SELECT duration_type, rider_category, ${FINAL_PRICE}::float AS final_price
         FROM pricing_plans
        WHERE pricing_plan_id = $1 AND is_active AND duration_type <> 'per_ride'`, [planId]);
    const plan = rows[0];
    if (!plan) throw new HttpError(404, 'Plan not found');
    if (plan.rider_category !== user.affiliation)
      throw new HttpError(403, 'This plan is not available for your account');
    if (await getActive(userId, client))
      throw new HttpError(409, 'You already have an active subscription');

    const method = (await client.query(
      'SELECT payment_method_id FROM payment_methods WHERE user_id = $1 AND is_default', [userId])).rows[0];
    if (!method) throw new HttpError(400, 'Add a payment method first');

    await client.query(
      `INSERT INTO subscriptions (user_id, pricing_plan_id, payment_method_id, price_paid, ends_at)
       VALUES ($1, $2, $3, $4, NOW() + make_interval(days => $5))`,
      [userId, planId, method.payment_method_id, plan.final_price, DAYS[plan.duration_type]]);
    await notify(userId,
      `Your ${plan.duration_type} subscription is active. Paid ${plan.final_price.toFixed(2)} EGP.`, client);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
  return getActive(userId);
}

module.exports = { getActive, overview, subscribe };
