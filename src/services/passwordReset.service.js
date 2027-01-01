const crypto = require('crypto');
const bcrypt = require('bcrypt');
const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { sendMail } = require('../utils/mailer');

const MINUTES = 30;
const hashOf = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Always succeeds from the caller's side, so it can't be used to find accounts
async function requestReset({ email } = {}) {
  if (typeof email !== 'string' || !email.trim()) throw new HttpError(400, 'email is required');
  const token = crypto.randomBytes(32).toString('hex');
  const { rows } = await pool.query(
    `UPDATE users
        SET token_hash = $2, token_purpose = 'password_reset',
            token_expires_at = NOW() + make_interval(mins => $3)
      WHERE email = $1 AND status = 'active'
        -- at most one mail a minute per account
        AND (token_purpose IS DISTINCT FROM 'password_reset'
             OR token_expires_at < NOW() + make_interval(mins => $3 - 1))
      RETURNING email`,
    [email.trim().toLowerCase(), hashOf(token), MINUTES]);
  if (!rows[0]) return;

  // APP_URL comes from the server settings, never from the request
  const base = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const link = `${base}/reset-password?token=${token}`;
  // not awaited: the response time must not reveal whether the account exists
  sendMail({
    to: rows[0].email,
    subject: 'Reset your Smart Bike password',
    text: `Open this link within ${MINUTES} minutes to choose a new password:\n${link}\n\n` +
          `افتح الرابط خلال ${MINUTES} دقيقة لاختيار كلمة مرور جديدة.`,
  }).catch((err) => console.error('Password reset mail failed:', err.message));
}

async function resetPassword({ token, password } = {}) {
  if (typeof token !== 'string' || !token) throw new HttpError(400, 'This reset link is invalid or has expired');
  if (typeof password !== 'string' || password.length < 8)
    throw new HttpError(400, 'Password must be at least 8 characters');
  const hash = await bcrypt.hash(password, 10);
  // one statement, so a link works only once
  const { rowCount } = await pool.query(
    `UPDATE users
        SET password_hash = $2, token_hash = NULL, token_purpose = NULL, token_expires_at = NULL
      WHERE token_hash = $1 AND token_purpose = 'password_reset' AND token_expires_at > NOW()`,
    [hashOf(token), hash]);
  if (!rowCount) throw new HttpError(400, 'This reset link is invalid or has expired');
}

module.exports = { requestReset, resetPassword };
