const crypto = require('crypto');
const HttpError = require('../utils/httpError');
const pool = require('../config/db');

const unlockBike = async (bikeId, userId, qrPayload) => {
  if (!/^\d+$/.test(String(bikeId)) || Number(bikeId) <= 0) {
    throw new HttpError(400, 'Invalid bike ID');
  }
  const client = await pool.connect(); // Get a client from the pool

  try {
    await client.query('BEGIN'); // START TRANSACTION

    // 1. Check if bike exists, is locked, and get its current station
    const bikeResult = await client.query('SELECT lock_state, status, qr_code, current_station_id FROM bikes WHERE bike_id = $1 FOR UPDATE', [bikeId]);

    if (bikeResult.rows.length === 0) {
      throw new HttpError(404, 'Bike not found');
    }

    if (typeof qrPayload !== 'string' || qrPayload !== bikeResult.rows[0].qr_code) {
      throw new HttpError(400, 'Invalid QR payload');
    }
    if (bikeResult.rows[0].lock_state !== 'LOCKED' || bikeResult.rows[0].status !== 'available' || !bikeResult.rows[0].current_station_id) {
      throw new HttpError(409, 'Bike is not available');
    }

    const startStationId = bikeResult.rows[0].current_station_id;

    // 2. Update the bike to unlocked
    await client.query("UPDATE bikes SET lock_state = 'UNLOCKED', status = 'in_use', current_station_id = NULL WHERE bike_id = $1", [bikeId]);

    // Generate a unique ID for the client
    const clientRideUuid = crypto.randomUUID();
    const { rows: plans } = await client.query(
      `SELECT p.pricing_plan_id, p.price FROM pricing_plans p
       JOIN users u ON u.affiliation = p.rider_category
       WHERE u.user_id = $1 AND p.is_active = TRUE AND p.duration_type = 'per_ride'
       ORDER BY p.pricing_plan_id LIMIT 1`, [userId]
    );
    if (!plans[0]) throw new HttpError(400, 'No active pricing plan for rider');

    // 3. Create a new rental record (added status and client_ride_uuid)
    const rentalResult = await client.query(
      `INSERT INTO rides (
        bike_id, user_id, pricing_plan_id, unit_price_applied,
        start_station_id, unlock_method, status, client_ride_uuid, start_time
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW()) RETURNING *`,
      [bikeId, userId, plans[0].pricing_plan_id, plans[0].price, startStationId, 'qr', 'active', clientRideUuid]
    );

    await client.query('COMMIT'); // SAVE CHANGES
    return rentalResult.rows[0];

  } catch (error) {
    await client.query('ROLLBACK'); // UNDO CHANGES IF ERROR
    throw error;
  } finally {
    client.release(); // Always release the client back to the pool
  }
};

module.exports = { unlockBike };
