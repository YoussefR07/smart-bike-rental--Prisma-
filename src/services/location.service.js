
const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { positiveId } = require('../utils/validation');

async function updateLocation(bikeId, { lat, lng }) {
   bikeId = positiveId(bikeId, 'bike ID');
   if (
    lat === undefined || lat === null || lat === '' ||
    lng === undefined || lng === null || lng === ''
) {
    throw new HttpError(400, 'Latitude and longitude are required');
}

    if (![lat, lng].every(v => ['string', 'number'].includes(typeof v) && String(v).trim() && Number.isFinite(Number(v)))) {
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
    bikeId = positiveId(bikeId, 'bike ID');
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
