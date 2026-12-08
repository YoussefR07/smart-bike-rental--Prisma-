const { unlockBike } = require('../services/unlock.service');
async function handleUnlock(req, res, next) {
  try {
    const rental = await unlockBike(req.params.id, req.user.id, req.body.qr_payload);
    res.status(201).json({ message: 'Bike unlocked successfully', rental });
  } catch (error) { next(error); }
}
module.exports = { handleUnlock };
