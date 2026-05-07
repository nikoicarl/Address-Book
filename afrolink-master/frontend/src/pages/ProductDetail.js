import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { toast } from 'react-toastify';
import PageLayout from '../components/common/PageLayout';
import { T, formatPrice } from '../styles/designTokens';

const TABS = ['Description', 'Details', 'Shipping'];

/* ─── Responsive hook ───────────────────────────────────── */
function useWindowWidth() {
  const [width, setWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1024
  );
  useEffect(() => {
    const handle = () => setWidth(window.innerWidth);
    window.addEventListener('resize', handle);
    return () => window.removeEventListener('resize', handle);
  }, []);
  return width;
}

/* ─── Currency formatter ────────────────────────────────── */
/*
 * Uses Intl.NumberFormat with narrowSymbol so each currency renders its
 * native symbol:  CAD → CA$  USD → $  GBP → £  EUR → €
 *                 NGN → ₦   GHS → GH₵  KES → KSh  ZAR → R
 *
 * Falls back to "<CODE> <amount>" if the runtime doesn't support the code.
 */
/* ─── Stars ─────────────────────────────────────────────── */
function Stars({ avg, count }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ display: 'flex', gap: 2 }}>
        {[1,2,3,4,5].map(s => (
          <i key={s}
            className={`fa-${s <= Math.round(avg) ? 'solid' : 'regular'} fa-star`}
            style={{ color: '#F59E0B', fontSize: '0.82rem' }}
          />
        ))}
      </div>
      <span style={{ fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.muted }}>
        {avg?.toFixed(1)} · {count} review{count !== 1 ? 's' : ''}
      </span>
    </div>
  );
}

/* ─── Trust badge ───────────────────────────────────────── */
function TrustBadge({ icon, label }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
      <div style={{ width: 36, height: 36, borderRadius: 9, background: T.sand, border: `1.5px solid ${T.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <i className={`fa-solid ${icon}`} style={{ color: 'var(--brand)', fontSize: '0.8rem' }} />
      </div>
      <span style={{ fontFamily: T.font, fontSize: '0.62rem', fontWeight: 600, color: T.muted, textAlign: 'center', lineHeight: 1.4 }}>
        {label}
      </span>
    </div>
  );
}

/* ─── Quantity stepper ──────────────────────────────────── */
function QtyControl({ value, onChange, max }) {
  const btn = {
    width: 38, height: 42, border: 'none', background: 'transparent',
    cursor: 'pointer', color: T.text, fontSize: '1.1rem', fontWeight: 300,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'background 0.12s', flexShrink: 0,
  };
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', border: `1.5px solid ${T.border}`, borderRadius: 10, overflow: 'hidden', background: '#fff' }}>
      <button style={btn} onClick={() => onChange(Math.max(1, value - 1))}
        onMouseEnter={e => e.currentTarget.style.background = T.sand}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>−</button>
      <span style={{ minWidth: 42, textAlign: 'center', fontFamily: T.font, fontWeight: 700, fontSize: '0.95rem', color: T.text, userSelect: 'none', borderLeft: `1px solid ${T.border}`, borderRight: `1px solid ${T.border}`, height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {value}
      </span>
      <button style={btn} onClick={() => onChange(max ? Math.min(max, value + 1) : value + 1)}
        onMouseEnter={e => e.currentTarget.style.background = T.sand}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>+</button>
    </div>
  );
}

/* ─── Skeleton block ─────────────────────────────────────── */
function Skel({ h, style = {} }) {
  return <div className="pd-skel" style={{ height: h, borderRadius: 12, ...style }} />;
}

/* ════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════════════════════ */
export default function ProductDetail() {
  const { id }                     = useParams();
  const [p, setP]                  = useState(null);
  const [qty, setQty]              = useState(1);
  const [loading, setLoading]      = useState(true);
  const [activeImg, setActiveImg]  = useState(0);
  const [activeTab, setActiveTab]  = useState(0);
  const [wishlist, setWishlist]    = useState(false);
  const [addingCart, setAddingCart] = useState(false);
  const { add }                    = useCart();
  const width                      = useWindowWidth();

  const isMobile  = width < 640;
  const isDesktop = width >= 1024;

  useEffect(() => {
    api.get(`/products/${id}`)
      .then(r => setP(r.data?.data ?? r.data))
      .catch(() => toast.error('Product not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleAddToCart = useCallback(async () => {
    if (!p) return;
    setAddingCart(true);
    await new Promise(r => setTimeout(r, 380));
    add({ ...p, quantity: qty });
    toast.success(`${p.name} added to cart`);
    setAddingCart(false);
  }, [p, qty, add]);

  /* ── Shared CSS ── */
  const css = `
    @keyframes shimmer {
      0%   { background-position: -600px 0 }
      100% { background-position:  600px 0 }
    }
    @keyframes pd-in {
      from { opacity: 0; transform: translateY(8px) }
      to   { opacity: 1; transform: translateY(0)   }
    }
    .pd-skel {
      background: linear-gradient(90deg, ${T.sand} 25%, ${T.cream} 50%, ${T.sand} 75%);
      background-size: 600px;
      animation: shimmer 1.4s infinite linear;
    }
    .pd-info  { animation: pd-in 0.35s ease both; }
    .pd-thumb { transition: border-color 0.15s, transform 0.15s; cursor: pointer; }
    .pd-thumb:hover { border-color: var(--brand) !important; transform: scale(1.05); }
    .pd-atc   { transition: opacity 0.18s, transform 0.18s, box-shadow 0.18s; }
    .pd-atc:hover:not(:disabled) { opacity: 0.88; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(0,0,0,0.2) !important; }
    .pd-atc:disabled { opacity: 0.55 !important; cursor: not-allowed !important; transform: none !important; }
    .pd-wish  { transition: all 0.15s; }
    .pd-wish:hover { border-color: var(--brand) !important; }
    .pd-tab   { transition: color 0.15s; }
    .pd-tab:hover { color: var(--brand) !important; }
    .pd-crumb a { transition: color 0.12s; }
    .pd-crumb a:hover { color: var(--brand) !important; }
    .pd-thumbs {
      display: flex; gap: 10px;
      overflow-x: auto; padding-bottom: 4px;
      scrollbar-width: thin;
      scrollbar-color: ${T.border} ${T.sand};
    }
    .pd-thumbs::-webkit-scrollbar { height: 4px; }
    .pd-thumbs::-webkit-scrollbar-track { background: ${T.sand}; border-radius: 2px; }
    .pd-thumbs::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 2px; }

    /* ── Responsive grid ── */
    .pd-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 52px;
      align-items: start;
    }
    @media (max-width: 1023px) {
      .pd-grid { grid-template-columns: 1fr; gap: 28px; }
    }

    /* ── Responsive CTA row ── */
    .pd-cta-row {
      display: flex;
      gap: 10px;
      align-items: center;
    }
    @media (max-width: 639px) {
      .pd-cta-row { flex-wrap: wrap; }
      .pd-cta-row .pd-atc { min-width: 100%; order: 2; }
      .pd-cta-row .pd-qty { order: 1; }
      .pd-cta-row .pd-wish-wrap { order: 1; margin-left: auto; }
    }

    /* ── Skeleton grid ── */
    .pd-skel-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 48px;
    }
    @media (max-width: 1023px) {
      .pd-skel-grid { grid-template-columns: 1fr; }
    }

    /* ── Trust badge grid ── */
    .pd-trust {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      padding: 14px 12px;
      border-radius: 12px;
      background: ${T.cream};
      border: 1.5px solid ${T.border};
      margin-bottom: 22px;
    }
    @media (max-width: 479px) {
      .pd-trust { grid-template-columns: repeat(2, 1fr); gap: 14px; padding: 14px; }
    }
  `;

  /* ── Loading skeleton ── */
  if (loading) return (
    <PageLayout>
      <style>{css}</style>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: isMobile ? '24px 16px' : '40px 24px' }}>
        <Skel h={18} style={{ width: 220, marginBottom: 28 }} />
        <div className="pd-skel-grid">
          <div>
            <Skel h={isMobile ? 280 : 440} style={{ marginBottom: 12 }} />
            <div style={{ display: 'flex', gap: 10 }}>
              {[0,1,2,3].map(i => <Skel key={i} h={72} style={{ width: 72, flexShrink: 0 }} />)}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[20, 60, 32, 24, 90, 18, 50, 44, 80].map((h, i) => <Skel key={i} h={h} />)}
          </div>
        </div>
      </div>
    </PageLayout>
  );

  /* ── Not found ── */
  if (!p) return (
    <PageLayout>
      <div className="al-page al-empty">
        <i className="fa-solid fa-box-open" />
        <p>Product not found</p>
        <Link to="/shop" className="al-btn-sm primary">Back to Shop</Link>
      </div>
    </PageLayout>
  );

  /* ── Derived values ── */
  const currency = p.currency || 'CAD';
  const price    = parseFloat(p.sale_price ?? p.base_price);
  const base     = parseFloat(p.base_price);
  const inStock  = p.allow_backorder || (p.quantity_available ?? 0) > 0;
  const stockQty = p.quantity_available ?? 0;
  const discount = p.sale_price && price < base
    ? Math.round((1 - price / base) * 100) : null;

  const images = (p.images?.length ? p.images.map(i => i.url) : []).filter(Boolean);
  if (!images.length && p.image_url) images.push(p.image_url);

  const tags = Array.isArray(p.tags)
    ? p.tags.filter(Boolean)
    : typeof p.tags === 'string' && p.tags.trim()
      ? p.tags.split(',').map(t => t.trim()).filter(Boolean)
      : [];

  /* ── Tab content ── */
  const detailRows = [
    p.sku          && ['SKU',      p.sku],
    p.weight_grams && ['Weight',   `${p.weight_grams} g`],
    p.unit         && ['Unit',     p.unit],
    currency       && ['Currency', currency],
    p.category     && ['Category', p.category],
    tags.length    && ['Tags',     tags.join(', ')],
  ].filter(Boolean);

  const shippingText = p.is_digital
    ? 'This is a digital product. A download link will be emailed to you immediately after purchase.'
    : p.requires_shipping
      ? `This is a physical product. Shipping costs are calculated at checkout. Orders over ${formatPrice(50, currency)} qualify for free delivery.`
      : 'No shipping required for this item. See the product description for pickup or collection details.';

  /* ── Layout vars ── */
  const px        = isMobile ? 16 : 24;
  const imgH      = isMobile ? 300 : isDesktop ? 440 : 360;
  const titleSize = isMobile ? '1.5rem'  : '1.95rem';
  const priceSize = isMobile ? '1.75rem' : '2.2rem';

  return (
    <PageLayout>
      <style>{css}</style>

      <div style={{ maxWidth: 1080, margin: '0 auto', padding: `24px ${px}px 64px`, fontFamily: T.font }}>

        {/* ── Breadcrumb ── */}
        <nav className="pd-crumb"
          style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: isMobile ? 18 : 26, fontSize: '0.72rem', fontWeight: 600, color: T.muted, flexWrap: 'wrap' }}>
          <Link to="/"    style={{ color: T.muted, textDecoration: 'none' }}>Home</Link>
          <i className="fa-solid fa-chevron-right" style={{ fontSize: '0.52rem' }} />
          <Link to="/shop" style={{ color: T.muted, textDecoration: 'none' }}>Shop</Link>
          {p.category && <>
            <i className="fa-solid fa-chevron-right" style={{ fontSize: '0.52rem' }} />
            <span>{p.category}</span>
          </>}
          <i className="fa-solid fa-chevron-right" style={{ fontSize: '0.52rem' }} />
          <span style={{ color: T.text, maxWidth: isMobile ? 130 : 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {p.name}
          </span>
        </nav>

        <div className="pd-grid">

          {/* ════ LEFT — Gallery ════ */}
          <div style={{ position: isDesktop ? 'sticky' : 'relative', top: isDesktop ? 24 : 'auto' }}>

            {/* Main image */}
            <div style={{ position: 'relative', height: imgH, borderRadius: 18, background: T.sand, border: `1.5px solid ${T.border}`, overflow: 'hidden', marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {images[activeImg]
                ? <img key={activeImg} src={images[activeImg]} alt={p.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'opacity 0.2s' }} />
                : <i className="fa-solid fa-image" style={{ fontSize: '3.5rem', color: T.muted, opacity: 0.25 }} />}

              {/* Discount ribbon */}
              {discount && (
                <div style={{ position: 'absolute', top: 14, left: 14, background: 'var(--brand)', color: '#fff', fontFamily: T.font, fontWeight: 700, fontSize: '0.7rem', padding: '4px 10px', borderRadius: 99, letterSpacing: '0.05em' }}>
                  {discount}% OFF
                </div>
              )}

              {/* Digital badge */}
              {p.is_digital && (
                <div style={{ position: 'absolute', top: 14, right: 14, background: '#1565C0', color: '#fff', fontFamily: T.font, fontWeight: 700, fontSize: '0.68rem', padding: '4px 10px', borderRadius: 99, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <i className="fa-solid fa-download" style={{ fontSize: '0.62rem' }} /> Digital
                </div>
              )}

              {/* Out-of-stock overlay */}
              {!inStock && (
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(253,250,246,0.82)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontFamily: T.font, fontSize: '0.92rem', fontWeight: 800, color: T.red, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    Out of Stock
                  </span>
                </div>
              )}

              {/* Mobile swipe arrows */}
              {isMobile && images.length > 1 && (
                <>
                  <button onClick={() => setActiveImg(i => (i - 1 + images.length) % images.length)}
                    style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 32, height: 32, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.9)', color: T.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', boxShadow: '0 2px 8px rgba(0,0,0,0.14)' }}>
                    <i className="fa-solid fa-chevron-left" />
                  </button>
                  <button onClick={() => setActiveImg(i => (i + 1) % images.length)}
                    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', width: 32, height: 32, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.9)', color: T.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', boxShadow: '0 2px 8px rgba(0,0,0,0.14)' }}>
                    <i className="fa-solid fa-chevron-right" />
                  </button>
                  {/* Dot indicators */}
                  <div style={{ position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 5 }}>
                    {images.map((_, i) => (
                      <div key={i} onClick={() => setActiveImg(i)}
                        style={{ width: i === activeImg ? 18 : 6, height: 6, borderRadius: 3, background: i === activeImg ? 'var(--brand)' : 'rgba(255,255,255,0.75)', cursor: 'pointer', transition: 'all 0.2s' }} />
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Thumbnails — scrollable strip */}
            {images.length > 1 && (
              <div className="pd-thumbs">
                {images.map((url, i) => (
                  <div key={i} className="pd-thumb"
                    onClick={() => setActiveImg(i)}
                    style={{ width: 70, height: 70, borderRadius: 10, overflow: 'hidden', border: `2px solid ${i === activeImg ? 'var(--brand)' : T.border}`, flexShrink: 0, background: T.sand }}>
                    <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ════ RIGHT — Info panel ════ */}
          <div className="pd-info">

            {/* Category + badges */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              {p.category && (
                <span style={{ fontFamily: T.font, fontSize: '0.63rem', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.muted }}>
                  {p.category}
                </span>
              )}
              {p.is_featured && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: T.font, fontSize: '0.62rem', fontWeight: 700, color: '#b45309', background: '#FEF3C7', padding: '2px 8px', borderRadius: 99 }}>
                  <i className="fa-solid fa-star" style={{ fontSize: '0.56rem' }} /> Featured
                </span>
              )}
            </div>

            {/* Title */}
            <h1 style={{ fontFamily: T.serif, fontSize: titleSize, fontWeight: 700, color: 'var(--brand-dark, #1C1410)', margin: '0 0 6px', lineHeight: 1.25 }}>
              {p.name}
            </h1>

            {/* Vendor */}
            {p.vendor_name && (
              <p style={{ margin: '0 0 12px', fontFamily: T.font, fontSize: '0.82rem', color: T.muted, fontWeight: 600 }}>
                by <span style={{ color: 'var(--brand)', fontWeight: 700 }}>{p.vendor_name}</span>
              </p>
            )}

            {/* Rating */}
            {p.review_count > 0 && (
              <div style={{ marginBottom: 16 }}>
                <Stars avg={p.rating_avg} count={p.review_count} />
              </div>
            )}

            <div style={{ height: 1, background: T.border, margin: '0 0 18px' }} />

            {/* ── Price ── */}
            <div style={{ marginBottom: discount ? 8 : 18 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: T.serif, fontSize: priceSize, fontWeight: 700, color: 'var(--brand)', lineHeight: 1 }}>
                  {formatPrice(price, currency)}
                </span>
                {p.sale_price && (
                  <span style={{ fontFamily: T.font, fontSize: '1rem', color: T.muted, textDecoration: 'line-through', fontWeight: 500 }}>
                    {formatPrice(base, currency)}
                  </span>
                )}
                {p.unit && (
                  <span style={{ fontFamily: T.font, fontSize: '0.72rem', color: T.muted, padding: '3px 9px', borderRadius: 99, border: `1px solid ${T.border}`, background: '#fff', whiteSpace: 'nowrap' }}>
                    per {p.unit}
                  </span>
                )}
              </div>
              {/* Show currency code when it's non-obvious */}
              {!['CAD','USD'].includes(currency) && (
                <p style={{ margin: '4px 0 0', fontFamily: T.font, fontSize: '0.68rem', fontWeight: 600, color: T.muted }}>
                  Price listed in {currency}
                </p>
              )}
            </div>

            {/* Discount callout */}
            {discount && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 12px', borderRadius: 8, background: T.greenBg, border: `1px solid #bbf7d0`, marginBottom: 16 }}>
                <i className="fa-solid fa-tag" style={{ color: T.green, fontSize: '0.7rem' }} />
                <span style={{ fontFamily: T.font, fontWeight: 600, fontSize: '0.75rem', color: T.green }}>
                  You save {formatPrice(base - price, currency)} ({discount}% off)
                </span>
              </div>
            )}

            {/* Short description */}
            {p.short_desc && (
              <p style={{ fontFamily: T.font, fontSize: '0.875rem', color: T.muted, lineHeight: 1.75, fontWeight: 500, margin: '0 0 18px' }}>
                {p.short_desc}
              </p>
            )}

            {/* Stock pill */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginBottom: 20, padding: '8px 14px', borderRadius: 9, background: inStock ? T.greenBg : T.redBg, border: `1px solid ${inStock ? '#bbf7d0' : '#fca5a5'}` }}>
              <i className={`fa-solid fa-circle-${inStock ? 'check' : 'xmark'}`} style={{ color: inStock ? T.green : T.red, fontSize: '0.78rem' }} />
              <span style={{ fontFamily: T.font, fontSize: '0.76rem', fontWeight: 700, color: inStock ? T.green : T.red }}>
                {inStock
                  ? stockQty > 0 && stockQty < 10
                    ? `Only ${stockQty} left — order soon!`
                    : 'In Stock'
                  : 'Currently Out of Stock'}
              </span>
            </div>

            {/* Tags */}
            {tags.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
                {tags.map((tag, i) => (
                  <span key={i} style={{ fontFamily: T.font, fontSize: '0.67rem', fontWeight: 600, color: T.muted, background: T.sand, border: `1px solid ${T.border}`, padding: '3px 10px', borderRadius: 99 }}>
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* ── CTA row ── */}
            <div className="pd-cta-row" style={{ marginBottom: 12 }}>
              <div className="pd-qty">
                <QtyControl value={qty} onChange={setQty} max={inStock && stockQty > 0 ? stockQty : undefined} />
              </div>

              <button
                className="pd-atc"
                disabled={!inStock || addingCart}
                onClick={handleAddToCart}
                style={{ flex: 1, height: 42, borderRadius: 10, border: 'none', background: inStock ? 'var(--brand)' : T.muted, color: '#fff', fontFamily: T.font, fontWeight: 700, fontSize: '0.875rem', cursor: inStock ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: inStock ? '0 2px 12px rgba(0,0,0,0.14)' : 'none' }}>
                {addingCart
                  ? <><i className="fa-solid fa-spinner fa-spin" /> Adding…</>
                  : <><i className="fa-solid fa-bag-shopping" /> Add to Cart</>}
              </button>

              <div className="pd-wish-wrap">
                <button
                  className="pd-wish"
                  onClick={() => setWishlist(w => !w)}
                  title={wishlist ? 'Remove from wishlist' : 'Save to wishlist'}
                  style={{ width: 42, height: 42, borderRadius: 10, border: `1.5px solid ${wishlist ? 'var(--brand)' : T.border}`, background: wishlist ? 'var(--brand)' : '#fff', color: wishlist ? '#fff' : T.muted, fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <i className={`fa-${wishlist ? 'solid' : 'regular'} fa-heart`} />
                </button>
              </div>
            </div>

            {/* ── Trust badges ── */}
            <div className="pd-trust">
              <TrustBadge icon="fa-truck-fast"    label="Free delivery over $50" />
              <TrustBadge icon="fa-shield-halved" label="Secure checkout" />
              <TrustBadge icon="fa-rotate-left"   label="Easy returns" />
              <TrustBadge icon="fa-headset"       label="24/7 support" />
            </div>

            {/* ── Tabs ── */}
            <div style={{ borderRadius: 14, border: `1.5px solid ${T.border}`, overflow: 'hidden', background: '#fff' }}>
              {/* Header */}
              <div style={{ display: 'flex', borderBottom: `1.5px solid ${T.border}`, background: T.cream }}>
                {TABS.map((tab, i) => (
                  <button key={tab} className="pd-tab"
                    onClick={() => setActiveTab(i)}
                    style={{ flex: 1, padding: isMobile ? '11px 4px' : '12px 8px', border: 'none', background: 'transparent', fontFamily: T.font, fontSize: isMobile ? '0.72rem' : '0.78rem', fontWeight: activeTab === i ? 700 : 500, color: activeTab === i ? 'var(--brand)' : T.muted, cursor: 'pointer', borderBottom: `2.5px solid ${activeTab === i ? 'var(--brand)' : 'transparent'}` }}>
                    {tab}
                  </button>
                ))}
              </div>

              {/* Body */}
              <div style={{ padding: isMobile ? '16px' : '18px 20px', minHeight: 80 }}>

                {activeTab === 0 && (
                  <p style={{ fontFamily: T.font, fontSize: '0.85rem', color: T.text, lineHeight: 1.78, margin: 0 }}>
                    {p.description || p.short_desc || 'No description provided.'}
                  </p>
                )}

                {activeTab === 1 && (
                  detailRows.length > 0
                    ? <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: T.font, fontSize: '0.82rem' }}>
                        <tbody>
                          {detailRows.map(([label, val], i) => (
                            <tr key={i} style={{ borderBottom: i < detailRows.length - 1 ? `1px solid ${T.border}` : 'none' }}>
                              <td style={{ padding: '9px 0', fontWeight: 600, color: T.muted, width: '38%', verticalAlign: 'top', paddingRight: 12 }}>{label}</td>
                              <td style={{ padding: '9px 0', color: T.text, verticalAlign: 'top' }}>{val}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    : <p style={{ fontFamily: T.font, fontSize: '0.85rem', color: T.muted, margin: 0 }}>No additional details available.</p>
                )}

                {activeTab === 2 && (
                  <p style={{ fontFamily: T.font, fontSize: '0.85rem', color: T.text, lineHeight: 1.78, margin: 0 }}>
                    {shippingText}
                  </p>
                )}
              </div>
            </div>

          </div>{/* /info panel */}
        </div>
      </div>
    </PageLayout>
  );
}