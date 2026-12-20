require('dotenv').config();
const pool = require('./src/config/db');

(async () => {
  await pool.query("UPDATE rides SET status = 'completed', end_time = NOW(), end_station_id = 2 WHERE status = 'active'");
  await pool.query("UPDATE bikes SET status = 'available', lock_state = 'LOCKED', current_station_id = 2 WHERE bike_id IN (1, 6)");
  await pool.query("UPDATE bikes SET status = 'available', lock_state = 'LOCKED', current_station_id = 1 WHERE bike_id IN (2, 8)");
  const b = await pool.query("SELECT bike_id, status, lock_state, current_station_id FROM bikes ORDER BY bike_id");
  console.table(b.rows);
  const r = await pool.query("SELECT ride_id, user_id, bike_id, status FROM rides WHERE status = 'active'");
  console.table(r.rows);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
