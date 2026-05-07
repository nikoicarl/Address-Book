const bcrypt = require('bcrypt');
const jwt    = require('jsonwebtoken');
const { query, withTransaction } = require('../config/db');

const SALT_ROUNDS = 12;

// Roles users are allowed to self-register as.
// admin / super_admin / moderator must be granted by an existing admin.
const ALLOWED_SELF_REGISTER_ROLES = ['customer', 'vendor', 'driver'];

// Valid ISO 4217 currency codes accepted by the platform.
// Mirrors the CURRENCIES list in Register.jsx.
const ALLOWED_CURRENCIES = ['CAD', 'USD', 'GBP', 'EUR', 'NGN', 'GHS', 'KES', 'ZAR'];

// ── Helpers ────────────────────────────────────────────────────────────────

const generateTokens = (userId) => {
  const accessToken = jwt.sign(
    { sub: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
  const refreshToken = jwt.sign(
    { sub: userId },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }
  );
  return { accessToken, refreshToken };
};

// ── Controllers ────────────────────────────────────────────────────────────

/**
 * POST /api/auth/register
 *
 * Body (from the Register page):
 *   email, password, firstName, lastName, role,
 *   country, province,
 *   city     ← already the full "City, Province, Country" string built on the client
 *   currency ← ISO 4217 code, e.g. "CAD", "NGN" — stored in profiles.currency
 *
 * Writes:
 *   users    — email, password_hash, role_id, registration_source = 'email'
 *   profiles — first_name, last_name, country, province, city, currency
 */
exports.register = async (req, res, next) => {
  try {
    const {
      email,
      password,
      firstName,
      lastName,
      role     = 'customer',
      country  = '',
      province = '',
      city     = '',        // full "City, Province, Country" string from the client
      currency = 'CAD',     // ISO 4217 code — profiles.currency
    } = req.body;

    // Guard: only safe roles may self-register
    if (!ALLOWED_SELF_REGISTER_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    // Guard: reject unrecognised currency codes so the DB constraint never fires
    const resolvedCurrency = ALLOWED_CURRENCIES.includes(currency) ? currency : 'CAD';

    // Resolve role → id
    const roleRow = await query('SELECT id FROM roles WHERE name = $1', [role]);
    if (!roleRow.rows.length) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await withTransaction(async (client) => {
      // 1. Create the user row
      const { rows } = await client.query(
        `INSERT INTO users (email, password_hash, role_id, registration_source)
         VALUES ($1, $2, $3, 'email')
         RETURNING id, email`,
        [email.toLowerCase(), passwordHash, roleRow.rows[0].id]
      );
      const newUser = rows[0];

      // 2. Create the linked profile
      //    - country / province stored as plain values for filtering
      //    - city holds the full location string built on the client
      //      ("North Bay, Ontario, Canada") — widened to VARCHAR(300) in schema
      //    - currency stored as CHAR(3) per profiles.currency column
      await client.query(
        `INSERT INTO profiles (user_id, first_name, last_name, country, province, city, currency)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [newUser.id, firstName, lastName, country, province, city, resolvedCurrency]
      );

      return newUser;
    });

    const { accessToken, refreshToken } = generateTokens(user.id);

    res.status(201).json({
      message: 'Account created successfully',
      accessToken,
      refreshToken,
      user: { id: user.id, email: user.email, role, currency: resolvedCurrency },
    });
  } catch (err) {
    // Postgres unique-violation code for duplicate email
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with that email already exists' });
    }
    next(err);
  }
};

/**
 * POST /api/auth/login
 * Body: { email, password }
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { rows } = await query(
      `SELECT u.id, u.email, u.password_hash, u.is_active, r.name AS role,
              p.currency
       FROM users u
       JOIN roles    r ON r.id   = u.role_id
       LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.email = $1 AND u.deleted_at IS NULL`,
      [email.toLowerCase()]
    );

    if (!rows.length) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = rows[0];

    if (!user.is_active) {
      return res.status(403).json({ error: 'Account is deactivated' });
    }

    // OAuth-only accounts (Google / Facebook sign-up) have no password_hash.
    // Return a specific message so the client can redirect to the right flow.
    if (!user.password_hash) {
      return res.status(401).json({
        error: 'This account was created with a social login. Please sign in with Google or Facebook.',
      });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

    const { accessToken, refreshToken } = generateTokens(user.id);

    res.json({
      accessToken,
      refreshToken,
      user: { id: user.id, email: user.email, role: user.role, currency: user.currency },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/refresh
 * Body: { refreshToken }
 */
exports.refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ error: 'Refresh token required' });

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    const { rows } = await query(
      `SELECT id, is_active FROM users WHERE id = $1 AND deleted_at IS NULL`,
      [decoded.sub]
    );

    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({ error: 'User not found or deactivated' });
    }

    const { accessToken, refreshToken: newRefresh } = generateTokens(decoded.sub);

    res.json({ accessToken, refreshToken: newRefresh });
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }
    next(err);
  }
};

/**
 * POST /api/auth/logout  (requires authenticate middleware)
 * Stateless JWT — client discards tokens.
 * If using the sessions table, invalidate the session here.
 */
exports.logout = async (req, res) => {
  res.json({ message: 'Logged out successfully' });
};