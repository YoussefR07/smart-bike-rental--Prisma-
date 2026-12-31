const pool = require('../config/db');
const HttpError = require('../utils/httpError');

const USER_COLUMNS = 'user_id, email, full_name, phone, role, affiliation, status, created_at';

async function listUsers() {
  const { rows } = await pool.query(`SELECT ${USER_COLUMNS} FROM users ORDER BY user_id`);
  return rows;
}

async function updateUser(adminId, userId, body = {}) {
  const allowed = {
    role: ['rider', 'admin', 'company'],
    affiliation: ['student', 'staff', 'other'],
    status: ['pending', 'active', 'suspended'],
  };
  for (const [key, values] of Object.entries(allowed)) {
    if (body[key] !== undefined && !values.includes(body[key]))
      throw new HttpError(400, `Invalid ${key}`);
  }
  if (body.full_name !== undefined && !String(body.full_name).trim())
    throw new HttpError(400, 'Name cannot be empty');
  // an admin must not lock themselves out
  if (Number(userId) === Number(adminId) &&
      ((body.role && body.role !== 'admin') || body.status === 'suspended'))
    throw new HttpError(409, "You can't remove your own admin access");

  const { rows } = await pool.query(
    `UPDATE users SET full_name = COALESCE($2, full_name), phone = COALESCE($3, phone),
            role = COALESCE($4, role), affiliation = COALESCE($5, affiliation),
            status = COALESCE($6, status)
      WHERE user_id = $1 RETURNING ${USER_COLUMNS}`,
    [userId, body.full_name ?? null, body.phone ?? null, body.role ?? null,
     body.affiliation ?? null, body.status ?? null]);
  if (!rows[0]) throw new HttpError(404, 'User not found');
  return rows[0];
}

// every active ride first, then the latest finished ones
async function listRides() {
  const { rows } = await pool.query(
    `SELECT r.ride_id, r.status, r.start_time, r.distance_m, r.total_cost::float,
            u.full_name AS rider, b.bike_code,
            s.name AS start_station, e.name AS end_station,
            (r.total_cost = 0 OR EXISTS (SELECT 1 FROM payments p WHERE p.ride_id = r.ride_id
                     AND p.status IN ('succeeded', 'settled'))) AS paid
       FROM rides r
       JOIN users u ON u.user_id = r.user_id
       JOIN bikes b ON b.bike_id = r.bike_id
       JOIN stations s ON s.station_id = r.start_station_id
       LEFT JOIN stations e ON e.station_id = r.end_station_id
      ORDER BY (r.status = 'active') DESC, r.start_time DESC
      LIMIT 100`);
  return rows;
}

module.exports = { listUsers, updateUser, listRides };
