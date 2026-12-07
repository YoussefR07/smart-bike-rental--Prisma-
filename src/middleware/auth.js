const jwt = require('jsonwebtoken');

// authenticate: read "Authorization: Bearer <token>", verify it with JWT_SECRET,
// put { id, role } on req.user, otherwise respond 401
function authenticate(req, res, next) {
    if (!req.headers.authorization || !req.headers.authorization.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Missing or invalid Authorization header' });
    }
    const token = req.headers.authorization.substring(7); // Remove "Bearer " prefix
    jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }, (err, decoded) => {
        if (err) {
            return res.status(401).json({ error: 'Invalid or expired token' });
        }
        req.user = { id: decoded.sub, role: decoded.role };   // login stores the user id in "sub"
        next();
    });
}

// authorize: allow only the given roles, otherwise respond 403
const authorize = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
};

module.exports = { authenticate, authorize };