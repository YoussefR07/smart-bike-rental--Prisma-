const crypto = require('crypto');
const { getPricing } = require('./billing.service');
const pool = require('../config/db'); // Check the exact path to your DB connection file
const { expireReservations } = require('./reservations.service');
const { getActive } = require('./subscriptions.service');
const { alertAdmins } = require('./alerts.service');

const unlockBike = async (bikeId, userId, pricingPlanId, code) => {
  await expireReservations();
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

    // a reserved bike can only be unlocked by the rider holding it
    const held = await client.query(
      "SELECT 1 FROM reservations WHERE bike_id = $1 AND user_id = $2 AND status = 'active'",
      [bikeId, userId]);
    const mine = bikeResult.rows[0].status === 'reserved' && held.rowCount > 0;
    if (bikeResult.rows[0].status !== 'available' && !mine) {
      throw new Error('Bike is not available');
    }

    const startStationId = bikeResult.rows[0].current_station_id;

    const account = await client.query('SELECT status FROM users WHERE user_id = $1', [userId]);
    if (account.rows[0]?.status === 'suspended') throw new Error('Account suspended');

    const { price_per_km } = await getPricing(client);

    // 2. Update the bike to unlocked
   await client.query("UPDATE bikes SET status = 'in_use', lock_state = 'UNLOCKED', current_station_id = NULL WHERE bike_id = $1", [bikeId]);

    // the ride uses up this hold; a hold on another bike is released
    await client.query(
      `WITH done AS (
         UPDATE reservations SET status = CASE WHEN bike_id = $2 THEN 'used' ELSE 'cancelled' END
          WHERE user_id = $1 AND status = 'active' RETURNING bike_id)
       UPDATE bikes SET status = 'available'
        WHERE status = 'reserved' AND bike_id <> $2 AND bike_id IN (SELECT bike_id FROM done)`,
      [userId, bikeId]);
    await alertAdmins(startStationId, 'left', client);

    const subscription = await getActive(userId, client);

    // Generate a unique ID for the client
    const clientRideUuid = crypto.randomUUID();

    // 3. Create a new rental record (added status and client_ride_uuid)
    const rentalResult = await client.query(
      `INSERT INTO rides (
        bike_id, user_id, pricing_plan_id, unit_price_applied, 
        start_station_id, unlock_method, status, client_ride_uuid, start_time, subscription_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), $9) RETURNING *`,
      [bikeId, userId, subscription?.pricing_plan_id ?? pricingPlanId,
       subscription ? 0 : price_per_km, startStationId, 'qr', 'active', clientRideUuid,
       subscription?.subscription_id ?? null]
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