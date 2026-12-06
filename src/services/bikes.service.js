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