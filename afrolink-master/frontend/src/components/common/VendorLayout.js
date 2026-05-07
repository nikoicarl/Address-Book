import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const BRAND  = '#7B3A10';
export const CREAM  = '#FDFAF6';
export const SAND   = '#F0E8DC';
export const BORDER = '#E8DDD2';
export const MUTED  = '#B0A090';
export const TEXT   = '#1C1410';
export const FONT   = "'Poppins', sans-serif";

const NAV_TOP = [
  { label: 'Overview',   icon: 'fa-house',                  to: '/vendor/'          },
  { label: 'Products',   icon: 'fa-box-open',               to: '/vendor/products'  },
  { label: 'Orders',     icon: 'fa-bag-shopping',           to: '/vendor/orders'    },
  { label: 'Promotions', icon: 'fa-square-poll-horizontal', to: '/vendor/promotions'},
];
const NAV_MID = [
  { label: 'Content (Recipes & Videos)', icon: 'fa-photo-film', to: '/vendor/content' },
];
const NAV_BOT = [
  { label: 'Payouts',  icon: 'fa-circle-dollar-to-slot', to: '/vendor/payouts'  },
  { label: 'Settings', icon: 'fa-gear',                  to: '/vendor/settings' },
];

const SITE_NAV = [
  { label: 'Shop',      to: '/shop'      },
  { label: 'Recipes',   to: '/recipes'   },
  { label: 'Community', to: '/community' },
  { label: 'Events',    to: '/events'    },
];

/* ─── breakpoint hook ───────────────────────────────────── */
function useIsMobile(breakpoint = 768) {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < breakpoint
  );
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < breakpoint);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, [breakpoint]);
  return isMobile;
}

/* ─── NavItem ───────────────────────────────────────────── */
function NavItem({ item, active, onClick }) {
  return (
    <Link to={item.to} onClick={onClick} style={{ textDecoration: 'none' }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 9,
        padding: '9px 12px', borderRadius: 8, marginBottom: 2,
        background: active ? BRAND : 'transparent',
        color: active ? '#fff' : '#6B5A4E',
        fontSize: item.label.length > 16 ? '0.72rem' : '0.78rem',
        fontWeight: active ? 600 : 400,
        fontFamily: FONT, cursor: 'pointer',
        lineHeight: 1.3,
        transition: 'background 0.15s',
      }}>
        <i className={`fa-solid ${item.icon}`} style={{ fontSize: '0.75rem', width: 14, textAlign: 'center', flexShrink: 0 }} />
        {item.label}
      </div>
    </Link>
  );
}

/* ─── Sidebar content (shared between desktop & drawer) ─── */
function SidebarContent({ path, onNavClick }) {
  const { user, logout } = useAuth();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '18px 10px' }}>

      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 6px 26px' }}>
        <div style={{ width: 28, height: 28, borderRadius: 7, background: BRAND, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <i className="fa-solid fa-store" style={{ color: '#fff', fontSize: '0.7rem' }} />
        </div>
        <span style={{ fontWeight: 800, fontSize: '0.88rem', color: TEXT }}>AfroLink</span>
      </div>

      {/* Top nav */}
      {NAV_TOP.map(item => (
        <NavItem key={item.to} item={item}
          active={path === item.to || (item.to === '/vendor/' && path === '/vendor')}
          onClick={onNavClick}
        />
      ))}

      {/* Mid section */}
      <div style={{ margin: '14px 0' }}>
        {NAV_MID.map(item => (
          <NavItem key={item.to} item={item} active={path === item.to} onClick={onNavClick} />
        ))}
      </div>

      {/* Bottom nav */}
      <div style={{ marginTop: 'auto' }}>
        <div style={{ height: 1, background: BORDER, margin: '0 6px 10px' }} />
        {NAV_BOT.map(item => (
          <NavItem key={item.to} item={item} active={path === item.to} onClick={onNavClick} />
        ))}

        {/* Mobile-only: user row + sign out inside drawer */}
        <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 8, background: SAND, display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 30, height: 30, borderRadius: '50%', background: BORDER, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {user?.avatar_url
              ? <img src={user.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : <i className="fa-solid fa-user" style={{ fontSize: '0.68rem', color: MUTED }} />}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0, fontFamily: FONT, fontSize: '0.74rem', fontWeight: 600, color: TEXT, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name ?? user?.email ?? 'Vendor'}
            </p>
            <p style={{ margin: 0, fontFamily: FONT, fontSize: '0.66rem', color: MUTED }}>Vendor account</p>
          </div>
          <button
            onClick={logout}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: MUTED, padding: 4, fontSize: '0.8rem' }}
            title="Sign out"
          >
            <i className="fa-solid fa-right-from-bracket" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main layout ───────────────────────────────────────── */
export default function VendorLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const path = location.pathname;
  const isMobile = useIsMobile(768);
  const [drawerOpen, setDrawerOpen] = useState(false);

  /* close drawer on route change */
  useEffect(() => { setDrawerOpen(false); }, [location.pathname]);

  /* close drawer on Escape */
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') setDrawerOpen(false);
  }, []);
  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  /* prevent body scroll when drawer is open */
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawerOpen]);

  return (
    <div style={{ display: 'flex', height: '100vh', background: CREAM, fontFamily: FONT, overflow: 'hidden' }}>

      {/* ══ DESKTOP SIDEBAR (hidden on mobile) ══ */}
      {!isMobile && (
        <aside style={{
          width: 195, flexShrink: 0, background: CREAM,
          borderRight: `1px solid ${BORDER}`,
        }}>
          <SidebarContent path={path} onNavClick={null} />
        </aside>
      )}

      {/* ══ MOBILE DRAWER OVERLAY ══ */}
      {isMobile && drawerOpen && (
        <>
          {/* Backdrop */}
          <div
            onClick={() => setDrawerOpen(false)}
            style={{
              position: 'fixed', inset: 0, zIndex: 40,
              background: 'rgba(28,20,16,0.45)',
              backdropFilter: 'blur(2px)',
              WebkitBackdropFilter: 'blur(2px)',
              animation: 'fadeIn 0.2s ease',
            }}
          />
          {/* Drawer panel */}
          <aside style={{
            position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 50,
            width: 240, background: CREAM,
            borderRight: `1px solid ${BORDER}`,
            boxShadow: '4px 0 24px rgba(0,0,0,0.12)',
            animation: 'slideInLeft 0.22s ease',
            overflowY: 'auto',
          }}>
            {/* Close button */}
            <button
              onClick={() => setDrawerOpen(false)}
              style={{
                position: 'absolute', top: 14, right: 12,
                background: SAND, border: 'none', borderRadius: 7,
                width: 28, height: 28, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: TEXT, fontSize: '0.75rem',
              }}
            >
              <i className="fa-solid fa-xmark" />
            </button>
            <SidebarContent path={path} onNavClick={() => setDrawerOpen(false)} />
          </aside>
        </>
      )}

      {/* ══ MAIN AREA ══ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>

        {/* ── Header ── */}
        <header style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: isMobile ? '11px 16px' : '13px 22px',
          borderBottom: `1px solid ${BORDER}`,
          background: CREAM, flexShrink: 0, gap: 12,
        }}>

          {/* Left: hamburger (mobile) or wordmark (desktop) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            {isMobile && (
              <button
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu"
                style={{
                  background: SAND, border: `1px solid ${BORDER}`,
                  borderRadius: 8, width: 34, height: 34, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: TEXT, fontSize: '0.82rem', flexShrink: 0,
                }}
              >
                <i className="fa-solid fa-bars" />
              </button>
            )}
            <span style={{ fontWeight: 700, fontSize: isMobile ? '0.85rem' : '0.92rem', color: TEXT }}>
              AfroLink
            </span>
          </div>

          {/* Centre: site-wide nav (hidden on mobile) */}
          {!isMobile && (
            <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {SITE_NAV.map(link => (
                <Link key={link.to} to={link.to} style={{
                  textDecoration: 'none', fontFamily: FONT, fontSize: '0.76rem',
                  fontWeight: 500, color: '#6B5A4E',
                  padding: '5px 11px', borderRadius: 7,
                  background: location.pathname.startsWith(link.to) ? SAND : 'transparent',
                }}>
                  {link.label}
                </Link>
              ))}
            </nav>
          )}

          {/* Right: bell + avatar + status + sign-out */}
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 10 : 14, flexShrink: 0 }}>
            <i className="fa-regular fa-bell" style={{ fontSize: '0.95rem', color: MUTED, cursor: 'pointer' }} />

            <div style={{ width: 30, height: 30, borderRadius: '50%', background: SAND, border: `1.5px solid ${BORDER}`, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {user?.avatar_url
                ? <img src={user.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : <i className="fa-solid fa-user" style={{ fontSize: '0.68rem', color: MUTED }} />}
            </div>

            {/* Online status — hidden on mobile to save space */}
            {!isMobile && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.76rem', fontWeight: 600, color: TEXT }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
                Online
              </div>
            )}

            {/* Sign out — desktop only; mobile uses drawer */}
            {!isMobile && (
              <button
                onClick={logout}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '5px 12px', borderRadius: 7,
                  border: `1.5px solid ${BORDER}`, background: '#fff',
                  fontFamily: FONT, fontSize: '0.73rem', fontWeight: 500,
                  color: '#6B5A4E', cursor: 'pointer',
                }}
              >
                <i className="fa-solid fa-right-from-bracket" style={{ fontSize: '0.68rem' }} />
                Sign out
              </button>
            )}
          </div>
        </header>

        {/* ── Page content ── */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {children}
        </div>
      </div>

      {/* ── CSS keyframe animations ── */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes slideInLeft {
          from { transform: translateX(-100%); }
          to   { transform: translateX(0);     }
        }
      `}</style>
    </div>
  );
}