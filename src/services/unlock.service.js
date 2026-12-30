const crypto = require('crypto');
const { getPricing } = require('./billing.service');
const pool = require('../config/db'); // Check the exact path to your DB connection file

const unlockBike = async (bikeId, userId, pricingPlanId, code) => {
  const client = await pool.connect(); // Get a client from the pool
  
      try {
    await client.query('BEGIN'); // START TRANSACTION

    // 1. Check if bike exists, is locked, and get its current station
    const bikeResult = await client.query('SELECT status, lock_state, current_station_id, qr_code, bike_code FROM bikes WHERE bike_id = $1 FOR UPDATE', [bikeId]);
    if (bikeResult.rows.length === 0) {
      throw new Error('Bike not found');
    }
    
   // the scanned QR or typed code must belong to this bike
    const typed = String(code ?? '').trim().toUpperCase();
    const { qr_code, bike_code } = bikeResult.rows[0];
    if (![qr_code, bike_code].some((v) => String(v).trim().toUpperCase() === typed)) {
      throw new Error('Invalid bike code');
    }

    if (bikeResult.rows[0].status !== 'available') {
  throw new Error('Bike is not available');
}

    const startStationId = bikeResult.rows[0].current_station_id;

    const account = await client.query('SELECT status FROM users WHERE user_id = $1', [userId]);
    if (account.rows[0]?.status === 'suspended') throw new Error('Account suspended');

    const { price_per_km } = await getPricing(client);

    // 2. Update the bike to unlocked
   await client.query("UPDATE bikes SET status = 'in_use', lock_state = 'UNLOCKED', current_station_id = NULL WHERE bike_id = $1", [bikeId]);

    // Generate a unique ID for the client
    const clientRideUuid = crypto.randomUUID();

    // 3. Create a new rental record (added status and client_ride_uuid)
    const rentalResult = await client.query(
      `INSERT INTO rides (
        bike_id, user_id, pricing_plan_id, unit_price_applied, 
        start_station_id, unlock_method, status, client_ride_uuid, start_time
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW()) RETURNING *`,
      [bikeId, userId, pricingPlanId, price_per_km, startStationId, 'qr', 'active', clientRideUuid] 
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