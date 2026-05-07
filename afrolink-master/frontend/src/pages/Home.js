import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../styles/designTokens'; 

/* ─── Public axios instance — no auth interceptors ─────────── */
const publicApi = axios.create({ baseURL: api.defaults.baseURL });

/* ─── Styles ─────────────────────────────────────────────────── */
const css = `
  .al-home-wrap *, .al-home-wrap *::before, .al-home-wrap *::after {
    box-sizing: border-box;
  }

  .al-home-wrap {
    --h-brown-800: #2C1A0E;
    --h-brown-700: #4A2008;
    --h-orange:    #C8541A;
    --h-orange-lt: #D9672A;
    --h-cream:     #FDF8F0;
    --h-sand:      #F5ECD8;
    --h-sand-dk:   #E8D5B5;
    --h-sand-dkr:  #D4BC96;
    --h-text-dark: #1E0F06;
    --h-text-mid:  #5C2D0A;
    --h-text-muted:#9A6842;
    --h-pad:       clamp(14px, 3.5vw, 48px);
    --h-max-w:     1200px;
    --h-radius-md: 12px;
    --h-radius-lg: 16px;
    font-family: 'Poppins', sans-serif;
    background: var(--h-cream);
    color: var(--h-text-dark);
    min-height: 100vh;
  }

  /* ── Navbar ── */
  .al-home-nav {
    background: var(--h-brown-700);
    height: 62px;
    position: sticky;
    top: 0;
    z-index: 300;
    border-bottom: 1px solid rgba(255,255,255,0.06);
  }
  .al-home-nav-inner {
    max-width: var(--h-max-w);
    margin: 0 auto;
    padding: 0 var(--h-pad);
    height: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .al-home-logo {
    display: flex;
    align-items: center;
    gap: 9px;
    text-decoration: none;
    flex-shrink: 0;
  }
  .al-home-logo-icon {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    background: var(--h-orange);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 8px rgba(200,84,26,0.5);
    flex-shrink: 0;
  }
  .al-home-logo-icon i { color: #fff; font-size: 0.95rem; }
  .al-home-logo-text {
    font-size: 1.4rem;
    font-weight: 700;
    color: #fff;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }
  .al-home-search {
    flex: 1;
    max-width: 480px;
    position: relative;
  }
  .al-home-search input {
    width: 100%;
    padding: 9px 40px 9px 16px;
    border-radius: 28px;
    border: 1.5px solid rgba(255,255,255,0.15);
    background: rgba(255,255,255,0.1);
    color: #fff;
    font-family: 'Poppins', sans-serif;
    font-size: 0.83rem;
    outline: none;
    transition: background 0.2s, border-color 0.2s;
  }
  .al-home-search input::placeholder { color: rgba(255,255,255,0.5); }
  .al-home-search input:focus { background: rgba(255,255,255,0.17); border-color: rgba(255,255,255,0.3); }
  .al-home-search-icon {
    position: absolute; right: 13px; top: 50%; transform: translateY(-50%);
    color: rgba(255,255,255,0.55); font-size: 0.78rem; pointer-events: none;
  }
  .al-home-search-toggle {
    display: none;
    background: none; border: none;
    color: rgba(255,255,255,0.85);
    font-size: 1rem; cursor: pointer;
    padding: 6px 8px; border-radius: 8px;
    align-items: center; justify-content: center;
    transition: background 0.15s;
  }
  .al-home-search-toggle:hover { background: rgba(255,255,255,0.1); }
  .al-home-mobile-search {
    background: var(--h-brown-800);
    padding: 10px var(--h-pad);
    display: none;
    border-bottom: 1px solid rgba(255,255,255,0.08);
  }
  .al-home-mobile-search.open { display: block; }
  .al-home-mobile-search input {
    width: 100%; padding: 10px 16px; border-radius: 28px;
    border: 1.5px solid rgba(255,255,255,0.18);
    background: rgba(255,255,255,0.1); color: #fff;
    font-family: 'Poppins', sans-serif; font-size: 0.85rem; outline: none;
  }
  .al-home-mobile-search input::placeholder { color: rgba(255,255,255,0.45); }
  .al-home-nav-right {
    display: flex; align-items: center; gap: 4px;
    margin-left: auto; flex-shrink: 0;
  }
  .al-home-nbtn {
    display: flex; align-items: center; gap: 6px;
    background: transparent; border: none;
    color: rgba(255,255,255,0.88);
    font-family: 'Poppins', sans-serif;
    font-size: 0.82rem; font-weight: 700;
    cursor: pointer; padding: 7px 11px; border-radius: 24px;
    transition: background 0.15s; white-space: nowrap; text-decoration: none;
  }
  .al-home-nbtn:hover { background: rgba(255,255,255,0.1); }
  .al-home-nbtn.outlined { border: 1.5px solid rgba(255,255,255,0.35); color: #fff; }
  .al-home-nbtn.outlined:hover { background: rgba(255,255,255,0.12); }
  .al-home-cart-wrap { position: relative; display: flex; }
  .al-home-cart-count {
    background: var(--h-orange); color: #fff;
    font-size: 0.58rem; font-weight: 800; border-radius: 50%;
    width: 16px; height: 16px;
    display: flex; align-items: center; justify-content: center;
    position: absolute; top: -4px; right: -4px;
  }

  /* ── Hero ── */
  .al-home-hero {
    position: relative;
    height: clamp(200px, 32vw, 380px);
    display: flex; align-items: center;
    background: var(--h-brown-800); overflow: hidden;
  }
  .al-home-hero-bg {
    position: absolute; inset: 0;
    width: 100%; height: 100%;
    object-fit: cover;
    object-position: center center;
    filter: brightness(0.82) saturate(1.1);
    will-change: transform;
  }
  .al-home-hero-overlay {
    position: absolute; inset: 0;
    background: linear-gradient(
      105deg,
      rgba(28,12,4,0.82) 0%,
      rgba(60,25,6,0.55) 45%,
      rgba(28,12,4,0.18) 100%
    );
  }
  .al-home-hero-content {
    position: relative; z-index: 2;
    max-width: var(--h-max-w); margin: 0 auto;
    padding: 0 var(--h-pad); width: 100%;
  }
  .al-home-hero-h1 {
    font-family: 'Lora', Georgia, serif;
    font-size: clamp(1.9rem, 4.5vw, 3.1rem);
    font-weight: 400;
    font-style: italic;
    color: #fff;
    line-height: 1.2;
    margin-bottom: 24px;
    max-width: 460px;
    text-shadow: 0 2px 18px rgba(0,0,0,0.55);
    letter-spacing: 0.01em;
  }
  .al-home-hero-ctas { display: flex; gap: 10px; flex-wrap: wrap; }
  .al-home-btn-primary {
    text-decoration: none; padding: 11px 24px; border-radius: 28px;
    background: var(--h-orange); color: #fff;
    font-weight: 600; font-size: 0.85rem;
    box-shadow: 0 5px 20px rgba(200,84,26,0.45);
    transition: background 0.18s, transform 0.18s; border: 2px solid transparent;
  }
  .al-home-btn-primary:hover { background: var(--h-orange-lt); transform: translateY(-2px); }
  .al-home-btn-ghost {
    text-decoration: none; padding: 11px 24px; border-radius: 28px;
    border: 2px solid rgba(255,255,255,0.5); color: #fff;
    font-weight: 700; font-size: 0.85rem;
    transition: background 0.18s, border-color 0.18s;
  }
  .al-home-btn-ghost:hover { background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.75); }

  /* ── Body ── */
  .al-home-body { padding: 24px 0 56px; }
  .al-home-page-wrap { max-width: var(--h-max-w); margin: 0 auto; padding: 0 var(--h-pad); }
  .al-home-two-col {
    display: grid; grid-template-columns: 1fr 1fr;
    gap: 28px; align-items: start;
  }
  .al-home-section-hdr {
    font-size: 1.4rem; font-weight: 700;
    color: var(--h-text-dark); margin-bottom: 14px;
    padding-bottom: 10px; border-bottom: 2px solid var(--h-sand-dk);
    letter-spacing: -0.01em;
  }

  /* ── Products ── */
  .al-home-prod-grid {
    display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;
  }
  .al-home-prod-tile {
    border-radius: var(--h-radius-md); overflow: hidden; aspect-ratio: 1/1;
    display: block; text-decoration: none; cursor: pointer;
    background: var(--h-sand); position: relative;
    transition: transform 0.2s, box-shadow 0.2s;
  }
  .al-home-prod-tile:hover { transform: scale(1.03); box-shadow: 0 8px 22px rgba(74,32,8,0.2); }
  .al-home-prod-tile img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .al-home-prod-tile:hover img { filter: brightness(1.07) saturate(1.08); }
  .al-home-prod-label {
    position: absolute; bottom: 0; left: 0; right: 0;
    padding: 28px 8px 7px;
    background: linear-gradient(to top, rgba(30,15,6,0.82), rgba(30,15,6,0.3) 70%, transparent);
    display: flex; flex-direction: column; gap: 1px;
  }
  .al-home-prod-name {
    font-size: 0.65rem; font-weight: 600; color: #fff;
    text-overflow: ellipsis; white-space: nowrap; overflow: hidden;
  }
  .al-home-prod-price {
    font-size: 0.72rem; font-weight: 800;
    color: #FFD580; letter-spacing: 0.01em;
  }
  .al-home-prod-no-img {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 5px; background: var(--h-sand); border-radius: var(--h-radius-md);
    aspect-ratio: 1/1; text-align: center; padding: 10px;
    text-decoration: none; transition: background 0.15s;
  }
  .al-home-prod-no-img:hover { background: var(--h-sand-dk); }
  .al-home-prod-no-img i { font-size: 1.4rem; opacity: 0.35; color: var(--h-text-muted); }
  .al-home-prod-no-img-name {
    font-size: 0.68rem; font-weight: 600; color: var(--h-text-muted);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; width: 100%;
  }
  .al-home-prod-no-img-price {
    font-size: 0.75rem; font-weight: 800; color: var(--h-orange);
  }
  .al-home-empty {
    grid-column: 1 / -1; padding: 36px 20px; text-align: center;
    background: var(--h-sand); border-radius: var(--h-radius-lg);
    color: var(--h-text-muted); font-size: 0.84rem;
  }
  .al-home-empty i { font-size: 2rem; margin-bottom: 10px; display: block; opacity: 0.4; }
  .al-home-empty a {
    display: inline-block; margin-top: 12px; padding: 8px 18px;
    background: var(--h-orange); color: #fff; border-radius: 24px;
    font-weight: 600; font-size: 0.8rem; text-decoration: none;
  }

  /* ── Creators ── */
  .al-home-creator-grid {
    display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;
  }
  .al-home-creator-card {
    border-radius: var(--h-radius-md); background: var(--h-sand);
    padding: 16px 8px 13px; text-align: center;
    border: 2px solid transparent; display: block; text-decoration: none;
    transition: transform 0.18s, box-shadow 0.18s, background 0.18s, border-color 0.18s;
  }
  .al-home-creator-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 18px rgba(74,32,8,0.15);
    border-color: var(--h-sand-dkr);
  }
  .al-home-creator-avatar {
    width: 52px; height: 52px; border-radius: 50%;
    margin: 0 auto 9px; overflow: hidden;
    border: 2.5px solid var(--h-sand-dkr); background: var(--h-sand-dk);
    display: flex; align-items: center; justify-content: center;
  }
  .al-home-creator-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .al-home-creator-avatar i { font-size: 1.3rem; color: var(--h-text-muted); opacity: 0.45; }
  .al-home-creator-name {
    font-size: 0.68rem; font-weight: 700; color: var(--h-text-mid);
    line-height: 1.3; display: block;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .al-home-creator-sub { font-size: 0.6rem; font-weight: 600; color: var(--h-text-muted); display: block; margin-top: 2px; }

  /* ── Skeleton ── */
  .al-home-skeleton {
    background: linear-gradient(90deg, var(--h-sand) 25%, var(--h-sand-dk) 50%, var(--h-sand) 75%);
    background-size: 200% 100%;
    animation: al-shimmer 1.4s infinite;
    border-radius: var(--h-radius-md);
  }
  @keyframes al-shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  /* ════ RESPONSIVE ════ */
  @media (max-width: 1023px) {
    .al-home-two-col { gap: 20px; }
    .al-home-search { max-width: 340px; }
    .al-home-cat-btn { display: none; }
  }
  @media (max-width: 767px) {
    .al-home-two-col { grid-template-columns: 1fr; gap: 28px; }
    .al-home-prod-grid { grid-template-columns: repeat(3, 1fr); gap: 7px; }
    .al-home-creator-grid { grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .al-home-search { display: none; }
    .al-home-search-toggle { display: flex; }
  }
  @media (max-width: 639px) {
    .al-home-logo-text { display: none; }
    .al-home-btn-label { display: none; }
    .al-home-nbtn { padding: 7px 9px; }
    .al-home-prod-grid { grid-template-columns: repeat(2, 1fr); gap: 6px; }
    .al-home-creator-grid { grid-template-columns: repeat(2, 1fr); gap: 8px; }
    .al-home-btn-ghost { display: none; }
    .al-home-hero-h1 { max-width: 100%; }
  }
  @media (max-width: 379px) {
    .al-home-nav-inner { gap: 6px; }
    .al-home-logo-icon { width: 30px; height: 30px; }
    .al-home-prod-grid { gap: 5px; }
    .al-home-creator-grid { gap: 6px; }
    .al-home-creator-avatar { width: 40px; height: 40px; }
    .al-home-section-hdr { font-size: 1.15rem; }
    .al-home-hero { height: clamp(170px, 48vw, 220px); }
  }
`;

export default function Home() {
  const [products,       setProducts]       = useState([]);
  const [vendors,        setVendors]        = useState([]);
  const [loadingProds,   setLoadingProds]   = useState(true);
  const [loadingVendors, setLoadingVendors] = useState(true);
  const [mobileSearch,   setMobileSearch]   = useState(false);
  const [searchQuery,    setSearchQuery]    = useState('');

  const { user } = useAuth();
  const cart      = useCart();
  const cartCount = cart?.items?.length ?? 0;
  const navigate  = useNavigate();

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      navigate(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
      setMobileSearch(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    publicApi.get('/products?limit=6&is_active=true')
      .then(r => {
        if (cancelled) return;
        const list = r.data?.data ?? r.data?.products ?? r.data ?? [];
        setProducts(Array.isArray(list) ? list : []);
      })
      .catch(() => { if (!cancelled) setProducts([]); })
      .finally(() => { if (!cancelled) setLoadingProds(false); });

    publicApi.get('/users?role=vendor&limit=6')
      .then(r => {
        if (cancelled) return;
        const list = r.data?.data ?? r.data?.users ?? r.data ?? [];
        setVendors(Array.isArray(list) ? list : []);
      })
      .catch(() => { if (!cancelled) setVendors([]); })
      .finally(() => { if (!cancelled) setLoadingVendors(false); });

    return () => { cancelled = true; };
  }, []);

  const accountPath = user?.role === 'vendor' ? '/vendor'
    : user?.role === 'driver' ? '/driver'
    : '/account';

  return (
    <div className="al-home-wrap">
      <style>{css}</style>

      {/* ════ NAVBAR ════ */}
      <nav className="al-home-nav">
        <div className="al-home-nav-inner">

          <Link to="/" className="al-home-logo">
            <div className="al-home-logo-icon"><i className="fa-solid fa-seedling" /></div>
            <span className="al-home-logo-text">AfroLink</span>
          </Link>

          <div className="al-home-search">
            <input
              placeholder="Search products, creators…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={handleSearch}
            />
            <i className="fa-solid fa-magnifying-glass al-home-search-icon" />
          </div>

          <button
            className="al-home-search-toggle"
            onClick={() => setMobileSearch(s => !s)}
            aria-label="Toggle search"
          >
            <i className={`fa-solid fa-${mobileSearch ? 'xmark' : 'magnifying-glass'}`} />
          </button>

          <div className="al-home-nav-right">
            <Link to="/shop" className="al-home-nbtn al-home-cat-btn">
              <i className="fa-solid fa-grip" />
              <span className="al-home-btn-label">Categories</span>
            </Link>

            {user ? (
              <Link to={accountPath} className="al-home-nbtn outlined">
                <i className="fa-regular fa-circle-user" />
                <span className="al-home-btn-label">Account</span>
              </Link>
            ) : (
              <Link to="/login" className="al-home-nbtn outlined">
                <i className="fa-regular fa-circle-user" />
                <span className="al-home-btn-label">Login</span>
              </Link>
            )}

            <div className="al-home-cart-wrap">
              <Link to="/cart" className="al-home-nbtn">
                <i className="fa-solid fa-bag-shopping" />
                <span className="al-home-btn-label">Cart</span>
              </Link>
              {cartCount > 0 && <span className="al-home-cart-count">{cartCount}</span>}
            </div>
          </div>

        </div>
      </nav>

      {/* Mobile search bar */}
      <div className={`al-home-mobile-search${mobileSearch ? ' open' : ''}`}>
        <input
          placeholder="Search products, creators…"
          autoFocus={mobileSearch}
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          onKeyDown={handleSearch}
        />
      </div>

      {/* ════ HERO ════ */}
      <section className="al-home-hero">
        <img
          className="al-home-hero-bg"
          src="https://images.unsplash.com/photo-1552710307-537199cd41c0?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
          alt=""
          aria-hidden="true"
          fetchpriority="high"
          loading="eager"
          decoding="async"
        />
        <div className="al-home-hero-overlay" />
        <div className="al-home-hero-content">
          <h1 className="al-home-hero-h1">Shop, Cook, and Share African Flavours</h1>
          <div className="al-home-hero-ctas">
            <Link to="/shop"                 className="al-home-btn-primary">Start Shopping</Link>
            <Link to="/register?role=vendor" className="al-home-btn-ghost">Become a Seller</Link>
          </div>
        </div>
      </section>

      {/* ════ BODY ════ */}
      <div className="al-home-body">
        <div className="al-home-page-wrap">
          <div className="al-home-two-col">

            {/* Products */}
            <div>
              <div className="al-home-section-hdr">Products</div>
              <div className="al-home-prod-grid">
                {loadingProds ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="al-home-skeleton" style={{ aspectRatio:'1/1' }} />
                  ))
                ) : products.length === 0 ? (
                  <div className="al-home-empty">
                    <i className="fa-solid fa-box-open" />
                    <p>No products yet</p>
                    <Link to="/shop">Browse shop</Link>
                  </div>
                ) : products.map(p => (
                  p.image_url ? (
                    <Link key={p.id} to={`/shop/${p.id}`} className="al-home-prod-tile">
                      <img src={p.image_url} alt={p.name} loading="lazy" />
                      <div className="al-home-prod-label">
                        <span className="al-home-prod-name">{p.name}</span>
                        <span className="al-home-prod-price">
                          {formatPrice(p.sale_price ?? p.base_price, p.currency)}
                        </span>
                      </div>
                    </Link>
                  ) : (
                    <Link key={p.id} to={`/shop/${p.id}`} className="al-home-prod-no-img">
                      <i className="fa-solid fa-box" />
                      <span className="al-home-prod-no-img-name">{p.name}</span>
                      <span className="al-home-prod-no-img-price">
                        {formatPrice(p.sale_price ?? p.base_price, p.currency)}
                      </span>
                    </Link>
                  )
                ))}
              </div>
            </div>

            {/* Creators */}
            <div>
              <div className="al-home-section-hdr">Creators</div>
              <div className="al-home-creator-grid">
                {loadingVendors ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="al-home-skeleton" style={{ height:110 }} />
                  ))
                ) : vendors.length === 0 ? (
                  <div className="al-home-empty">
                    <i className="fa-solid fa-users" />
                    <p>No creators yet</p>
                  </div>
                ) : vendors.map(v => {
                  const name = (
                    v.profile?.display_name
                    ?? `${v.profile?.first_name ?? ''} ${v.profile?.last_name ?? ''}`.trim()
                  ) || v.email?.split('@')[0] || 'Vendor';
                  const avatar = v.profile?.avatar_url;

                  return (
                    <Link key={v.id} to={`/shop?vendorId=${v.id}`} className="al-home-creator-card">
                      <div className="al-home-creator-avatar">
                        {avatar
                          ? <img src={avatar} alt={name} loading="lazy" />
                          : <i className="fa-solid fa-user" />}
                      </div>
                      <span className="al-home-creator-name">{name}</span>
                      <span className="al-home-creator-sub">Vendor</span>
                    </Link>
                  );
                })}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}