const router  = require('express').Router();
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const ctrl    = require('../controllers/auth.controller');
const { validate }     = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');

// Stricter rate limit for auth endpoints (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,   // 15 minutes
  max: 10,                     // 10 attempts per window per IP
  message: { error: 'Too many attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ── POST /api/auth/register ────────────────────────────────────────────────
// Mirrors every field the Register page can submit:
//   firstName, lastName, email, password — core identity
//   country, province, city             — geo cascade (city = full location string)
//   role                                — customer | vendor | driver
router.post('/register',
  authLimiter,
  body('email')
    .isEmail().withMessage('Valid email required')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('firstName')
    .notEmpty().withMessage('First name is required')
    .trim(),
  body('lastName')
    .notEmpty().withMessage('Last name is required')
    .trim(),
  body('role')
    .optional()
    .isIn(['customer', 'vendor', 'driver']).withMessage('Invalid role'),
  body('country')
    .notEmpty().withMessage('Country is required')
    .trim(),
  body('province')
    .notEmpty().withMessage('Province / state is required')
    .trim(),
  body('city')
    .notEmpty().withMessage('City is required')
    .trim()
    .isLength({ max: 300 }).withMessage('City string too long'),
  validate,
  ctrl.register
);

// ── POST /api/auth/login ───────────────────────────────────────────────────
router.post('/login',
  authLimiter,
  body('email')
    .isEmail().withMessage('Valid email required'),
  body('password')
    .notEmpty().withMessage('Password is required'),
  validate,
  ctrl.login
);

// ── POST /api/auth/refresh ─────────────────────────────────────────────────
router.post('/refresh',
  body('refreshToken')
    .notEmpty().withMessage('Refresh token is required'),
  validate,
  ctrl.refresh
);

// ── POST /api/auth/logout ──────────────────────────────────────────────────
router.post('/logout', authenticate, ctrl.logout);

module.exports = router;