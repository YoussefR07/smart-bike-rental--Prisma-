require('dotenv').config();
const pool = require('./src/config/db');

(async () => {
  const r = await pool.query("SELECT * FROM bikes ORDER BY bike_id");
  console.table(r.rows);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
