const { query } = require('../config/db');

/** URL-friendly slug, max 120 chars to match the schema. */
function makeSlug(name) {
  return String(name)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120) || 'category';
}

/* ------------------------------------------------------------------ */
/*  GET /api/categories                                                */
/*  Query: parentId, page, limit                                       */
/* ------------------------------------------------------------------ */
exports.listCategories = async (req, res, next) => {
  try {
    const { parentId } = req.query;
    const page  = Math.max(1, Number(req.query.page)  || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
    const offset = (page - 1) * limit;

    const params = [];
    const conditions = ['is_active = TRUE'];

    if (parentId === 'null' || parentId === '0') {
      conditions.push('parent_id IS NULL');
    } else if (parentId) {
      params.push(parentId);
      conditions.push(`parent_id = $${params.length}`);
    }

    params.push(limit, offset);
    const { rows } = await query(
      `SELECT id, parent_id, name, slug, description, icon_url, banner_url, sort_order
         FROM categories
        WHERE ${conditions.join(' AND ')}
        ORDER BY sort_order ASC, name ASC
        LIMIT  $${params.length - 1}
        OFFSET $${params.length}`,
      params
    );

    res.json({ data: rows, page, limit });
  } catch (err) { next(err); }
};

/* ------------------------------------------------------------------ */
/*  POST /api/categories          (authenticated)                      */
/*                                                                     */
/*  Vendors and admins can create. For stricter MVP control, restrict  */
/*  this to admins via authorize('admin') in the routes file and have  */
/*  vendors submit a "category request" form instead.                  */
/* ------------------------------------------------------------------ */
exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, parent_id, parentId, icon_url, iconUrl } = req.body;

    if (!name || !String(name).trim())
      return res.status(400).json({ error: 'name is required' });

    const trimmed = String(name).trim();
    if (trimmed.length > 100)
      return res.status(400).json({ error: 'name must be 100 characters or fewer' });

    // Reject exact-match duplicates (case-insensitive) up front for a friendly
    // 409 instead of a UNIQUE-constraint hit on slug.
    const { rows: dup } = await query(
      'SELECT id FROM categories WHERE LOWER(name) = LOWER($1) LIMIT 1',
      [trimmed]
    );
    if (dup.length)
      return res.status(409).json({ error: 'A category with this name already exists', id: dup[0].id });

    // Build a unique slug — append a numeric suffix on collision.
    const baseSlug = makeSlug(trimmed);
    let slug = baseSlug;
    let n = 2;
    // Loop is bounded — slugs are short, collisions rare.
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { rows } = await query('SELECT 1 FROM categories WHERE slug = $1', [slug]);
      if (!rows.length) break;
      slug = `${baseSlug}-${n++}`;
      if (n > 50) return res.status(409).json({ error: 'Could not generate a unique slug' });
    }

    const parent = parent_id ?? parentId ?? null;
    const icon   = icon_url  ?? iconUrl  ?? null;

    const { rows } = await query(
      `INSERT INTO categories (name, slug, description, parent_id, icon_url)
            VALUES ($1, $2, $3, $4, $5)
        RETURNING id, parent_id, name, slug, description, icon_url, banner_url, sort_order`,
      [trimmed, slug, description ?? null, parent ? Number(parent) : null, icon]
    );

    res.status(201).json({ data: rows[0] });
  } catch (err) {
    if (err.code === '23505')
      return res.status(409).json({ error: 'Category already exists' });
    if (err.code === '23503')
      return res.status(400).json({ error: 'Invalid parent_id' });
    next(err);
  }
};