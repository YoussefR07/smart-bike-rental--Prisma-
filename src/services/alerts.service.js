const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { expireReservations } = require('./reservations.service');

// "low": free bikes at or under the station minimum.
// "full": docked bikes at or over the station maximum.
const OCCUPANCY = `
  SELECT s.station_id, s.name, s.dock_capacity, s.min_bikes_threshold, s.max_bikes_threshold,
         COUNT(b.bike_id) FILTER (WHERE b.status = 'available')::int AS available_bikes,
         COUNT(b.bike_id)::int AS docked_bikes
    FROM stations s
    LEFT JOIN bikes b ON b.current_station_id = s.station_id AND b.status <> 'retired'
   WHERE s.is_active
   GROUP BY s.station_id
   ORDER BY s.station_id`;

async function listAlerts() {
  await expireReservations();
  const { rows } = await pool.query(OCCUPANCY);
  const alerts = rows.flatMap((s) => {
    if (s.docked_bikes >= s.max_bikes_threshold) return [{ ...s, type: 'full' }];
    if (s.available_bikes <= s.min_bikes_threshold) return [{ ...s, type: 'low' }];
    return [];
  });
  return { alerts, stations: rows };
}

// Tells every admin when a station has just reached its limit.
// `change` is what happened there: a bike 'left' or 'arrived'.
async function alertAdmins(stationId, change, db) {
  if (!stationId) return;
  const { rows } = await db.query(
    `SELECT s.name, s.min_bikes_threshold, s.max_bikes_threshold,
            COUNT(b.bike_id) FILTER (WHERE b.status = 'available')::int AS available,
            COUNT(b.bike_id)::int AS docked
       FROM stations s
       LEFT JOIN bikes b ON b.current_station_id = s.station_id AND b.status <> 'retired'
      WHERE s.station_id = $1 AND s.is_active
      GROUP BY s.station_id`, [stationId]);
  const s = rows[0];
  if (!s) return;

  let body = null;
  if (change === 'left' && s.available === s.min_bikes_threshold)
    body = `Station ${s.name} is running low on bikes (${s.available} free).`;
  if (change === 'arrived' && s.docked === s.max_bikes_threshold)
    body = `Station ${s.name} is full (${s.docked} bikes).`;
  if (!body) return;

  await db.query(
    `INSERT INTO notifications (user_id, type, body)
     SELECT user_id, 'alert', $1 FROM users WHERE role = 'admin' AND status = 'active'`, [body]);
}

// Move free bikes between stations and log each move
async function relocate(adminId, { from_station_id, to_station_id, count }) {
  if (![from_station_id, to_station_id, count].every((n) => Number.isInteger(n) && n > 0))
    throw new HttpError(400, 'from_station_id, to_station_id and count must be positive whole numbers');
  if (from_station_id === to_station_id) throw new HttpError(400, 'Choose two different stations');

  await expireReservations();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const target = (await client.query(
      'SELECT dock_capacity FROM stations WHERE station_id = $1 AND is_active FOR UPDATE',
      [to_station_id])).rows[0];
    if (!target) throw new HttpError(400, 'Invalid or inactive ending station');

    const docked = (await client.query(
      "SELECT COUNT(*)::int AS n FROM bikes WHERE current_station_id = $1 AND status <> 'retired'",
      [to_station_id])).rows[0].n;
    if (docked + count > target.dock_capacity) throw new HttpError(409, 'Not enough free docks');

    const bikes = (await client.query(
      `SELECT bike_id FROM bikes
        WHERE current_station_id = $1 AND status = 'available'
        ORDER BY bike_id LIMIT $2 FOR UPDATE`, [from_station_id, count])).rows;
    if (bikes.length < count) throw new HttpError(409, 'Not enough free bikes at that station');

    for (const { bike_id } of bikes) {
      await client.query('UPDATE bikes SET current_station_id = $2 WHERE bike_id = $1',
        [bike_id, to_station_id]);
      await client.query(
        `INSERT INTO bike_admin_actions (bike_id, admin_id, action, from_station_id, to_station_id)
         VALUES ($1, $2, 'relocate', $3, $4)`, [bike_id, adminId, from_station_id, to_station_id]);
    }
    await client.query('COMMIT');
    return { moved: bikes.length };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { listAlerts, alertAdmins, relocate };
