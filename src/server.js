require('dotenv').config();
const app = require('./app');
const initDatabase = require('./db/init');
const { expireReservations } = require('./services/reservations.service');

const port = process.env.PORT || 3000;

// creates the tables on an empty database; fails fast if it is unreachable
initDatabase()
    .then(() => {
        app.listen(port, () => console.log(`API on :${port}, DB connected`));
        // release expired bike holds even when nobody is browsing
        setInterval(() => expireReservations().catch((err) => console.error(err.message)), 30_000);
    })
    .catch((err) => {
        console.error('DB connection failed:', err.message);
        process.exit(1);
    });