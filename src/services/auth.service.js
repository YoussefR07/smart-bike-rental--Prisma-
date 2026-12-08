const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { text } = require('../utils/validation');

async function register({ full_name, email, password, affiliation }) {
    full_name = text(full_name, 'full_name', 100);
    email = text(email, 'email', 255).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Invalid email');
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
        throw new HttpError(400, 'Password must be at least 8 characters and at most 72 bytes');
    }
    const aff = ['student', 'staff', 'other'].includes(affiliation) ? affiliation : 'other';
    const hash = await bcrypt.hash(password, 10);
    try {
        // role is always 'rider': nobody can self-register as admin
        const { rows } = await pool.query(
            `INSERT INTO users (email, password_hash, full_name, role, affiliation,
                          verification_status, status, email_verified_at)
       VALUES ($1, $2, $3, 'rider', $4, 'verified', 'active', NOW())
       RETURNING user_id, email, full_name, role, affiliation, created_at`,
            [email.toLowerCase(), hash, full_name, aff]);
        return rows[0];
    } catch (err) {
        if (err.code === '23505') throw new HttpError(409, 'Email already registered');
        throw err;
    }
}

async function login({ email, password }) {
    email = text(email, 'email', 255).toLowerCase();
    if (typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) {
        throw new HttpError(400, 'A password of at most 72 bytes is required');
    }
    const { rows } = await pool.query(
        'SELECT user_id, email, full_name, role, status, password_hash FROM users WHERE email = $1',
        [email.toLowerCase()]);
    const user = rows[0];
    // same message for unknown email and wrong password
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        throw new HttpError(401, 'Invalid email or password');
    }
    if (user.status === 'suspended') throw new HttpError(403, 'Account suspended');

    // authenticate() reads payload.sub and payload.role
    const token = jwt.sign({ sub: user.user_id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
    return { token, user: { id: user.user_id, email: user.email, full_name: user.full_name, role: user.role } };
}

module.exports = { register, login };
