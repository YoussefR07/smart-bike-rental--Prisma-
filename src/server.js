require('dotenv').config();
const app = require('./app');
const pool = require('./config/db');
const { expireReservations } = require('./services/reservations.service');

const port = process.env.PORT || 3000;

// fail fast if the pgAdmin server / database is unreachable
pool.query('SELECT NOW()')
    .then(() => {
        app.listen(port, () => console.log(`API on :${port}, DB connected`));
        // release expired bike holds even when nobody is browsing
        setInterval(() => expireReservations().catch((err) => console.error(err.message)), 30_000);
    })
    .catch((err) => {
        console.error('DB connection failed:', err.message);
        process.exit(1);
    });