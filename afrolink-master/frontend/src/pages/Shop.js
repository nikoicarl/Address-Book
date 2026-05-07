import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { toast } from 'react-toastify';
import PageLayout from '../components/common/PageLayout';

import { T, formatPrice } from '../styles/designTokens';

/* ─── debounce hook ──────────────────────────────────────── */
function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/* ─── star rating ────────────────────────────────────────── */
function Stars({ rating }) {
  if (!rating) return null;
  const full  = Math.floor(rating);
  const half  = rating % 1 >= 0.5;
  const empty = 5 - full - (half ? 1 : 0);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
      {Array.from({ length: full  }).map((_, i) => <i key={`f${i}`} className="fa-solid fa-star"        style={{ fontSize: '0.6rem', color: '#F59E0B' }} />)}
      {half &&                                       <i                className="fa-solid fa-star-half-stroke" style={{ fontSize: '0.6rem', color: '#F59E0B' }} />}
      {Array.from({ length: empty }).map((_, i) => <i key={`e${i}`} className="fa-regular fa-star"       style={{ fontSize: '0.6rem', color: T.border  }} />)}
      <span style={{ fontFamily: T.font, fontSize: '0.65rem', color: T.muted, marginLeft: 2 }}>
        {parseFloat(rating).toFixed(1)}
      </span>
    </div>
  );
}

/* ─── product card ───────────────────────────────────────── */
function ProductCard({ p, onAddToCart }) {
  const [hov, setHov]         = useState(false);
  const [btnHov, setBtnHov]   = useState(false);
  const [adding, setAdding]   = useState(false);

  const currency = p.currency || 'CAD';
  const price    = parseFloat(p.sale_price ?? p.base_price);
  const original = p.sale_price ? parseFloat(p.base_price) : null;
  const discount = p.sale_price ? Math.round((1 - p.sale_price / p.base_price) * 100) : null;
  const qty      = p.quantity_available ?? p.inventory?.quantity_available ?? null;
  const lowStock = qty !== null && qty > 0 && qty <= 5;
  const outStock = qty === 0;

  const handleAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setAdding(true);
    await onAddToCart(p, e);
    setTimeout(() => setAdding(false), 600);
  };

  return (
    <Link
      to={`/shop/${p.id}`}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        textDecoration: 'none',
        display: 'flex',
        flexDirection: 'column',
        background: '#fff',
        borderRadius: 16,
        border: `1.5px solid ${hov ? 'var(--brand)' : T.border}`,
        overflow: 'hidden',
        cursor: 'pointer',
        transition: 'border-color 0.18s, box-shadow 0.18s, transform 0.18s',
        boxShadow: hov ? '0 10px 32px rgba(0,0,0,0.10)' : '0 1px 4px rgba(0,0,0,0.05)',
        transform: hov ? 'translateY(-3px)' : 'none',
      }}
    >
      {/* ── Image ── */}
      <div style={{ position: 'relative', width: '100%', paddingBottom: '68%', background: T.sand, flexShrink: 0, overflow: 'hidden' }}>
        {p.image_url
          ? <img
              src={p.image_url}
              alt={p.name}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.35s', transform: hov ? 'scale(1.06)' : 'scale(1)' }}
            />
          : <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <i className="fa-solid fa-box-open" style={{ fontSize: '2.2rem', color: T.muted, opacity: 0.28 }} />
            </div>
        }

        {/* Badges overlay */}
        <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', flexDirection: 'column', gap: 5 }}>
          {discount && (
            <span style={{ padding: '3px 8px', borderRadius: 99, background: 'var(--brand)', color: '#fff', fontFamily: T.font, fontSize: '0.63rem', fontWeight: 700, lineHeight: 1 }}>
              -{discount}%
            </span>
          )}
          {outStock && (
            <span style={{ padding: '3px 8px', borderRadius: 99, background: T.red, color: '#fff', fontFamily: T.font, fontSize: '0.63rem', fontWeight: 700, lineHeight: 1 }}>
              Sold out
            </span>
          )}
          {lowStock && !outStock && (
            <span style={{ padding: '3px 8px', borderRadius: 99, background: '#B45309', color: '#fff', fontFamily: T.font, fontSize: '0.63rem', fontWeight: 700, lineHeight: 1 }}>
              {qty} left
            </span>
          )}
        </div>

        {/* Quick-add button — appears on hover */}
        {!outStock && (
          <button
            onClick={handleAdd}
            onMouseEnter={() => setBtnHov(true)}
            onMouseLeave={() => setBtnHov(false)}
            style={{
              position: 'absolute', bottom: 10, right: 10,
              width: 36, height: 36, borderRadius: 10, border: 'none',
              background: adding ? T.green : btnHov ? '#c25a1a' : 'var(--brand)',
              color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', flexShrink: 0,
              fontSize: '0.8rem',
              opacity: hov ? 1 : 0,
              transform: hov ? 'translateY(0)' : 'translateY(6px)',
              transition: 'opacity 0.18s, transform 0.18s, background 0.15s',
              boxShadow: '0 3px 10px rgba(0,0,0,0.18)',
            }}
          >
            <i className={`fa-solid ${adding ? 'fa-check' : 'fa-cart-plus'}`} />
          </button>
        )}
      </div>

      {/* ── Info ── */}
      <div style={{ padding: '13px 15px 15px', display: 'flex', flexDirection: 'column', flex: 1, gap: 6 }}>

        {/* Vendor */}
        {p.vendor_name && (
          <Link
            to={`/shop/vendor/${p.vendor_id}`}
            onClick={e => e.stopPropagation()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: T.font, fontSize: '0.63rem', fontWeight: 600, letterSpacing: '0.07em', textTransform: 'uppercase', color: T.muted, textDecoration: 'none', width: 'fit-content' }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--brand)'}
            onMouseLeave={e => e.currentTarget.style.color = T.muted}
          >
            <i className="fa-solid fa-store" style={{ fontSize: '0.58rem' }} />
            {p.vendor_name}
          </Link>
        )}

        {/* Name */}
        <div style={{ fontFamily: T.font, fontSize: '0.86rem', fontWeight: 600, color: T.text, lineHeight: 1.35, flex: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {p.name}
        </div>

        {/* Rating */}
        {p.rating_avg > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Stars rating={p.rating_avg} />
            {p.review_count > 0 && (
              <span style={{ fontFamily: T.font, fontSize: '0.63rem', color: T.muted }}>({p.review_count})</span>
            )}
          </div>
        )}

        {/* Price + mobile add */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 2 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontFamily: T.font, fontSize: '1rem', fontWeight: 700, color: 'var(--brand)' }}>
              {formatPrice(price, currency)}
            </span>
            {original && (
              <span style={{ fontFamily: T.font, fontSize: '0.73rem', color: T.muted, textDecoration: 'line-through' }}>
                {formatPrice(original, currency)}
              </span>
            )}
          </div>

          {/* Mobile add-to-cart (always visible, hides on desktop via opacity above) */}
          {!outStock && (
            <button
              onClick={handleAdd}
              style={{
                width: 32, height: 32, borderRadius: 8, border: 'none',
                background: adding ? T.green : 'var(--brand)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', flexShrink: 0, fontSize: '0.75rem',
                transition: 'background 0.15s',
                // visible on mobile (hov is false on touch), hidden on desktop (covered by image btn)
              }}
              className="shop-mobile-add"
            >
              <i className={`fa-solid ${adding ? 'fa-check' : 'fa-cart-plus'}`} />
            </button>
          )}
        </div>
      </div>
    </Link>
  );
}

/* ─── category pill ──────────────────────────────────────── */
function CatPill({ label, icon, active, onClick, count }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '7px 14px', borderRadius: 99, cursor: 'pointer',
        fontFamily: T.font, fontSize: '0.76rem', fontWeight: 600,
        border: `1.5px solid ${active ? 'var(--brand)' : T.border}`,
        background: active ? 'var(--brand)' : '#fff',
        color: active ? '#fff' : T.muted,
        transition: 'all 0.15s', whiteSpace: 'nowrap',
      }}
    >
      {icon && <i className={`fa-solid ${icon}`} style={{ fontSize: '0.65rem' }} />}
      {label}
      {count != null && (
        <span style={{ padding: '1px 6px', borderRadius: 99, background: active ? 'rgba(255,255,255,0.22)' : T.sand, color: active ? '#fff' : T.text, fontSize: '0.65rem', fontWeight: 700 }}>
          {count}
        </span>
      )}
    </button>
  );
}

/* ─── skeleton card ──────────────────────────────────────── */
function SkeletonCard() {
  return (
    <div style={{ background: '#fff', borderRadius: 16, border: `1.5px solid ${T.border}`, overflow: 'hidden' }}>
      <div style={{ width: '100%', paddingBottom: '68%', background: T.sand, position: 'relative' }}>
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${T.sand} 25%, #ede7dc 50%, ${T.sand} 75%)`, backgroundSize: '200% 100%', animation: 'shimmer 1.4s infinite' }} />
      </div>
      <div style={{ padding: '13px 15px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ height: 10, width: '45%', borderRadius: 5, background: T.sand }} />
        <div style={{ height: 13, width: '90%', borderRadius: 5, background: T.sand }} />
        <div style={{ height: 13, width: '70%', borderRadius: 5, background: T.sand }} />
        <div style={{ height: 18, width: '40%', borderRadius: 5, background: T.sand, marginTop: 4 }} />
      </div>
    </div>
  );
}

/* ─── main ───────────────────────────────────────────────── */
export default function Shop() {
  const [products,     setProducts]     = useState([]);
  const [categories,   setCategories]   = useState([]);
  const [catsLoading,  setCatsLoading]  = useState(true);
  const [loading,      setLoading]      = useState(true);
  const [total,        setTotal]        = useState(null);

  /* filter state */
  const [searchInput,  setSearchInput]  = useState('');
  const [search,       setSearch]       = useState('');
  const [priceMin,     setPriceMin]     = useState('');
  const [priceMax,     setPriceMax]     = useState('');
  const [sortBy,       setSortBy]       = useState('');
  const [searchParams, setSearchParams] = useSearchParams();

  const { add } = useCart();

  const categoryId  = searchParams.get('category') || '';
  const page        = Number(searchParams.get('page') || 1);
  const activeCat   = categories.find(c => String(c.id) === String(categoryId));

  /* debounce price inputs so API isn't hit on every keystroke */
  const debouncedMin = useDebounce(priceMin, 450);
  const debouncedMax = useDebounce(priceMax, 450);

  const hasFilters = categoryId || search || priceMin || priceMax || sortBy;

  /* fetch categories once */
  useEffect(() => {
    api.get('/categories?limit=100')
      .then(r => setCategories(r.data?.data ?? []))
      .catch(() => {})
      .finally(() => setCatsLoading(false));
  }, []);

  /* reset page to 1 when debounced prices change (skip the initial mount) */
  const pricesMounted = useRef(false);
  useEffect(() => {
    if (!pricesMounted.current) { pricesMounted.current = true; return; }
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.delete('page');
      return next;
    });
  }, [debouncedMin, debouncedMax]);

  /* load products whenever any filter/page changes */
  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: 12, page });
    if (categoryId)    params.set('categoryId', categoryId);
    if (search)        params.set('search',     search);
    if (debouncedMin)  params.set('minPrice',   debouncedMin);
    if (debouncedMax)  params.set('maxPrice',   debouncedMax);
    if (sortBy)        params.set('sort',       sortBy);

    api.get(`/products?${params}`)
      .then(r => {
        const data = r.data?.data ?? [];
        setProducts(data);
        setTotal(r.data?.total ?? null);
      })
      .catch(() => toast.error('Failed to load products'))
      .finally(() => setLoading(false));
  }, [categoryId, page, search, debouncedMin, debouncedMax, sortBy]);

  useEffect(() => { load(); }, [load]);

  /* reset to page 1 when filters change */
  const setFilter = useCallback((key, value) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.delete('page');
      if (value) next.set(key, value); else next.delete(key);
      return next;
    });
  }, [setSearchParams]);

  const handleSearch = e => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    setSearch(trimmed);
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.delete('page');
      return next;
    });
  };

  const clearAll = () => {
    setSearch(''); setSearchInput('');
    setPriceMin(''); setPriceMax('');
    setSortBy('');
    setSearchParams({});
  };

  const addToCart = async (p, e) => {
    e.preventDefault();
    add({ id: p.id, name: p.name, base_price: p.base_price, sale_price: p.sale_price, image_url: p.image_url, vendor_name: p.vendor_name, currency: p.currency });
    toast.success(`${p.name} added to cart`);
  };

  const inputStyle = {
    borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff',
    fontFamily: T.font, fontSize: '0.8rem', color: T.text,
    padding: '8px 10px', outline: 'none', transition: 'border-color 0.15s',
    boxSizing: 'border-box',
  };

  const totalPages = total != null ? Math.ceil(total / 12) : null;

  return (
    <PageLayout>
      <style>{`
        @keyframes shimmer {
          0%   { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .shop-input:focus, .shop-select:focus {
          border-color: var(--brand) !important; outline: none;
        }
        /* On desktop, hide the in-card mobile add button since the hover overlay handles it */
        @media (hover: hover) and (pointer: fine) {
          .shop-mobile-add { display: none !important; }
        }
        /* On touch, always show it */
        @media (hover: none) {
          .shop-mobile-add { display: flex !important; }
        }
      `}</style>

      <div style={{ fontFamily: T.font, maxWidth: 1200, margin: '0 auto', padding: '32px 20px' }}>

        {/* ── Page header ── */}
        <div style={{ marginBottom: 24 }}>
          <p style={{ margin: '0 0 4px', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: T.muted }}>
            AfroLink Marketplace
          </p>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.75rem', fontWeight: 700, color: T.text, lineHeight: 1.2 }}>
            {activeCat ? activeCat.name : 'Shop'}
          </h1>
          <p style={{ margin: 0, fontSize: '0.82rem', color: T.muted }}>
            {activeCat?.description ?? 'Authentic African products from trusted local vendors'}
          </p>
        </div>

        {/* ── Category pills ── */}
        <div style={{ overflowX: 'auto', marginBottom: 20, paddingBottom: 6, scrollbarWidth: 'none' }}>
          <div style={{ display: 'flex', gap: 7, width: 'max-content' }}>
            {catsLoading
              ? [90, 110, 80, 120, 95, 105, 88].map((w, i) => (
                  <div key={i} style={{ width: w, height: 34, borderRadius: 99, background: T.sand }} />
                ))
              : <>
                  <CatPill label="All" icon="fa-border-all" active={!categoryId} onClick={() => setSearchParams({})} />
                  {categories
                    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name))
                    .map(c => (
                      <CatPill
                        key={c.id}
                        label={c.name}
                        icon="fa-tag"
                        active={String(categoryId) === String(c.id)}
                        onClick={() => setFilter('category', String(c.id))}
                      />
                    ))
                  }
                </>
            }
          </div>
        </div>

        {/* ── Toolbar ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>

          {/* Search */}
          <form onSubmit={handleSearch} style={{ position: 'relative', flex: '1 1 220px', maxWidth: 340 }}>
            <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: T.muted, fontSize: '0.72rem', pointerEvents: 'none' }} />
            <input
              className="shop-input"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Search products…"
              style={{ ...inputStyle, width: '100%', paddingLeft: 32, paddingRight: searchInput ? 32 : 10 }}
            />
            {searchInput && (
              <button type="button"
                onClick={() => { setSearchInput(''); setSearch(''); }}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: T.muted, padding: 0, lineHeight: 1 }}>
                <i className="fa-solid fa-xmark" style={{ fontSize: '0.72rem' }} />
              </button>
            )}
          </form>

          {/* Price range */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
            <span style={{ fontFamily: T.font, fontSize: '0.73rem', color: T.muted, whiteSpace: 'nowrap' }}>Price</span>
            <input
              className="shop-input"
              type="number" min="0" placeholder="Min"
              value={priceMin}
              onChange={e => setPriceMin(e.target.value)}
              style={{ ...inputStyle, width: 68, textAlign: 'center' }}
            />
            <span style={{ color: T.muted, fontSize: '0.72rem' }}>–</span>
            <input
              className="shop-input"
              type="number" min="0" placeholder="Max"
              value={priceMax}
              onChange={e => setPriceMax(e.target.value)}
              style={{ ...inputStyle, width: 68, textAlign: 'center' }}
            />
          </div>

          {/* Sort */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <i className="fa-solid fa-arrow-up-wide-short" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: T.muted, fontSize: '0.68rem', pointerEvents: 'none' }} />
            <select
              className="shop-select"
              value={sortBy}
              onChange={e => {
                setSortBy(e.target.value);
                setSearchParams(prev => {
                  const next = new URLSearchParams(prev);
                  next.delete('page');
                  return next;
                });
              }}
              style={{
                ...inputStyle, paddingLeft: 28, paddingRight: 28,
                appearance: 'none', cursor: 'pointer',
                color: sortBy ? T.text : T.muted,
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='11' viewBox='0 0 24 24' fill='none' stroke='%23A89A8A' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'right 9px center',
              }}
            >
              <option value="">Sort by</option>
              <option value="price_asc">Price: Low → High</option>
              <option value="price_desc">Price: High → Low</option>
              <option value="newest">Newest</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>

          {/* Clear */}
          {hasFilters && (
            <button
              onClick={clearAll}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '8px 13px', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.76rem', fontWeight: 600, color: T.text, cursor: 'pointer', flexShrink: 0 }}
            >
              <i className="fa-solid fa-filter-circle-xmark" style={{ fontSize: '0.7rem', color: T.muted }} />
              Clear
            </button>
          )}

          {/* Result count */}
          {!loading && products.length > 0 && (
            <span style={{ marginLeft: 'auto', fontFamily: T.font, fontSize: '0.73rem', color: T.muted, whiteSpace: 'nowrap' }}>
              {total != null ? `${total} products` : `${products.length} result${products.length !== 1 ? 's' : ''}`}
            </span>
          )}
        </div>

        {/* ── Active filter chips ── */}
        {hasFilters && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
            {activeCat && (
              <Chip label={activeCat.name} onRemove={() => { setSearchParams(prev => { const n = new URLSearchParams(prev); n.delete('category'); n.delete('page'); return n; }); }} />
            )}
            {search && <Chip label={`"${search}"`} onRemove={() => { setSearch(''); setSearchInput(''); }} />}
            {priceMin && <Chip label={`Min ${priceMin}`} onRemove={() => setPriceMin('')} />}
            {priceMax && <Chip label={`Max ${priceMax}`} onRemove={() => setPriceMax('')} />}
            {sortBy && <Chip label={{ price_asc: 'Price ↑', price_desc: 'Price ↓', newest: 'Newest', rating: 'Top Rated' }[sortBy]} onRemove={() => setSortBy('')} />}
          </div>
        )}

        {/* ── Grid / states ── */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 18 }}>
            {Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>

        ) : products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '72px 24px', background: '#fff', borderRadius: 16, border: `1.5px solid ${T.border}` }}>
            <div style={{ width: 72, height: 72, borderRadius: 20, background: T.sand, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <i className="fa-solid fa-box-open" style={{ fontSize: '1.8rem', color: T.muted }} />
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: '1.05rem', fontWeight: 700, fontFamily: T.font, color: T.text }}>No products found</h3>
            <p style={{ margin: '0 0 22px', fontSize: '0.82rem', color: T.muted, fontFamily: T.font }}>Try adjusting your filters or search term.</p>
            <button onClick={clearAll} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 20px', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 600, color: T.text, cursor: 'pointer' }}>
              <i className="fa-solid fa-rotate-left" style={{ fontSize: '0.72rem' }} /> Clear filters
            </button>
          </div>

        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 18 }}>
            {products.map(p => <ProductCard key={p.id} p={p} onAddToCart={addToCart} />)}
          </div>
        )}

        {/* ── Pagination ── */}
        {!loading && products.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 44 }}>
            <PageBtn
              label={<><i className="fa-solid fa-arrow-left" style={{ fontSize: '0.65rem' }} /> Prev</>}
              disabled={page <= 1}
              onClick={() => setSearchParams(prev => { const n = new URLSearchParams(prev); n.set('page', String(page - 1)); return n; })}
            />

            {/* Page numbers */}
            {totalPages && totalPages <= 7 && Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
              <PageBtn
                key={n}
                label={n}
                active={n === page}
                onClick={() => setSearchParams(prev => { const n2 = new URLSearchParams(prev); n2.set('page', String(n)); return n2; })}
              />
            ))}
            {(!totalPages || totalPages > 7) && (
              <span style={{ fontFamily: T.font, fontSize: '0.78rem', color: T.muted, padding: '0 6px' }}>Page {page}</span>
            )}

            <PageBtn
              label={<>Next <i className="fa-solid fa-arrow-right" style={{ fontSize: '0.65rem' }} /></>}
              disabled={products.length < 12 || (totalPages && page >= totalPages)}
              primary
              onClick={() => setSearchParams(prev => { const n = new URLSearchParams(prev); n.set('page', String(page + 1)); return n; })}
            />
          </div>
        )}
      </div>
    </PageLayout>
  );
}

/* ─── tiny helpers ───────────────────────────────────────── */
function Chip({ label, onRemove }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px 4px 12px', borderRadius: 99, background: T.sand, border: `1px solid ${T.border}`, fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, color: T.text }}>
      {label}
      <button onClick={onRemove} style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.muted, padding: 0, lineHeight: 1, display: 'flex', alignItems: 'center' }}>
        <i className="fa-solid fa-xmark" style={{ fontSize: '0.65rem' }} />
      </button>
    </span>
  );
}

function PageBtn({ label, onClick, disabled, active, primary }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: '7px 14px', borderRadius: 9,
        border: `1.5px solid ${active ? 'var(--brand)' : primary && !disabled ? 'var(--brand)' : T.border}`,
        background: active ? 'var(--brand)' : primary && !disabled ? hov ? '#c25a1a' : 'var(--brand)' : hov ? T.sand : '#fff',
        color: (active || (primary && !disabled)) ? '#fff' : disabled ? T.muted : T.text,
        fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        transition: 'all 0.14s',
      }}
    >
      {label}
    </button>
  );
}