const pool = require('../config/db');
const HttpError = require('../utils/httpError');

const PROFILE_COLUMNS =
  'user_id, email, full_name, phone, role, created_at';

// GET /users/me
async function getProfile(userId) {
  const { rows } = await pool.query(
    `SELECT ${PROFILE_COLUMNS} FROM users WHERE user_id = $1`,
    [userId]
  );
  if (!rows[0]) throw new HttpError(404, 'User not found');
  return rows[0];
}

// PATCH /users/me
async function updateProfile(userId, { full_name, phone }) {
  if (full_name === undefined && phone === undefined) {
    throw new HttpError(400, 'Nothing to update');
  }
  if (full_name !== undefined && !String(full_name).trim()) {
    throw new HttpError(400, 'Name cannot be empty');
  }

  const { rows } = await pool.query(
    `UPDATE users
        SET full_name = COALESCE($2, full_name),
            phone     = COALESCE($3, phone)
      WHERE user_id = $1
      RETURNING ${PROFILE_COLUMNS}`,
    [userId, full_name ?? null, phone ?? null]
  );
  if (!rows[0]) throw new HttpError(404, 'User not found');
  return rows[0];
}

// GET /users/me/stats
async function getStats(userId) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int                               AS total_rides,
            COALESCE(SUM(distance_m), 0)::float / 1000  AS total_km,
            COALESCE(SUM(co2_saved_g), 0)::float        AS total_co2_saved_g,
            COALESCE(SUM(calories_burned), 0)::float    AS total_kcal
       FROM rides
      WHERE user_id = $1 AND end_time IS NOT NULL`,
    [userId]
  );
  return rows[0];
}

module.exports = { getProfile, updateProfile, getStats };