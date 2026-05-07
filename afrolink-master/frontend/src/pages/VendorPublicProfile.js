import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { toast } from 'react-toastify';
import PageLayout from '../components/common/PageLayout';

import { T } from '../styles/designTokens';

/* ─── Product card (same as Shop) ──────────────────────────────── */
function ProductCard({ p, onAddToCart }) {
  const [hov, setHov] = useState(false);
  const price    = parseFloat(p.sale_price ?? p.base_price).toFixed(2);
  const original = p.sale_price ? parseFloat(p.base_price).toFixed(2) : null;
  const discount = p.sale_price ? Math.round((1 - p.sale_price / p.base_price) * 100) : null;

  return (
    <Link
      to={`/shop/${p.id}`}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        textDecoration: 'none', display: 'flex', flexDirection: 'column',
        background: '#fff', borderRadius: 16,
        border: `1.5px solid ${hov ? 'var(--brand)' : T.border}`,
        overflow: 'hidden', cursor: 'pointer',
        transition: 'border-color 0.18s, box-shadow 0.18s, transform 0.18s',
        boxShadow: hov ? '0 8px 28px rgba(0,0,0,0.10)' : '0 1px 4px rgba(0,0,0,0.05)',
        transform: hov ? 'translateY(-3px)' : 'none',
      }}
    >
      <div style={{ position: 'relative', width: '100%', paddingBottom: '72%', background: T.sand, flexShrink: 0, overflow: 'hidden' }}>
        {p.image_url
          ? <img src={p.image_url} alt={p.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s', transform: hov ? 'scale(1.04)' : 'scale(1)' }} />
          : <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <i className="fa-solid fa-box-open" style={{ fontSize: '2rem', color: T.muted, opacity: 0.35 }} />
            </div>
        }
        {discount && (
          <span style={{ position: 'absolute', top: 10, left: 10, padding: '3px 8px', borderRadius: 99, background: 'var(--brand)', color: '#fff', fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700 }}>
            -{discount}%
          </span>
        )}
      </div>
      <div style={{ padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div style={{ fontFamily: T.font, fontSize: '0.88rem', fontWeight: 600, color: T.text, lineHeight: 1.35, marginBottom: 12, flex: 1 }}>
          {p.name}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div>
            <span style={{ fontFamily: T.font, fontSize: '1rem', fontWeight: 700, color: 'var(--brand)' }}>${price}</span>
            {original && (
              <span style={{ fontFamily: T.font, fontSize: '0.75rem', color: T.muted, textDecoration: 'line-through', marginLeft: 6 }}>${original}</span>
            )}
          </div>
          <button
            onClick={e => onAddToCart(p, e)}
            style={{ width: 34, height: 34, borderRadius: 9, border: 'none', background: 'var(--brand)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, fontSize: '0.78rem', transition: 'opacity 0.15s, transform 0.15s' }}
            onMouseEnter={e => { e.currentTarget.style.opacity = '0.85'; e.currentTarget.style.transform = 'scale(1.08)'; }}
            onMouseLeave={e => { e.currentTarget.style.opacity = '1';    e.currentTarget.style.transform = 'scale(1)'; }}
          >
            <i className="fa-solid fa-cart-plus" />
          </button>
        </div>
      </div>
    </Link>
  );
}

/* ─── Stat pill ─────────────────────────────────────────────────── */
function StatPill({ icon, label, value }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '14px 20px', background: '#fff', borderRadius: 12, border: `1.5px solid ${T.border}`, minWidth: 90 }}>
      <i className={`fa-solid ${icon}`} style={{ color: 'var(--brand)', fontSize: '1rem' }} />
      <span style={{ fontFamily: T.font, fontWeight: 700, fontSize: '1.1rem', color: T.text }}>{value}</span>
      <span style={{ fontFamily: T.font, fontSize: '0.65rem', fontWeight: 600, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</span>
    </div>
  );
}

/* ─── Main component ────────────────────────────────────────────── */
export default function VendorPublicProfile() {
  const { vendorId } = useParams();
  const [vendor, setVendor]     = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const { add } = useCart();

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/users/${vendorId}/profile`).catch(() => null),
      api.get(`/products?vendorId=${vendorId}&limit=50`),
    ]).then(([profileRes, productsRes]) => {
      setVendor(profileRes?.data?.data ?? profileRes?.data ?? null);
      setProducts(productsRes.data?.data ?? []);
    }).catch(() => toast.error('Failed to load vendor profile'))
      .finally(() => setLoading(false));
  }, [vendorId]);

  const addToCart = (p, e) => {
    e.preventDefault();
    add({ id: p.id, name: p.name, base_price: p.base_price, sale_price: p.sale_price, image_url: p.image_url });
    toast.success(`${p.name} added to cart`);
  };

  const filtered = products.filter(p =>
    !search.trim() || p.name?.toLowerCase().includes(search.toLowerCase()) || p.category?.toLowerCase().includes(search.toLowerCase())
  );

  const revenue = products.filter(p => p.is_active).reduce((s, p) => s + parseFloat(p.base_price ?? 0), 0);

  if (loading) return (
    <PageLayout>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 300, gap: 14, color: T.muted, fontFamily: T.font }}>
        <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '1.8rem' }} />
        <span style={{ fontSize: '0.82rem' }}>Loading vendor profile…</span>
      </div>
    </PageLayout>
  );

  const displayName = vendor?.display_name ?? vendor?.first_name
    ? `${vendor.first_name ?? ''} ${vendor.last_name ?? ''}`.trim()
    : 'Vendor Store';

  const location = [vendor?.city, vendor?.province, vendor?.country].filter(Boolean).join(', ');

  return (
    <PageLayout>
      <div style={{ fontFamily: T.font, maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>

        {/* ── Back ── */}
        <Link
          to="/shop"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginBottom: 24, textDecoration: 'none', color: T.muted, fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, transition: 'color 0.15s' }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--brand)'}
          onMouseLeave={e => e.currentTarget.style.color = T.muted}
        >
          <i className="fa-solid fa-arrow-left" style={{ fontSize: '0.72rem' }} />
          Back to Shop
        </Link>

        {/* ── Vendor banner card ── */}
        <div style={{ background: '#fff', borderRadius: 20, border: `1.5px solid ${T.border}`, overflow: 'hidden', marginBottom: 32 }}>

          {/* Banner strip */}
          <div style={{ height: 110, background: `linear-gradient(135deg, var(--brand) 0%, #c25a1a 100%)`, position: 'relative' }}>
            <div style={{ position: 'absolute', inset: 0, opacity: 0.08, backgroundImage: 'radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
          </div>

          <div style={{ padding: '0 28px 28px' }}>
            {/* Avatar */}
            <div style={{ marginTop: -36, marginBottom: 16, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ width: 72, height: 72, borderRadius: 18, border: '3px solid #fff', background: T.sand, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(0,0,0,0.12)', flexShrink: 0 }}>
                {vendor?.avatar_url
                  ? <img src={vendor.avatar_url} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <i className="fa-solid fa-store" style={{ fontSize: '1.6rem', color: T.muted, opacity: 0.5 }} />
                }
              </div>

              {/* Message button placeholder */}
              <button style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '9px 18px', borderRadius: 10, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, color: T.text, cursor: 'pointer', transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--brand)'; e.currentTarget.style.color = 'var(--brand)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.text; }}
              >
                <i className="fa-solid fa-envelope" style={{ fontSize: '0.75rem' }} />
                Message
              </button>
            </div>

            {/* Name & meta */}
            <h1 style={{ margin: '0 0 4px', fontSize: '1.4rem', fontWeight: 700, color: T.text }}>{displayName}</h1>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 14 }}>
              {location && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: T.font, fontSize: '0.78rem', color: T.muted }}>
                  <i className="fa-solid fa-location-dot" style={{ fontSize: '0.7rem' }} /> {location}
                </span>
              )}
              {vendor?.website_url && (
                <a href={vendor.website_url} target="_blank" rel="noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: T.font, fontSize: '0.78rem', color: 'var(--brand)', textDecoration: 'none' }}>
                  <i className="fa-solid fa-globe" style={{ fontSize: '0.7rem' }} /> Website
                </a>
              )}
            </div>

            {vendor?.bio && (
              <p style={{ margin: '0 0 20px', fontFamily: T.font, fontSize: '0.83rem', color: T.muted, lineHeight: 1.6, maxWidth: 600 }}>
                {vendor.bio}
              </p>
            )}

            {/* Stats */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <StatPill icon="fa-box-open"     label="Products"   value={products.length} />
              <StatPill icon="fa-circle-check" label="Active"     value={products.filter(p => p.is_active).length} />
              <StatPill icon="fa-star"         label="Avg Rating" value={vendor?.rating_avg ? parseFloat(vendor.rating_avg).toFixed(1) : '—'} />
            </div>
          </div>
        </div>

        {/* ── Products section ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: T.text }}>
            Products
            <span style={{ marginLeft: 8, fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, padding: '2px 9px', borderRadius: 99, background: T.sand, color: T.muted }}>{filtered.length}</span>
          </h2>

          {/* Search within vendor */}
          <div style={{ position: 'relative' }}>
            <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: T.muted, fontSize: '0.72rem', pointerEvents: 'none' }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search this store…"
              style={{ paddingLeft: 32, paddingRight: 12, paddingTop: 8, paddingBottom: 8, borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.8rem', color: T.text, width: 210, outline: 'none', transition: 'border-color 0.15s' }}
              onFocus={e => e.target.style.borderColor = 'var(--brand)'}
              onBlur={e => e.target.style.borderColor = T.border}
            />
          </div>
        </div>

        {products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '64px 24px', background: '#fff', borderRadius: 16, border: `1.5px solid ${T.border}` }}>
            <i className="fa-solid fa-box-open" style={{ fontSize: '2rem', color: T.muted, opacity: 0.4, display: 'block', marginBottom: 12 }} />
            <p style={{ fontFamily: T.font, fontSize: '0.85rem', color: T.muted, margin: 0 }}>This vendor hasn't listed any products yet.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 24px', background: '#fff', borderRadius: 16, border: `1.5px solid ${T.border}` }}>
            <p style={{ fontFamily: T.font, fontSize: '0.85rem', color: T.muted, margin: 0 }}>No products match your search.</p>
            <button onClick={() => setSearch('')} style={{ marginTop: 10, padding: '7px 16px', borderRadius: 8, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.text, cursor: 'pointer' }}>
              Clear search
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 20 }}>
            {filtered.map(p => <ProductCard key={p.id} p={p} onAddToCart={addToCart} />)}
          </div>
        )}
      </div>
    </PageLayout>
  );
}