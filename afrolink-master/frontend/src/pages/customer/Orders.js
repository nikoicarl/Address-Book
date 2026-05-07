import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import PageLayout from '../../components/common/PageLayout';
import { T, formatPrice, STATUS_BADGE } from '../../styles/designTokens';

const FILTERS = [
  { key: 'all',       label: 'All Orders', icon: 'fa-border-all'     },
  { key: 'pending',   label: 'Pending',    icon: 'fa-clock'          },
  { key: 'confirmed', label: 'Confirmed',  icon: 'fa-circle-check'   },
  { key: 'preparing', label: 'Preparing',  icon: 'fa-fire-burner'    },
  { key: 'shipped',   label: 'Shipped',    icon: 'fa-truck-fast'     },
  { key: 'delivered', label: 'Delivered',  icon: 'fa-house-chimney'  },
  { key: 'cancelled', label: 'Cancelled',  icon: 'fa-ban'            },
];

/* ─── Badge ──────────────────────────────────────────────── */
function Badge({ type, children }) {
  const map = {
    green:  { bg: T.greenBg,  color: T.green,  dot: T.greenDot  },
    yellow: { bg: T.yellowBg, color: T.yellow, dot: T.yellowDot },
    blue:   { bg: '#EFF6FF',  color: '#1E40AF', dot: '#3b82f6'  },
    red:    { bg: T.redBg,    color: T.red,    dot: T.redDot    },
    grey:   { bg: T.greyBg,   color: T.grey,   dot: T.greyDot   },
  };
  const s = map[type] ?? map.grey;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 99, background: s.bg, color: s.color, fontFamily: T.font, fontSize: '0.7rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {children}
    </span>
  );
}

/* ─── Skeleton row ───────────────────────────────────────── */
function SkeletonRow() {
  const cell = (w) => (
    <div style={{ height: 14, borderRadius: 6, background: T.sand, width: w, animation: 'skPulse 1.4s ease-in-out infinite' }} />
  );
  return (
    <tr>
      {['60%','50%','40%','70%','55%','45%','30%'].map((w, i) => (
        <td key={i} style={{ padding: '14px 18px' }}>{cell(w)}</td>
      ))}
    </tr>
  );
}

/* ─── Mobile Order Card ──────────────────────────────────── */
function OrderCard({ o }) {
  const currency = o.currency ?? 'CAD';
  return (
    <div style={{ background: '#fff', borderRadius: T.radius, border: `1.5px solid ${T.border}`, padding: '16px', marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div>
          <p style={{ margin: 0, fontFamily: T.font, fontWeight: 800, fontSize: '0.92rem', color: T.text }}>
            #{o.order_number}
          </p>
          <p style={{ margin: '3px 0 0', fontFamily: T.font, fontSize: '0.7rem', color: T.muted }}>
            {new Date(o.placed_at).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' })}
            {o.item_count != null && ` · ${o.item_count} item${o.item_count !== 1 ? 's' : ''}`}
          </p>
        </div>
        <p style={{ margin: 0, fontFamily: T.font, fontWeight: 800, fontSize: '1rem', color: T.brand }}>
          {formatPrice(o.total_amount, currency)}
        </p>
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        <Badge type={STATUS_BADGE[o.status] ?? 'grey'}>{o.status}</Badge>
        <Badge type={o.payment_status === 'paid' ? 'green' : 'yellow'}>{o.payment_status}</Badge>
      </div>
      <Link
        to={`/orders/${o.id}`}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, border: `1.5px solid ${T.border}`, background: T.cream, color: T.text, textDecoration: 'none', fontFamily: T.font, fontSize: '0.75rem', fontWeight: 600, transition: 'border-color 0.14s' }}
        onMouseEnter={e => e.currentTarget.style.borderColor = T.brand}
        onMouseLeave={e => e.currentTarget.style.borderColor = T.border}
      >
        <i className="fa-solid fa-route" style={{ fontSize: '0.65rem', color: T.brand }} />Track Order
      </Link>
    </div>
  );
}

/* ─── Main ───────────────────────────────────────────────── */
export default function CustomerOrders() {
  const [orders,  setOrders]  = useState([]);
  const [filter,  setFilter]  = useState('all');
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');
  const [hovRow,  setHovRow]  = useState(null);

  useEffect(() => {
    setLoading(true);
    const url = filter === 'all'
      ? '/orders?limit=100'
      : `/orders?status=${filter}&limit=100`;
    api.get(url)
      .then(r => setOrders(r.data?.data ?? []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [filter]);

  const displayed = orders.filter(o =>
    !search.trim() || o.order_number?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <PageLayout>
      <style>{`
        @keyframes fadeUp  { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        @keyframes skPulse { 0%,100%{opacity:1} 50%{opacity:0.45} }

        .co-wrap { max-width: 1000px; margin: 0 auto; padding: 40px 24px 80px; animation: fadeUp 0.3s ease; font-family: ${T.font}; }

        /* filter pills scroll */
        .co-pills-wrap { position: relative; }
        .co-pills-wrap::after {
          content: ''; pointer-events: none; position: absolute;
          top: 0; right: 0; bottom: 0; width: 40px;
          background: linear-gradient(to right, transparent, ${T.cream});
        }
        .co-pills { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }
        .co-pills::-webkit-scrollbar { display: none; }

        /* table */
        .co-table-wrap { background: #fff; border-radius: ${T.radius}px; border: 1.5px solid ${T.border}; overflow: hidden; }
        .co-table { width: 100%; border-collapse: collapse; font-family: ${T.font}; }
        .co-table thead tr { background: ${T.cream}; border-bottom: 1.5px solid ${T.border}; }
        .co-table th { padding: 12px 18px; text-align: left; font-size: 0.67rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: ${T.muted}; white-space: nowrap; }
        .co-table td { padding: 14px 18px; font-size: 0.84rem; color: ${T.text}; border-bottom: 1px solid ${T.border}; transition: background 0.1s; }
        .co-table tbody tr:last-child td { border-bottom: none; }
        .co-table tbody tr:hover td { background: ${T.cream}; }

        /* responsive */
        @media (max-width: 640px) {
          .co-wrap { padding: 24px 16px 60px; }
          .co-desktop { display: none !important; }
          .co-mobile  { display: flex   !important; }
          .co-toolbar { flex-direction: column; align-items: stretch; }
          .co-search-wrap { width: 100%; }
          .co-search-wrap input { width: 100%; }
        }
        @media (min-width: 641px) {
          .co-desktop { display: block !important; }
          .co-mobile  { display: none  !important; }
        }
      `}</style>

      <div className="co-wrap">

        {/* ── Header ── */}
        <div style={{ marginBottom: 28 }}>
          <p style={{ margin: '0 0 4px', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: T.muted }}>
            My Account
          </p>
          <h1 style={{ margin: '0 0 4px', fontSize: '1.9rem', fontWeight: 800, color: T.text, lineHeight: 1.1 }}>My Orders</h1>
          <p style={{ margin: 0, fontSize: '0.78rem', color: T.muted }}>
            {loading ? 'Loading…' : `${orders.length} order${orders.length !== 1 ? 's' : ''} in your history`}
          </p>
        </div>

        {/* ── Toolbar ── */}
        <div className="co-toolbar" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          {/* Filter pills */}
          <div className="co-pills-wrap" style={{ flex: 1, minWidth: 0 }}>
            <div className="co-pills">
              {FILTERS.map(f => {
                const active = filter === f.key;
                const count  = f.key === 'all' ? orders.length : orders.filter(o => o.status === f.key).length;
                return (
                  <button
                    key={f.key}
                    onClick={() => setFilter(f.key)}
                    style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 13px', borderRadius: 99, border: `1.5px solid ${active ? T.brand : T.border}`, background: active ? T.brand : '#fff', color: active ? '#fff' : T.muted, fontFamily: T.font, fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.14s', whiteSpace: 'nowrap' }}
                  >
                    <i className={`fa-solid ${f.icon}`} style={{ fontSize: '0.62rem' }} />
                    {f.label}
                    {!loading && (
                      <span style={{ padding: '1px 7px', borderRadius: 99, background: active ? 'rgba(255,255,255,0.22)' : T.sand, color: active ? '#fff' : T.text, fontSize: '0.67rem', fontWeight: 700 }}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search */}
          <div className="co-search-wrap" style={{ position: 'relative', flexShrink: 0 }}>
            <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: T.muted, fontSize: '0.72rem', pointerEvents: 'none' }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search order #…"
              style={{ paddingLeft: 32, paddingRight: 12, paddingTop: 8, paddingBottom: 8, borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.8rem', color: T.text, width: 190, outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.15s' }}
              onFocus={e => e.target.style.borderColor = T.brand}
              onBlur={e => e.target.style.borderColor = T.border}
            />
          </div>
        </div>

        {/* ── Empty state ── */}
        {!loading && displayed.length === 0 && (
          <div style={{ textAlign: 'center', padding: '64px 24px', background: '#fff', borderRadius: T.radius, border: `1.5px solid ${T.border}` }}>
            <div style={{ width: 72, height: 72, borderRadius: 20, background: T.sand, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
              <i className="fa-solid fa-bag-shopping" style={{ fontSize: '1.6rem', color: T.muted, opacity: 0.5 }} />
            </div>
            <h3 style={{ margin: '0 0 8px', fontFamily: T.font, fontWeight: 700, fontSize: '1rem', color: T.text }}>
              {search ? 'No matching orders' : filter === 'all' ? 'No orders yet' : `No ${filter} orders`}
            </h3>
            <p style={{ margin: '0 0 22px', fontFamily: T.font, fontSize: '0.82rem', color: T.muted }}>
              {search ? 'Try a different order number.' : filter === 'all' ? 'Your orders will appear here once you shop.' : `You have no ${filter} orders.`}
            </p>
            {filter === 'all' && !search ? (
              <Link to="/shop" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 22px', borderRadius: T.radius, background: T.brand, color: '#fff', textDecoration: 'none', fontFamily: T.font, fontSize: '0.85rem', fontWeight: 700 }}>
                <i className="fa-solid fa-bag-shopping" style={{ fontSize: '0.75rem' }} />Shop Now
              </Link>
            ) : (
              <button onClick={() => { setFilter('all'); setSearch(''); }} style={{ padding: '9px 18px', borderRadius: T.radius, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 600, color: T.text, cursor: 'pointer' }}>
                Clear filters
              </button>
            )}
          </div>
        )}

        {/* ══ Desktop table ══ */}
        {(loading || displayed.length > 0) && (
          <div className="co-desktop">
            <div className="co-table-wrap">
              <table className="co-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Date</th>
                    <th>Items</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th>Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {loading
                    ? [1,2,3,4].map(i => <SkeletonRow key={i} />)
                    : displayed.map(o => {
                        const currency = o.currency ?? 'CAD';
                        return (
                          <tr
                            key={o.id}
                            onMouseEnter={() => setHovRow(o.id)}
                            onMouseLeave={() => setHovRow(null)}
                          >
                            <td>
                              <span style={{ fontWeight: 800, fontSize: '0.88rem', color: T.text }}>
                                #{o.order_number}
                              </span>
                            </td>
                            <td style={{ whiteSpace: 'nowrap', color: T.muted }}>
                              {new Date(o.placed_at).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' })}
                            </td>
                            <td style={{ color: T.muted }}>
                              {o.item_count != null ? `${o.item_count} item${o.item_count !== 1 ? 's' : ''}` : '—'}
                            </td>
                            <td><Badge type={STATUS_BADGE[o.status] ?? 'grey'}>{o.status}</Badge></td>
                            <td><Badge type={o.payment_status === 'paid' ? 'green' : 'yellow'}>{o.payment_status}</Badge></td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              <span style={{ fontWeight: 800, fontSize: '0.88rem', color: T.brand }}>
                                {formatPrice(o.total_amount, currency)}
                              </span>
                            </td>
                            <td>
                              <Link
                                to={`/orders/${o.id}`}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 13px', borderRadius: 8, border: `1.5px solid ${hovRow === o.id ? T.brand : T.border}`, background: hovRow === o.id ? T.cream : '#fff', color: T.text, textDecoration: 'none', fontFamily: T.font, fontSize: '0.74rem', fontWeight: 600, transition: 'all 0.13s', whiteSpace: 'nowrap' }}
                              >
                                <i className="fa-solid fa-route" style={{ fontSize: '0.62rem', color: T.brand }} />Track
                              </Link>
                            </td>
                          </tr>
                        );
                      })
                  }
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ══ Mobile cards ══ */}
        {!loading && displayed.length > 0 && (
          <div className="co-mobile" style={{ flexDirection: 'column' }}>
            {displayed.map(o => <OrderCard key={o.id} o={o} />)}
          </div>
        )}

      </div>
    </PageLayout>
  );
}