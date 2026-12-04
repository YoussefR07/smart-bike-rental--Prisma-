// Bike lock / GPS devices have no password: they send a shared key in a header
module.exports = function deviceAuth(req, res, next) {
    if (!process.env.DEVICE_KEY || req.headers['x-device-key'] !== process.env.DEVICE_KEY) {
        return res.status(401).json({ error: 'Invalid device key' });
    }
    next();
};