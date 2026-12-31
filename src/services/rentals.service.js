
const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { getPricing, notify, charge } = require('./billing.service');
const { alertAdmins } = require('./alerts.service');
const { calculateSustainability } = require('../utils/sustainability');

// Get ride history for a specific user
async function getRideHistory(userId) {
    const query = `
        SELECT
            r.ride_id,
            r.start_time,
            r.end_time,
            r.distance_m,
            r.status,
            b.bike_code,
            r.total_cost::float,
            (r.total_cost = 0 OR EXISTS (SELECT 1 FROM payments p WHERE p.ride_id = r.ride_id
                    AND p.status IN ('succeeded', 'settled'))) AS paid,
            g.stars AS rating,
            start_station.name AS start_station,
            end_station.name AS end_station
        FROM rides r
        JOIN bikes b
            ON r.bike_id = b.bike_id
        JOIN stations start_station
            ON r.start_station_id = start_station.station_id
        LEFT JOIN stations end_station
            ON r.end_station_id = end_station.station_id
        LEFT JOIN ride_ratings g
            ON g.ride_id = r.ride_id
        WHERE r.user_id = $1
        ORDER BY r.start_time DESC
    `;

    const result = await pool.query(query, [userId]);

    return result.rows;
}

// End an active ride
// userId null = an admin ending someone's ride
async function endRide(rideId, userId, endStationId, reportedM) {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        await client.query('BEGIN');
        transactionStarted = true;

        // Lock the ride and bike
        const rideResult = await client.query(
            `SELECT
                r.ride_id,
                r.bike_id,
                r.user_id,
                r.status,
                r.unit_price_applied,
                r.start_station_id,
                r.subscription_id,
                EXTRACT(EPOCH FROM (NOW() - r.start_time)) AS seconds,
                b.status AS bike_status,
                b.lock_state
             FROM rides r
             JOIN bikes b ON r.bike_id = b.bike_id
             WHERE r.ride_id = $1
               AND ($2::int IS NULL OR r.user_id = $2)
             FOR UPDATE OF r, b`,
            [rideId, userId]
        );

        if (rideResult.rows.length === 0) {
            throw new HttpError(404, 'Ride not found');
        }

        const ride = rideResult.rows[0];

        if (ride.status !== 'active') {
            throw new HttpError(409, 'Ride is not active');
        }

       if (ride.bike_status !== 'in_use') {
    throw new HttpError(409, 'Bike is not in a valid rental state');
}

        endStationId = endStationId || ride.start_station_id;

        // Lock and validate the ending station
        const stationResult = await client.query(
            `SELECT station_id, name, dock_capacity, latitude, longitude,
                    (SELECT latitude FROM stations WHERE station_id = $2) AS from_lat,
                    (SELECT longitude FROM stations WHERE station_id = $2) AS from_lng
             FROM stations
             WHERE station_id = $1
               AND is_active = TRUE
             FOR UPDATE`,
            [endStationId, ride.start_station_id]
        );

        if (stationResult.rows.length === 0) {
            throw new HttpError(400, 'Invalid or inactive ending station');
        }

        const station = stationResult.rows[0];

        // Count bikes currently at this station
        const countResult = await client.query(
            `SELECT COUNT(*) AS bikes_count
             FROM bikes
             WHERE current_station_id = $1`,
            [endStationId]
        );

        const bikesCount = Number(countResult.rows[0].bikes_count);

        if (bikesCount >= station.dock_capacity) {
            throw new HttpError(409, 'Ending station is full');
        }

        // Distance: the phone's GPS path, never less than station to station,
        // and capped at a plausible cycling speed (8 m/s)
        const rad = Math.PI / 180;
        const straightM = Math.hypot(
            (station.longitude - station.from_lng) * rad * Math.cos(station.latitude * rad),
            (station.latitude - station.from_lat) * rad
        ) * 6371000;
        const gpsM = Math.min(Math.max(Number(reportedM) || 0, 0), ride.seconds * 8);
        const distanceM = Math.round(Math.max(straightM, gpsM));

        const { base_fare } = await getPricing(client);
        // rides taken on a subscription are free
        const cost = ride.subscription_id ? 0
            : Number((base_fare + (distanceM / 1000) * Number(ride.unit_price_applied)).toFixed(2));

        const sustainability = calculateSustainability(distanceM);

        // Complete the ride
        const updateRide = await client.query(
            `UPDATE rides
             SET end_time = NOW(),
                 end_station_id = $1,
                 distance_m = $2,
                 co2_saved_g = $3,
                 calories_burned = $4,
                 status = 'completed',
                 total_cost = $6
             WHERE ride_id = $5
             RETURNING *`,
            [
                endStationId,
                distanceM,
                sustainability.co2_saved_g,
                sustainability.calories_burned,
                rideId,
                cost
            ]
        );

        // Return the bike to available and locked state
        await client.query(
            `UPDATE bikes
             SET status = 'available',
                 lock_state = 'LOCKED',
                 current_station_id = $1
             WHERE bike_id = $2`,
            [endStationId, ride.bike_id]
        );

        const paid = cost === 0 || await charge(rideId, ride.user_id, cost, client);
        await alertAdmins(endStationId, 'arrived', client);
        await notify(ride.user_id,
            `Ride ended at ${station.name}. Cost: ${cost.toFixed(2)} EGP${paid ? ' (paid)' : ' (unpaid)'}.`,
            client);

        await client.query('COMMIT');
        transactionStarted = false;

        return { ...updateRide.rows[0], paid };

    } catch (error) {
        if (transactionStarted) {
            await client.query('ROLLBACK');
        }
        throw error;
    } finally {
        client.release();
    }
}

module.exports = { getRideHistory, endRide };
