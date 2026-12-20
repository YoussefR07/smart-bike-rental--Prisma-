require('dotenv').config();
const pool = require('./src/config/db');

(async () => {
  await pool.query("UPDATE rides SET status = 'completed', end_time = NOW(), end_station_id = 2 WHERE ride_id = 24 AND status = 'active'");
  await pool.query("UPDATE bikes SET status = 'available', lock_state = 'LOCKED' WHERE bike_id = 6");
  const r = await pool.query("SELECT ride_id, user_id, bike_id, status FROM rides WHERE status = 'active' ORDER BY ride_id");
  console.table(r.rows);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
