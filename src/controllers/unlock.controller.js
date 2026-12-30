const { unlockBike } = require('../services/unlock.service');

const handleUnlock = async (req, res) => {
    try {
    const bikeId = req.params.id;
    
    // TODO: Once Auth is ready, use req.user.id. 
    // For now, since auth isn't ready, we hardcode a user ID (e.g., 1) for testing.
   const userId = req.user.id;
    const pricingPlanId = 1; // <--- ADDED THIS LINE

    // <--- UPDATED THIS LINE TO PASS THE PRICING PLAN ID
    const ride = await unlockBike(bikeId, userId, pricingPlanId, req.body?.qr_payload);

    res.status(200).json({
      message: 'Bike unlocked successfully',
      data: ride
    });
  } catch (error) {
    console.error("Unlock Error:", error.message);
    
    if (error.message === 'Invalid bike code') {
      return res.status(400).json({ error: error.message });
    }
    if (error.message === 'Account suspended') {
      return res.status(403).json({ error: error.message });
    }
    if (error.message === 'Bike not found') {
      return res.status(404).json({ error: error.message });
    }
    if (error.message === 'Bike is already unlocked') {
      return res.status(400).json({ error: error.message });
    }
    
    if (error.message === 'Bike is not available') {
      return res.status(409).json({ error: error.message });
    }
    // unique index: one active ride per rider and per bike
    if (error.code === '23505') {
      return res.status(409).json({ error: 'You already have an active ride.' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { handleUnlock };