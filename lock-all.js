require('dotenv').config();
const pool = require('./src/config/db');

(async () => {
  await pool.query("UPDATE bikes SET lock_state = 'LOCKED'");
  const r = await pool.query("SELECT bike_id, bike_code, status, lock_state FROM bikes ORDER BY bike_id");
  console.table(r.rows);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
