
const pool = require('../config/db');
const HttpError = require('../utils/httpError');

async function updateLocation(bikeId, { lat, lng }) {
   if (
    lat === undefined || lat === null || lat === '' ||
    lng === undefined || lng === null || lng === ''
) {
    throw new HttpError(400, 'Latitude and longitude are required');
}

    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
        throw new HttpError(400, 'Invalid latitude or longitude');
    }

    if (Number(lat) < -90 || Number(lat) > 90 ||
        Number(lng) < -180 || Number(lng) > 180) {
        throw new HttpError(400, 'Coordinates are out of range');
    }

    const { rows } = await pool.query(
        `UPDATE bikes
         SET lat = $1,
             lng = $2,
             location_updated_at = NOW()
         WHERE bike_id = $3
         RETURNING bike_id, lat, lng, location_updated_at`,
        [Number(lat), Number(lng), bikeId]
    );

    if (rows.length === 0) {
        throw new HttpError(404, 'Bike not found');
    }

    return rows[0];
}

async function getLocation(bikeId) {
    const { rows } = await pool.query(
        `SELECT bike_id, lat, lng, location_updated_at
         FROM bikes
         WHERE bike_id = $1`,
        [bikeId]
    );

    if (rows.length === 0) {
        throw new HttpError(404, 'Bike not found');
    }

    return rows[0];
}

module.exports = { updateLocation, getLocation };
