import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

import { T } from '../../styles/designTokens';

const NAV_LINKS = [
  { label: 'Shop',      icon: 'fa-shop',      to: '/shop'               },
  { label: 'Community', icon: 'fa-users',      to: '/community'          },
  { label: 'Recipes',   icon: 'fa-bowl-food',  to: '/community?tab=recipes' },
];

const PORTAL_MAP = {
  vendor:   '/vendor',
  driver:   '/driver',
  admin:    '/admin',
  customer: '/account',
};

/* ── hook: window width ─────────────────────────────────── */
function useWindowWidth() {
  const [width, setWidth] = React.useState(
    typeof window !== 'undefined' ? window.innerWidth : 1024
  );
  React.useEffect(() => {
    const handler = () => setWidth(window.innerWidth);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  return width;
}

/* ── component ──────────────────────────────────────────── */
export default function PageLayout({ children }) {
  const { user, logout } = useAuth();
  const { count }        = useCart();
  const navigate         = useNavigate();
  const location         = useLocation();

  const width   = useWindowWidth();
  const isMobile = width < 640;
  const isTablet = width < 900;

  /* dropdown (avatar) */
  const [dropOpen,    setDropOpen]    = React.useState(false);
  const dropRef = React.useRef(null);

  /* mobile drawer */
  const [drawerOpen,  setDrawerOpen]  = React.useState(false);

  /* close avatar dropdown on outside click */
  React.useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setDropOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  /* close drawer on route change */
  React.useEffect(() => { setDrawerOpen(false); }, [location.pathname]);

  /* lock body scroll when drawer is open */
  React.useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawerOpen]);

  const portalLink = () => {
    if (!user) return '/account';
    return PORTAL_MAP[user.role] || '/account';
  };

  const handleLogout = () => {
    logout();
    setDrawerOpen(false);
    setDropOpen(false);
    navigate('/');
  };

  /* ── render ── */
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', minHeight: '100vh',
      background: T.cream, fontFamily: T.font,
    }}>

      {/* ── Navbar ─────────────────────────────────────────── */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: isMobile ? '0 16px' : '0 28px',
        height: isMobile ? 52 : 58,
        background: T.cream,
        borderBottom: `1px solid ${T.border}`,
        gap: 12,
      }}>

        {/* Logo */}
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 7, background: T.brand,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <i className="fa-solid fa-earth-africa" style={{ color: '#fff', fontSize: '0.7rem' }} />
          </div>
          <span style={{ fontWeight: 800, fontSize: '0.9rem', color: T.text, letterSpacing: '-0.01em' }}>
            AfroLink
          </span>
        </Link>

        {/* Center links — hidden on mobile/tablet */}
        {!isTablet && (
          <nav style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {NAV_LINKS.map(link => (
              <NavLink key={link.to} link={link} />
            ))}
          </nav>
        )}

        {/* Right actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 4 : 6, flexShrink: 0 }}>

          {/* Search — always visible */}
          <NavIconBtn to="/shop" icon="fa-magnifying-glass" title="Search" />

          {/* Cart — always visible */}
          <div style={{ position: 'relative' }}>
            <NavIconBtn to="/cart" icon="fa-cart-shopping" title="Cart" />
            {count > 0 && (
              <span style={{
                position: 'absolute', top: -3, right: -3,
                width: 17, height: 17, borderRadius: '50%',
                background: T.brand, color: '#fff',
                fontSize: '0.6rem', fontWeight: 700, fontFamily: T.font,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: `2px solid ${T.cream}`, pointerEvents: 'none',
              }}>
                {count > 9 ? '9+' : count}
              </span>
            )}
          </div>

          {/* Avatar dropdown — desktop only */}
          {!isMobile && user && (
            <div ref={dropRef} style={{ position: 'relative' }}>
              <AvatarButton
                user={user}
                dropOpen={dropOpen}
                onClick={() => setDropOpen(o => !o)}
              />
              {dropOpen && (
                <AvatarDropdown
                  user={user}
                  portalLink={portalLink()}
                  onClose={() => setDropOpen(false)}
                  onLogout={handleLogout}
                />
              )}
            </div>
          )}

          {/* Auth buttons — desktop only, logged-out */}
          {!isMobile && !user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <AuthLink to="/login"    label="Sign in"   outline />
              <AuthLink to="/register" label="Join free"          />
            </div>
          )}

          {/* Hamburger — tablet + mobile */}
          {isTablet && (
            <HamburgerBtn open={drawerOpen} onClick={() => setDrawerOpen(o => !o)} />
          )}
        </div>
      </header>

      {/* ── Mobile / Tablet Drawer ─────────────────────────── */}
      {isTablet && (
        <>
          {/* Backdrop */}
          <div
            onClick={() => setDrawerOpen(false)}
            style={{
              position: 'fixed', inset: 0, zIndex: 98,
              background: 'rgba(28,20,16,0.35)',
              backdropFilter: 'blur(2px)',
              opacity: drawerOpen ? 1 : 0,
              pointerEvents: drawerOpen ? 'auto' : 'none',
              transition: 'opacity 0.25s ease',
            }}
          />

          {/* Drawer panel */}
          <div style={{
            position: 'fixed',
            top: isMobile ? 52 : 58,
            right: 0,
            width: Math.min(320, width),
            height: `calc(100vh - ${isMobile ? 52 : 58}px)`,
            background: T.cream,
            borderLeft: `1px solid ${T.border}`,
            zIndex: 99,
            transform: drawerOpen ? 'translateX(0)' : 'translateX(100%)',
            transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
          }}>

            {/* Nav links section */}
            <div style={{ padding: '8px 0' }}>
              <DrawerSectionLabel>Navigate</DrawerSectionLabel>
              {NAV_LINKS.map(link => (
                <DrawerNavLink
                  key={link.to}
                  link={link}
                  onClose={() => setDrawerOpen(false)}
                />
              ))}
            </div>

            <div style={{ height: 1, background: T.border, margin: '4px 16px' }} />

            {/* Auth section */}
            {user ? (
              <div style={{ padding: '8px 0' }}>
                <DrawerSectionLabel>Account</DrawerSectionLabel>

                {/* User chip */}
                <div style={{
                  margin: '4px 12px 8px',
                  padding: '10px 12px',
                  background: T.sand,
                  borderRadius: 10,
                  border: `1px solid ${T.border}`,
                }}>
                  <div style={{ fontWeight: 700, fontSize: '0.82rem', color: T.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user.email}
                  </div>
                  <div style={{ fontSize: '0.69rem', color: T.muted, textTransform: 'capitalize', marginTop: 2 }}>
                    {user.role}
                  </div>
                </div>

                <DrawerLink icon="fa-gauge-high" label="My Dashboard" to={portalLink()} onClose={() => setDrawerOpen(false)} />
                <DrawerLink icon="fa-bag-shopping" label="My Orders"   to="/account/orders" onClose={() => setDrawerOpen(false)} />

                <div style={{ height: 1, background: T.border, margin: '4px 16px' }} />

                <DrawerLogoutBtn onLogout={handleLogout} />
              </div>
            ) : (
              <div style={{ padding: '12px 12px 8px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link
                  to="/register"
                  onClick={() => setDrawerOpen(false)}
                  style={{
                    display: 'block', textAlign: 'center',
                    textDecoration: 'none', fontFamily: T.font,
                    fontSize: '0.85rem', fontWeight: 700,
                    color: '#fff', background: T.brand,
                    padding: '11px 0', borderRadius: 10,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.14)',
                  }}
                >
                  Join free
                </Link>
                <Link
                  to="/login"
                  onClick={() => setDrawerOpen(false)}
                  style={{
                    display: 'block', textAlign: 'center',
                    textDecoration: 'none', fontFamily: T.font,
                    fontSize: '0.85rem', fontWeight: 600,
                    color: T.text, background: '#fff',
                    padding: '11px 0', borderRadius: 10,
                    border: `1.5px solid ${T.border}`,
                  }}
                >
                  Sign in
                </Link>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Main ─────────────────────────────────────────────── */}
      <main style={{ flex: 1 }}>
        {children}
      </main>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer style={{
        background: '#2A1208',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        padding: isMobile ? '16px' : '20px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: isMobile ? 4 : 6,
        fontFamily: T.font,
        fontSize: isMobile ? '0.7rem' : '0.75rem',
        fontWeight: 500,
        color: 'rgba(255,255,255,0.4)',
        textAlign: 'center',
      }}>
        <span>© {new Date().getFullYear()} AfroLink Inc.</span>
        {!isMobile && <span style={{ opacity: 0.3 }}>·</span>}
        {!isMobile && <span>All rights reserved.</span>}
        <span style={{ opacity: 0.3 }}>·</span>
        <FooterLink to="/terms"   label="Terms"   />
        <span style={{ opacity: 0.3 }}>·</span>
        <FooterLink to="/privacy" label="Privacy" />
      </footer>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   Sub-components
══════════════════════════════════════════════════════════ */

/* Desktop nav link */
function NavLink({ link }) {
  const [hov, setHov] = React.useState(false);
  return (
    <Link
      to={link.to}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        textDecoration: 'none', fontFamily: T.font, fontSize: '0.78rem',
        fontWeight: 500, color: hov ? T.text : '#6B5A4E',
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '6px 12px', borderRadius: 7,
        background: hov ? T.sand : 'transparent',
        transition: 'background 0.15s, color 0.15s',
      }}
    >
      <i className={`fa-solid ${link.icon}`} style={{ fontSize: '0.7rem' }} />
      {link.label}
    </Link>
  );
}

/* Icon button */
function NavIconBtn({ to, icon, title }) {
  const [hov, setHov] = React.useState(false);
  return (
    <Link
      to={to}
      title={title}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        textDecoration: 'none',
        width: 34, height: 34, borderRadius: 8,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: hov ? T.sand : 'transparent',
        border: `1.5px solid ${hov ? T.border : 'transparent'}`,
        color: hov ? T.text : T.muted,
        fontSize: '0.85rem', transition: 'all 0.15s',
      }}
    >
      <i className={`fa-solid ${icon}`} />
    </Link>
  );
}

/* Hamburger button */
function HamburgerBtn({ open, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={open ? 'Close menu' : 'Open menu'}
      aria-expanded={open}
      style={{
        width: 34, height: 34, borderRadius: 8,
        border: `1.5px solid ${open ? T.border : 'transparent'}`,
        background: open ? T.sand : 'transparent',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', flexShrink: 0,
        transition: 'all 0.15s',
      }}
    >
      <i
        className={`fa-solid ${open ? 'fa-xmark' : 'fa-bars'}`}
        style={{ fontSize: '0.85rem', color: T.muted, transition: 'all 0.15s' }}
      />
    </button>
  );
}

/* Avatar button */
function AvatarButton({ user, dropOpen, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: 34, height: 34, borderRadius: '50%',
        border: `1.5px solid ${dropOpen ? T.brand : T.border}`,
        background: T.sand, cursor: 'pointer', padding: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden', transition: 'border-color 0.15s',
      }}
    >
      {user.avatar_url
        ? <img src={user.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : <i className="fa-solid fa-user" style={{ fontSize: '0.75rem', color: T.muted }} />}
    </button>
  );
}

/* Avatar dropdown */
function AvatarDropdown({ user, portalLink, onClose, onLogout }) {
  return (
    <div style={{
      position: 'absolute', top: 'calc(100% + 8px)', right: 0,
      width: 210, background: '#fff',
      border: `1.5px solid ${T.border}`, borderRadius: 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.10)',
      overflow: 'hidden', zIndex: 200,
    }}>
      <div style={{ padding: '12px 14px 10px', borderBottom: `1px solid ${T.border}` }}>
        <div style={{ fontFamily: T.font, fontWeight: 700, fontSize: '0.82rem', color: T.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {user.email}
        </div>
        <div style={{ fontFamily: T.font, fontSize: '0.69rem', color: T.muted, textTransform: 'capitalize', marginTop: 1 }}>
          {user.role}
        </div>
      </div>

      <DropItem icon="fa-gauge-high"   label="My Dashboard" to={portalLink}        onClose={onClose} />
      <DropItem icon="fa-bag-shopping" label="My Orders"    to="/account/orders"   onClose={onClose} />

      <div style={{ height: 1, background: T.border, margin: '4px 0' }} />

      <button
        onClick={onLogout}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 9,
          padding: '9px 14px', background: 'none', border: 'none',
          fontFamily: T.font, fontSize: '0.78rem', fontWeight: 500,
          color: '#b91c1c', cursor: 'pointer', textAlign: 'left',
          transition: 'background 0.12s',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#FEE2E2'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'none'; }}
      >
        <i className="fa-solid fa-arrow-right-from-bracket" style={{ fontSize: '0.72rem', width: 14 }} />
        Sign out
      </button>
    </div>
  );
}

/* Desktop dropdown item */
function DropItem({ icon, label, to, onClose }) {
  const [hov, setHov] = React.useState(false);
  return (
    <Link
      to={to}
      onClick={onClose}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 9,
        padding: '9px 14px', fontFamily: T.font, fontSize: '0.78rem',
        fontWeight: 500, color: T.text,
        background: hov ? T.sand : 'transparent',
        transition: 'background 0.12s',
      }}
    >
      <i className={`fa-solid ${icon}`} style={{ fontSize: '0.72rem', width: 14, color: T.muted }} />
      {label}
    </Link>
  );
}

/* Auth link (desktop) */
function AuthLink({ to, label, outline }) {
  const [hov, setHov] = React.useState(false);
  return (
    <Link
      to={to}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        textDecoration: 'none', fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600,
        padding: '7px 14px', borderRadius: 8,
        ...(outline
          ? {
              color: T.text, background: hov ? T.sand : '#fff',
              border: `1.5px solid ${T.border}`,
            }
          : {
              color: '#fff', background: T.brand, border: 'none',
              boxShadow: '0 2px 8px rgba(0,0,0,0.14)',
              opacity: hov ? 0.88 : 1,
            }
        ),
        transition: 'all 0.15s',
      }}
    >
      {label}
    </Link>
  );
}

/* Drawer section label */
function DrawerSectionLabel({ children }) {
  return (
    <div style={{
      padding: '6px 16px 4px',
      fontSize: '0.65rem', fontWeight: 700,
      fontFamily: T.font, color: T.muted,
      textTransform: 'uppercase', letterSpacing: '0.08em',
    }}>
      {children}
    </div>
  );
}

/* Drawer nav link (with icon + active indicator) */
function DrawerNavLink({ link, onClose }) {
  const [hov, setHov] = React.useState(false);
  return (
    <Link
      to={link.to}
      onClick={onClose}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 12,
        padding: '11px 16px', fontFamily: T.font, fontSize: '0.88rem',
        fontWeight: 600, color: hov ? T.brand : T.text,
        background: hov ? T.sand : 'transparent',
        transition: 'all 0.15s',
      }}
    >
      <span style={{
        width: 32, height: 32, borderRadius: 8,
        background: hov ? T.brand : T.sand,
        border: `1px solid ${T.border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, transition: 'all 0.15s',
      }}>
        <i
          className={`fa-solid ${link.icon}`}
          style={{ fontSize: '0.72rem', color: hov ? '#fff' : T.muted, transition: 'color 0.15s' }}
        />
      </span>
      {link.label}
    </Link>
  );
}

/* Drawer generic link */
function DrawerLink({ icon, label, to, onClose }) {
  const [hov, setHov] = React.useState(false);
  return (
    <Link
      to={to}
      onClick={onClose}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 9,
        padding: '10px 16px', fontFamily: T.font, fontSize: '0.82rem',
        fontWeight: 500, color: T.text,
        background: hov ? T.sand : 'transparent',
        transition: 'background 0.12s',
      }}
    >
      <i className={`fa-solid ${icon}`} style={{ fontSize: '0.72rem', width: 14, color: T.muted }} />
      {label}
    </Link>
  );
}

/* Drawer logout button */
function DrawerLogoutBtn({ onLogout }) {
  const [hov, setHov] = React.useState(false);
  return (
    <button
      onClick={onLogout}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: '100%', display: 'flex', alignItems: 'center', gap: 9,
        padding: '10px 16px', background: hov ? '#FEE2E2' : 'none',
        border: 'none', fontFamily: T.font, fontSize: '0.82rem',
        fontWeight: 500, color: '#b91c1c',
        cursor: 'pointer', textAlign: 'left',
        transition: 'background 0.12s',
      }}
    >
      <i className="fa-solid fa-arrow-right-from-bracket" style={{ fontSize: '0.72rem', width: 14 }} />
      Sign out
    </button>
  );
}

/* Footer link */
function FooterLink({ to, label }) {
  const [hov, setHov] = React.useState(false);
  return (
    <Link
      to={to}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        color: hov ? '#fff' : 'rgba(255,255,255,0.5)',
        textDecoration: 'none',
        transition: 'color 0.15s',
      }}
    >
      {label}
    </Link>
  );
}