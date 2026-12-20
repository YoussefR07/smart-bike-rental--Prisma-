require('dotenv').config();
const pool = require('./src/config/db');

(async () => {
  const bikes = await pool.query("SELECT bike_id, bike_code, status, lock_state FROM bikes ORDER BY bike_id");
  console.table(bikes.rows);

  const rides = await pool.query("SELECT ride_id, user_id, bike_id, status FROM rides WHERE status = 'active' ORDER BY ride_id");
  console.table(rides.rows);

  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
