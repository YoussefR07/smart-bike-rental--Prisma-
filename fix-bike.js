require('dotenv').config();
const pool = require('./src/config/db');

(async () => {
  await pool.query("UPDATE bikes SET status = 'in_use', lock_state = 'UNLOCKED' WHERE bike_id = 8");
  const r = await pool.query("SELECT bike_id, status, lock_state FROM bikes WHERE bike_id = 8");
  console.table(r.rows);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
