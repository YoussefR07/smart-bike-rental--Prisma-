const pool = require('../config/db');
const HttpError = require('../utils/httpError');

async function rateRide(userId, rideId, { stars, comment }) {
  if (!Number.isInteger(stars) || stars < 1 || stars > 5)
    throw new HttpError(400, 'stars must be a whole number from 1 to 5');
  const text = String(comment ?? '').trim();
  if (text.length > 500) throw new HttpError(400, 'Comment must be 500 characters or less');

  const ride = await pool.query(
    "SELECT 1 FROM rides WHERE ride_id = $1 AND user_id = $2 AND status = 'completed'",
    [rideId, userId]);
  if (!ride.rowCount) throw new HttpError(404, 'Ride not found');

  const { rowCount, rows } = await pool.query(
    `INSERT INTO ride_ratings (ride_id, stars, comment) VALUES ($1, $2, $3)
     ON CONFLICT (ride_id) DO NOTHING RETURNING ride_id, stars, comment`,
    [rideId, stars, text || null]);
  if (!rowCount) throw new HttpError(409, 'You already rated this ride');
  return rows[0];
}

async function listRatings() {
  const summary = await pool.query(
    'SELECT COUNT(*)::int AS total, COALESCE(ROUND(AVG(stars), 1), 0)::float AS average FROM ride_ratings');
  const { rows } = await pool.query(
    `SELECT g.ride_id, g.stars, g.comment, g.created_at, u.full_name AS rider, b.bike_code
       FROM ride_ratings g
       JOIN rides r ON r.ride_id = g.ride_id
       JOIN users u ON u.user_id = r.user_id
       JOIN bikes b ON b.bike_id = r.bike_id
      ORDER BY g.created_at DESC
      LIMIT 100`);
  return { ...summary.rows[0], ratings: rows };
}

module.exports = { rateRide, listRatings };
