
const pool = require('../config/db');
const HttpError = require('../utils/httpError');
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
            start_station.name AS start_station,
            end_station.name AS end_station
        FROM rides r
        JOIN bikes b
            ON r.bike_id = b.bike_id
        JOIN stations start_station
            ON r.start_station_id = start_station.station_id
        LEFT JOIN stations end_station
            ON r.end_station_id = end_station.station_id
        WHERE r.user_id = $1
        ORDER BY r.start_time DESC
    `;

    const result = await pool.query(query, [userId]);

    return result.rows;
}

// End an active ride
async function endRide(rideId, userId, endStationId) {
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
                r.status,
                b.status AS bike_status,
                b.lock_state
             FROM rides r
             JOIN bikes b ON r.bike_id = b.bike_id
             WHERE r.ride_id = $1
               AND r.user_id = $2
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

        if (
            ride.bike_status !== 'in_use' ||
            ride.lock_state !== 'UNLOCKED'
        ) {
            throw new HttpError(409, 'Bike is not in a valid rental state');
        }

        // Lock and validate the ending station
        const stationResult = await client.query(
            `SELECT station_id, dock_capacity
             FROM stations
             WHERE station_id = $1
               AND is_active = TRUE
             FOR UPDATE`,
            [endStationId]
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

        // Project assumption: every completed ride is 6 km
        const distanceM = 6000;

        const sustainability = calculateSustainability(distanceM);

        // Complete the ride
        const updateRide = await client.query(
            `UPDATE rides
             SET end_time = NOW(),
                 end_station_id = $1,
                 distance_m = $2,
                 co2_saved_g = $3,
                 calories_burned = $4,
                 status = 'completed'
             WHERE ride_id = $5
             RETURNING *`,
            [
                endStationId,
                distanceM,
                sustainability.co2_saved_g,
                sustainability.calories_burned,
                rideId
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

        await client.query('COMMIT');
        transactionStarted = false;

        return updateRide.rows[0];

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
