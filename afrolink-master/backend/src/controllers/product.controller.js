const { query, withTransaction } = require('../config/db');

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

/** URL-friendly slug with a short random suffix to avoid UNIQUE collisions. */
function makeSlug(name) {
  const base = String(name)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base || 'product'}-${suffix}`;
}

/**
 * Pick known product columns from the request body.
 * Accepts BOTH snake_case (what VendorProductForm.js sends) and camelCase.
 * Returns an object keyed by the actual DB column names.
 */
function pickProductFields(body) {
  const map = {
    category_id:        ['category_id',       'categoryId'],
    name:               ['name'],
    description:        ['description'],
    short_desc:         ['short_desc',        'shortDesc'],
    sku:                ['sku'],
    base_price:         ['base_price',        'basePrice'],
    sale_price:         ['sale_price',        'salePrice'],
    currency:           ['currency'],
    unit:               ['unit'],
    weight_grams:       ['weight_grams',      'weightGrams'],
    tags:               ['tags'],
    attributes:         ['attributes'],
    is_active:          ['is_active',         'isActive'],
    is_featured:        ['is_featured',       'isFeatured'],
    requires_shipping:  ['requires_shipping', 'requiresShipping'],
    is_digital:         ['is_digital',        'isDigital'],
  };
  const out = {};
  for (const [col, aliases] of Object.entries(map)) {
    for (const a of aliases) {
      if (body[a] !== undefined) { out[col] = body[a]; break; }
    }
  }
  return out;
}

const numOrNull = (v) =>
  v === null || v === undefined || v === '' ? null : Number(v);

/* ------------------------------------------------------------------ */
/*  GET /api/products                                                  */
/*  Query: category, search, vendorId, page, limit                     */
/*                                                                     */
/*  When `vendorId` is provided we include inactive products so the    */
/*  vendor sees their full catalogue. Storefront listings (no vendorId)*/
/*  only return active products.                                       */
/* ------------------------------------------------------------------ */
exports.listProducts = async (req, res, next) => {
  try {
    const { category, search, vendorId } = req.query;
    const page   = Math.max(1, Number(req.query.page)  || 1);
    const limit  = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const params = [];
    const conditions = ['p.deleted_at IS NULL'];

    if (!vendorId) conditions.push('p.is_active = TRUE');

    if (category) {
      params.push(category);
      conditions.push(`p.category_id = $${params.length}`);
    }
    if (vendorId) {
      params.push(vendorId);
      conditions.push(`p.vendor_id = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;
    params.push(limit, offset);

    const { rows } = await query(
      `SELECT p.id, p.name, p.slug, p.sku,
              p.base_price, p.sale_price, p.currency,
              p.is_active, p.is_featured,
              p.rating_avg, p.review_count,
              p.category_id, c.name AS category,
              p.vendor_id,   pr.display_name AS vendor_name,
              COALESCE(inv.quantity_available, 0) AS quantity_available,
              (SELECT url FROM product_images
                WHERE product_id = p.id
                ORDER BY is_primary DESC, sort_order ASC, created_at ASC
                LIMIT 1) AS image_url
         FROM products  p
         JOIN categories c  ON c.id  = p.category_id
    LEFT JOIN profiles  pr ON pr.user_id    = p.vendor_id
    LEFT JOIN inventory inv ON inv.product_id = p.id
       ${where}
       ORDER BY p.is_featured DESC, p.created_at DESC
       LIMIT  $${params.length - 1}
       OFFSET $${params.length}`,
      params
    );

    res.json({ data: rows, page, limit });
  } catch (err) { next(err); }
};

/* ------------------------------------------------------------------ */
/*  GET /api/products/:id                                              */
/*                                                                     */
/*  Returns a flat `image_url` (primary image) plus a full `images`    */
/*  array, and surfaces inventory fields at the top level so the edit  */
/*  form can read them directly.                                       */
/* ------------------------------------------------------------------ */
exports.getProduct = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.*,
              c.name AS category,
              pr.display_name AS vendor_name,
              pr.avatar_url   AS vendor_avatar,
              COALESCE(inv.quantity_available, 0) AS quantity_available,
              COALESCE(inv.low_stock_threshold, 5) AS low_stock_threshold,
              inv.allow_backorder,
              (SELECT url FROM product_images
                WHERE product_id = p.id
                ORDER BY is_primary DESC, sort_order ASC, created_at ASC
                LIMIT 1) AS image_url,
              COALESCE(
                (SELECT json_agg(pi.* ORDER BY pi.is_primary DESC, pi.sort_order)
                   FROM product_images pi
                  WHERE pi.product_id = p.id),
                '[]'::json
              ) AS images
         FROM products  p
         JOIN categories c  ON c.id  = p.category_id
    LEFT JOIN profiles  pr ON pr.user_id     = p.vendor_id
    LEFT JOIN inventory inv ON inv.product_id = p.id
        WHERE p.id = $1 AND p.deleted_at IS NULL`,
      [req.params.id]
    );

    if (!rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json({ data: rows[0] });
  } catch (err) { next(err); }
};

/* ------------------------------------------------------------------ */
/*  POST /api/products            (vendor / admin)                     */
/* ------------------------------------------------------------------ */
exports.createProduct = async (req, res, next) => {
  try {
    const fields = pickProductFields(req.body);

    if (!fields.name || !String(fields.name).trim())
      return res.status(400).json({ error: 'name is required' });
    if (!fields.category_id)
      return res.status(400).json({ error: 'category_id is required' });
    if (fields.base_price === undefined || isNaN(Number(fields.base_price)))
      return res.status(400).json({ error: 'base_price is required and must be numeric' });

    // Admins may create on behalf of a specific vendor; otherwise tie to the caller.
    const vendorId = (req.user.role === 'admin' && req.body.vendor_id)
      ? req.body.vendor_id
      : req.user.id;

    const slug       = makeSlug(fields.name);
    const imageUrl   = req.body.image_url ?? req.body.imageUrl ?? null;
    const initialQty = Number(req.body.quantity_available  ?? req.body.quantityAvailable  ?? req.body.initialQuantity ?? 0) || 0;
    const lowStock   = Number(req.body.low_stock_threshold ?? req.body.lowStockThreshold  ?? 5) || 5;

    const product = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO products
           (vendor_id, category_id, name, slug, description, short_desc, sku,
            base_price, sale_price, currency, unit, weight_grams,
            tags, attributes,
            is_active, is_featured, requires_shipping, is_digital)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
         RETURNING *`,
        [
          vendorId,
          Number(fields.category_id),
          String(fields.name).trim(),
          slug,
          fields.description ?? null,
          fields.short_desc  ?? null,
          fields.sku         ?? null,
          Number(fields.base_price),
          numOrNull(fields.sale_price),
          fields.currency    ?? 'CAD',
          fields.unit        ?? null,
          numOrNull(fields.weight_grams),
          Array.isArray(fields.tags) ? fields.tags : null,
          fields.attributes ? JSON.stringify(fields.attributes) : null,
          fields.is_active         ?? true,
          fields.is_featured       ?? false,
          fields.requires_shipping ?? true,
          fields.is_digital        ?? false,
        ]
      );
      const p = rows[0];

      await client.query(
        `INSERT INTO inventory (product_id, quantity_available, low_stock_threshold)
         VALUES ($1, $2, $3)`,
        [p.id, initialQty, lowStock]
      );

      if (imageUrl) {
        await client.query(
          `INSERT INTO product_images (product_id, url, is_primary, sort_order)
           VALUES ($1, $2, TRUE, 0)`,
          [p.id, imageUrl]
        );
      }
      return p;
    });

    res.status(201).json({
      data: { ...product, image_url: imageUrl, quantity_available: initialQty, low_stock_threshold: lowStock },
    });
  } catch (err) {
    if (err.code === '23505')
      return res.status(409).json({ error: 'A product with this SKU or slug already exists' });
    if (err.code === '23503')
      return res.status(400).json({ error: 'Invalid category_id or vendor_id' });
    next(err);
  }
};

/* ------------------------------------------------------------------ */
/*  PATCH /api/products/:id      (vendor — own / admin)                */
/* ------------------------------------------------------------------ */
exports.updateProduct = async (req, res, next) => {
  try {
    const { rows: existing } = await query(
      'SELECT vendor_id FROM products WHERE id = $1 AND deleted_at IS NULL',
      [req.params.id]
    );
    if (!existing.length) return res.status(404).json({ error: 'Product not found' });
    if (existing[0].vendor_id !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Forbidden' });

    const fields    = pickProductFields(req.body);
    const setClauses = [];
    const values     = [];
    const setField   = (col, val) => {
      values.push(val);
      setClauses.push(`${col} = $${values.length}`);
    };

    if (fields.name              !== undefined) setField('name', String(fields.name).trim());
    if (fields.category_id       !== undefined) setField('category_id', Number(fields.category_id));
    if (fields.description       !== undefined) setField('description', fields.description || null);
    if (fields.short_desc        !== undefined) setField('short_desc',  fields.short_desc  || null);
    if (fields.sku               !== undefined) setField('sku',         fields.sku         || null);
    if (fields.base_price        !== undefined) setField('base_price',  Number(fields.base_price));
    if (fields.sale_price        !== undefined) setField('sale_price',  numOrNull(fields.sale_price));
    if (fields.currency          !== undefined) setField('currency',    fields.currency);
    if (fields.unit              !== undefined) setField('unit',        fields.unit || null);
    if (fields.weight_grams      !== undefined) setField('weight_grams',numOrNull(fields.weight_grams));
    if (fields.tags              !== undefined) setField('tags',        Array.isArray(fields.tags) ? fields.tags : null);
    if (fields.attributes        !== undefined) setField('attributes',  fields.attributes ? JSON.stringify(fields.attributes) : null);
    if (fields.is_active         !== undefined) setField('is_active',         Boolean(fields.is_active));
    if (fields.is_featured       !== undefined) setField('is_featured',       Boolean(fields.is_featured));
    if (fields.requires_shipping !== undefined) setField('requires_shipping', Boolean(fields.requires_shipping));
    if (fields.is_digital        !== undefined) setField('is_digital',        Boolean(fields.is_digital));

    const imageUrl = req.body.image_url           ?? req.body.imageUrl;
    const qtyAvail = req.body.quantity_available  ?? req.body.quantityAvailable;
    const lowStock = req.body.low_stock_threshold ?? req.body.lowStockThreshold;

    const product = await withTransaction(async (client) => {
      let p;
      if (setClauses.length) {
        values.push(req.params.id);
        const { rows } = await client.query(
          `UPDATE products
              SET ${setClauses.join(', ')}, updated_at = NOW()
            WHERE id = $${values.length}
        RETURNING *`,
          values
        );
        p = rows[0];
      } else {
        const { rows } = await client.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
        p = rows[0];
      }

      // Inventory upsert (creates the row if it never existed)
      if (qtyAvail !== undefined || lowStock !== undefined) {
        await client.query(
          `INSERT INTO inventory (product_id, quantity_available, low_stock_threshold)
                VALUES ($1, COALESCE($2, 0), COALESCE($3, 5))
           ON CONFLICT (product_id) DO UPDATE
              SET quantity_available  = COALESCE($2, inventory.quantity_available),
                  low_stock_threshold = COALESCE($3, inventory.low_stock_threshold),
                  updated_at = NOW()`,
          [
            req.params.id,
            qtyAvail !== undefined && qtyAvail !== '' ? Number(qtyAvail) : null,
            lowStock !== undefined && lowStock !== '' ? Number(lowStock) : null,
          ]
        );
      }

      // Replace primary image when image_url is sent.
      // Sending an empty string clears it; omitting the field leaves images alone.
      if (imageUrl !== undefined) {
        await client.query(
          'DELETE FROM product_images WHERE product_id = $1 AND is_primary = TRUE',
          [req.params.id]
        );
        if (imageUrl) {
          await client.query(
            `INSERT INTO product_images (product_id, url, is_primary, sort_order)
             VALUES ($1, $2, TRUE, 0)`,
            [req.params.id, imageUrl]
          );
        }
      }

      return p;
    });

    res.json({ data: product });
  } catch (err) {
    if (err.code === '23505')
      return res.status(409).json({ error: 'A product with this SKU or slug already exists' });
    if (err.code === '23503')
      return res.status(400).json({ error: 'Invalid category_id' });
    next(err);
  }
};

/* ------------------------------------------------------------------ */
/*  DELETE /api/products/:id     (soft delete, vendor own / admin)     */
/* ------------------------------------------------------------------ */
exports.deleteProduct = async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT vendor_id FROM products WHERE id = $1 AND deleted_at IS NULL',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Product not found' });
    if (rows[0].vendor_id !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ error: 'Forbidden' });

    await query(
      'UPDATE products SET deleted_at = NOW(), is_active = FALSE WHERE id = $1',
      [req.params.id]
    );
    res.json({ message: 'Product removed' });
  } catch (err) { next(err); }
};