const crypto = require('crypto');
const pool = require('../config/db'); // Check the exact path to your DB connection file

const unlockBike = async (bikeId, userId, pricingPlanId) => {
  const client = await pool.connect(); // Get a client from the pool
  
      try {
    await client.query('BEGIN'); // START TRANSACTION

    // 1. Check if bike exists, is locked, and get its current station
    const bikeResult = await client.query('SELECT lock_state, current_station_id FROM bikes WHERE bike_id = $1 FOR UPDATE', [bikeId]);
    
    if (bikeResult.rows.length === 0) {
      throw new Error('Bike not found');
    }
    
    if (bikeResult.rows[0].lock_state === 'UNLOCKED') {
      throw new Error('Bike is already unlocked');
    }

    const startStationId = bikeResult.rows[0].current_station_id;

    // 2. Update the bike to unlocked
    await client.query("UPDATE bikes SET lock_state = 'UNLOCKED', current_station_id = NULL WHERE bike_id = $1", [bikeId]);

    // Generate a unique ID for the client
    const clientRideUuid = crypto.randomUUID();

    // 3. Create a new rental record (added status and client_ride_uuid)
    const rentalResult = await client.query(
      `INSERT INTO rides (
        bike_id, user_id, pricing_plan_id, unit_price_applied, 
        start_station_id, unlock_method, status, client_ride_uuid, start_time
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW()) RETURNING *`,
      [bikeId, userId, pricingPlanId, 5.00, startStationId, 'qr', 'active', clientRideUuid] 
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