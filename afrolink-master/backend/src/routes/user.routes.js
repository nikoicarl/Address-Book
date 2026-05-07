const router = require('express').Router();
const { authenticate } = require('../middleware/auth.middleware');
const { query, withTransaction } = require('../config/db');

// ── no router.use(authenticate) here ──
// Apply authenticate per-route so public endpoints stay open

// ─────────────────────────────────────────────────────────────
// GET /api/users/me
// ─────────────────────────────────────────────────────────────
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.email, u.phone, u.is_email_verified, u.created_at,
              r.name AS role,
              row_to_json(pr.*) AS profile
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN profiles pr ON pr.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────
// PATCH /api/users/me/profile
// Body (snake_case, all optional):
//   first_name, last_name, display_name, bio,
//   avatar_url, website_url,
//   country, province, city,
//   social_links: { instagram?, twitter?, facebook? }
// ─────────────────────────────────────────────────────────────
router.patch('/me/profile', authenticate, async (req, res, next) => {
  try {
    const SCALAR_FIELDS = [
      'first_name', 'last_name', 'display_name',
      'bio', 'avatar_url', 'website_url',
      'country', 'province', 'city',
    ];

    const updates = [];
    const values  = [];

    // Scalar fields — body is already snake_case from the frontend
    for (const field of SCALAR_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        values.push(req.body[field] ?? null);
        updates.push(`${field} = $${values.length}`);
      }
    }

    // social_links — merge with existing so a partial update
    // (e.g. only instagram) doesn't wipe twitter / facebook
    if (Object.prototype.hasOwnProperty.call(req.body, 'social_links')) {
      const incoming = req.body.social_links;

      const { rows: existing } = await query(
        'SELECT social_links FROM profiles WHERE user_id = $1',
        [req.user.id]
      );
      const prev = existing[0]?.social_links ?? {};

      const merged = incoming === null ? null : {
        ...prev,
        ...(incoming.instagram !== undefined ? { instagram: incoming.instagram || null } : {}),
        ...(incoming.twitter   !== undefined ? { twitter:   incoming.twitter   || null } : {}),
        ...(incoming.facebook  !== undefined ? { facebook:  incoming.facebook  || null } : {}),
      };

      values.push(JSON.stringify(merged));
      updates.push(`social_links = $${values.length}::jsonb`);
    }

    if (!updates.length) {
      return res.status(400).json({ error: 'Nothing to update' });
    }

    values.push(req.user.id);
    const { rows } = await query(
      `UPDATE profiles
          SET ${updates.join(', ')}, updated_at = NOW()
        WHERE user_id = $${values.length}
        RETURNING
          id, user_id,
          first_name, last_name, display_name,
          avatar_url, bio,
          country, province, city,
          website_url, social_links,
          created_at, updated_at`,
      values
    );

    // If the profile row doesn't exist yet, create it
    if (!rows.length) {
      const { rows: inserted } = await query(
        `INSERT INTO profiles (user_id, ${SCALAR_FIELDS.filter(f =>
            Object.prototype.hasOwnProperty.call(req.body, f)
          ).join(', ')})
         VALUES ($1${SCALAR_FIELDS.filter(f =>
            Object.prototype.hasOwnProperty.call(req.body, f)
          ).map((_, i) => `, $${i + 2}`).join('')})
         RETURNING *`,
        [req.user.id, ...SCALAR_FIELDS
          .filter(f => Object.prototype.hasOwnProperty.call(req.body, f))
          .map(f => req.body[f] ?? null)]
      );
      return res.json({ success: true, data: inserted[0] });
    }

    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────
// PATCH /api/users/me  (keep your original for other consumers)
// ─────────────────────────────────────────────────────────────
router.patch('/me', authenticate, async (req, res, next) => {
  try {
    const allowed = ['first_name','last_name','display_name','bio','city','country','avatar_url'];
    const updates = [];
    const values  = [];

    for (const field of allowed) {
      const camel = field.replace(/_([a-z])/g, (_, l) => l.toUpperCase());
      if (req.body[camel] !== undefined) {
        values.push(req.body[camel]);
        updates.push(`${field} = $${values.length}`);
      }
    }

    if (!updates.length) return res.status(400).json({ error: 'Nothing to update' });

    values.push(req.user.id);
    const { rows } = await query(
      `UPDATE profiles SET ${updates.join(', ')}, updated_at = NOW()
       WHERE user_id = $${values.length} RETURNING *`,
      values
    );
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────
// GET /api/users/me/addresses
// ─────────────────────────────────────────────────────────────
router.get('/me/addresses', authenticate, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT * FROM user_addresses
       WHERE user_id = $1
       ORDER BY is_default DESC, created_at ASC`,
      [req.user.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────
// POST /api/users/me/addresses
// ─────────────────────────────────────────────────────────────
router.post('/me/addresses', authenticate, async (req, res, next) => {
  try {
    const {
      label, first_name, last_name, phone,
      address_line1, address_line2,
      city, province, postal_code, country,
      is_default = false,
    } = req.body;

    if (!address_line1?.trim()) return res.status(400).json({ message: 'Street address is required' });
    if (!city?.trim())          return res.status(400).json({ message: 'City is required' });
    if (!country?.trim())       return res.status(400).json({ message: 'Country is required' });

    const saved = await withTransaction(async (client) => {
      if (is_default) {
        await client.query(
          'UPDATE user_addresses SET is_default = FALSE WHERE user_id = $1',
          [req.user.id]
        );
      }
      const { rows } = await client.query(
        `INSERT INTO user_addresses
           (user_id, label, first_name, last_name, phone,
            address_line1, address_line2, city, province, postal_code, country, is_default)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         RETURNING *`,
        [
          req.user.id,
          label || null,
          first_name?.trim() || null,
          last_name?.trim()  || null,
          phone?.trim()      || null,
          address_line1.trim(),
          address_line2?.trim() || null,
          city.trim(),
          province?.trim()      || null,
          postal_code?.trim()   || null,
          country.trim(),
          is_default,
        ]
      );
      return rows[0];
    });

    res.status(201).json({ success: true, data: saved });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────
// PATCH /api/users/me/addresses/:id
// ─────────────────────────────────────────────────────────────
router.patch('/me/addresses/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    // Confirm the address belongs to this user
    const { rows: existing } = await query(
      'SELECT id FROM user_addresses WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    if (!existing.length) return res.status(404).json({ message: 'Address not found' });

    const FIELDS = [
      'label', 'first_name', 'last_name', 'phone',
      'address_line1', 'address_line2',
      'city', 'province', 'postal_code', 'country', 'is_default',
    ];

    const updates = [];
    const values  = [];

    for (const field of FIELDS) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        values.push(req.body[field] ?? null);
        updates.push(`${field} = $${values.length}`);
      }
    }

    if (!updates.length) return res.status(400).json({ message: 'Nothing to update' });

    const updated = await withTransaction(async (client) => {
      if (req.body.is_default) {
        await client.query(
          'UPDATE user_addresses SET is_default = FALSE WHERE user_id = $1 AND id <> $2',
          [req.user.id, id]
        );
      }
      values.push(id);
      const { rows } = await client.query(
        `UPDATE user_addresses
            SET ${updates.join(', ')}, updated_at = NOW()
          WHERE id = $${values.length}
          RETURNING *`,
        values
      );
      return rows[0];
    });

    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/users/me/addresses/:id
// ─────────────────────────────────────────────────────────────
router.delete('/me/addresses/:id', authenticate, async (req, res, next) => {
  try {
    const { rows } = await query(
      'DELETE FROM user_addresses WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Address not found' });
    res.json({ success: true });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────
// GET /api/users/:id/profile  — public
// ─────────────────────────────────────────────────────────────
router.get('/:id/profile', async (req, res, next) => {
  try {
    const { id } = req.params;

    const { rows } = await query(
      `SELECT
         p.id, p.user_id,
         p.first_name, p.last_name, p.display_name,
         p.avatar_url, p.bio,
         p.country, p.province, p.city,
         p.website_url, p.social_links,
         p.created_at, p.updated_at
       FROM profiles p
       JOIN users u ON u.id = p.user_id
       WHERE p.user_id = $1
         AND u.is_active = TRUE
         AND u.deleted_at IS NULL`,
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────
// GET /api/users/:id/followers/count  — public
// ─────────────────────────────────────────────────────────────
router.get('/:id/followers/count', async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT COUNT(*)::int AS count FROM followers WHERE following_id = $1',
      [req.params.id]
    );
    res.json({ success: true, count: rows[0].count });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────
// POST /api/users/:id/follow  — auth required
// ─────────────────────────────────────────────────────────────
router.post('/:id/follow', authenticate, async (req, res, next) => {
  try {
    const followingId = req.params.id;
    const followerId  = req.user.id;

    if (followerId === followingId) {
      return res.status(400).json({ success: false, message: 'You cannot follow yourself' });
    }

    await query(
      `INSERT INTO followers (follower_id, following_id)
       VALUES ($1, $2)
       ON CONFLICT (follower_id, following_id) DO NOTHING`,
      [followerId, followingId]
    );

    res.json({ success: true, message: 'Following' });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/users/:id/follow  — auth required
// ─────────────────────────────────────────────────────────────
router.delete('/:id/follow', authenticate, async (req, res, next) => {
  try {
    await query(
      'DELETE FROM followers WHERE follower_id = $1 AND following_id = $2',
      [req.user.id, req.params.id]
    );
    res.json({ success: true, message: 'Unfollowed' });
  } catch (err) { next(err); }
});

module.exports = router;