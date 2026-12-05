// Bike devices have no password. They send the shared key in the x-device-key header.
function deviceAuth(req, res, next) {
  const key = req.headers['x-device-key'];
  if (!key || key !== process.env.DEVICE_KEY) {
    return res.status(401).json({ error: 'Invalid device key' });
  }
  next();
}

module.exports = { deviceAuth };