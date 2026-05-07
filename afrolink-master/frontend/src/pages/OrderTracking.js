import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import PageLayout from '../components/common/PageLayout';
import { T, formatPrice, STATUS_BADGE } from '../styles/designTokens';

/* ─── Progress steps ─────────────────────────────────────── */
const STEPS = [
  { key: 'pending',   icon: 'fa-clock',         label: 'Order Placed', sub: 'We received your order'       },
  { key: 'confirmed', icon: 'fa-circle-check',  label: 'Confirmed',    sub: 'Vendor confirmed your order'  },
  { key: 'preparing', icon: 'fa-fire-burner',   label: 'Preparing',    sub: 'Your order is being prepared' },
  { key: 'shipped',   icon: 'fa-truck-fast',    label: 'On the Way',   sub: 'Your order is in transit'     },
  { key: 'delivered', icon: 'fa-house-chimney', label: 'Delivered',    sub: 'Enjoy your order!'            },
];

const STATUS_ORDER = ['pending', 'confirmed', 'preparing', 'ready', 'shipped', 'delivered'];

/* ─── Badge ──────────────────────────────────────────────── */
function Badge({ type, children }) {
  const map = {
    green:  { bg: T.greenBg,  color: T.green,  dot: T.greenDot  },
    yellow: { bg: T.yellowBg, color: T.yellow, dot: T.yellowDot },
    red:    { bg: T.redBg,    color: T.red,    dot: T.redDot    },
    grey:   { bg: T.greyBg,   color: T.grey,   dot: T.greyDot   },
  };
  const s = map[type] ?? map.grey;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 11px', borderRadius: 99, background: s.bg, color: s.color, fontFamily: T.font, fontSize: '0.7rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {children}
    </span>
  );
}

/* ─── Skeleton loader ────────────────────────────────────── */
function Skeleton({ w = '100%', h = 18, radius = 8 }) {
  return <div style={{ width: w, height: h, borderRadius: radius, background: T.sand, animation: 'skPulse 1.4s ease-in-out infinite' }} />;
}

/* ─── Address block ──────────────────────────────────────── */
function AddressBlock({ addr }) {
  if (!addr || !Object.keys(addr).length) return <p style={{ fontFamily: T.font, fontSize: '0.8rem', color: T.muted, margin: 0 }}>No address on record</p>;
  const a = typeof addr === 'string' ? JSON.parse(addr) : addr;
  return (
    <div style={{ fontFamily: T.font, fontSize: '0.8rem', color: T.text, lineHeight: 1.8 }}>
      {(a.name || a.full_name) && <div style={{ fontWeight: 600 }}>{a.name ?? a.full_name}</div>}
      {a.address_line1 && <div>{a.address_line1}</div>}
      {a.address_line2 && <div>{a.address_line2}</div>}
      {(a.city || a.province || a.postal_code) && (
        <div>{[a.city, a.province, a.postal_code].filter(Boolean).join(', ')}</div>
      )}
      {a.country && <div style={{ color: T.muted }}>{a.country}</div>}
      {a.phone && (
        <div style={{ color: T.muted, marginTop: 4 }}>
          <i className="fa-solid fa-phone" style={{ marginRight: 5, fontSize: '0.65rem' }} />{a.phone}
        </div>
      )}
    </div>
  );
}

/* ─── Info tile ──────────────────────────────────────────── */
function InfoTile({ icon, label, children }) {
  return (
    <div style={{ background: '#fff', border: `1.5px solid ${T.border}`, borderRadius: T.radius, padding: '14px 16px' }}>
      <p style={{ margin: '0 0 8px', fontFamily: T.font, fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.muted, display: 'flex', alignItems: 'center', gap: 6 }}>
        <i className={`fa-solid ${icon}`} style={{ color: T.brand }} />{label}
      </p>
      {children}
    </div>
  );
}

/* ─── Main ───────────────────────────────────────────────── */
export default function OrderTracking() {
  const { id } = useParams();
  const [order,   setOrder]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(false);

  useEffect(() => {
    api.get(`/orders/${id}`)
      .then(r => setOrder(r.data?.data ?? r.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [id]);

  const currentIdx = STATUS_ORDER.indexOf(order?.status ?? '');
  const currency   = order?.currency ?? 'CAD';
  const items      = order?.items ?? order?.order_items ?? [];
  const addr       = order?.shipping_address;

  return (
    <PageLayout>
      <style>{`
        @keyframes fadeUp   { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        @keyframes skPulse  { 0%,100%{opacity:1} 50%{opacity:0.45} }

        .ot-wrap { max-width: 780px; margin: 0 auto; padding: 40px 24px 80px; animation: fadeUp 0.35s ease; font-family: ${T.font}; }

        /* progress track */
        .ot-steps { display: flex; align-items: flex-start; gap: 0; margin-bottom: 32px; }
        .ot-step  { flex: 1; display: flex; flex-direction: column; align-items: center; position: relative; }
        .ot-step:not(:last-child)::after {
          content: ''; position: absolute; top: 18px; left: 50%; width: 100%;
          height: 2px; background: ${T.border}; z-index: 0;
        }
        .ot-step.done::after,
        .ot-step.active::after { background: ${T.brandHex}; }

        .ot-dot {
          width: 36px; height: 36px; border-radius: 50%; border: 2px solid ${T.border};
          background: #fff; display: flex; align-items: center; justify-content: center;
          font-size: 0.72rem; color: ${T.muted}; z-index: 1; flex-shrink: 0;
          transition: all 0.3s ease;
        }
        .ot-dot.done   { background: ${T.greenBg};  border-color: ${T.green};  color: ${T.green}; }
        .ot-dot.active { background: ${T.brandHex}; border-color: ${T.brandHex}; color: #fff; box-shadow: 0 0 0 4px ${T.brandLight}; }

        .ot-step-label { margin-top: 8px; text-align: center; }
        .ot-step-label .main { font-size: 0.68rem; font-weight: 700; color: ${T.muted}; }
        .ot-step-label .main.done   { color: ${T.green}; }
        .ot-step-label .main.active { color: ${T.brandHex}; }

        /* mobile: vertical steps */
        @media (max-width: 560px) {
          .ot-wrap { padding: 24px 16px 60px; }
          .ot-steps { flex-direction: column; gap: 0; align-items: stretch; }
          .ot-step { flex-direction: row; align-items: flex-start; gap: 14px; padding-bottom: 24px; }
          .ot-step:not(:last-child)::after {
            top: 36px; left: 17px; width: 2px; height: 100%; transform: none;
          }
          .ot-step-label { margin-top: 6px; text-align: left; }
          .ot-step-label .sub { display: block !important; }
        }
        @media (min-width: 561px) {
          .ot-step-label .sub { display: none; }
        }

        /* two-col info grid */
        .ot-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 20px; }
        @media (max-width: 560px) { .ot-info-grid { grid-template-columns: 1fr; } }
      `}</style>

      <div className="ot-wrap">

        {/* ── Back link ── */}
        <Link to="/account/orders"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.muted, textDecoration: 'none', marginBottom: 24, transition: 'color 0.14s' }}
          onMouseEnter={e => e.currentTarget.style.color = T.text}
          onMouseLeave={e => e.currentTarget.style.color = T.muted}
        >
          <i className="fa-solid fa-arrow-left" style={{ fontSize: '0.62rem' }} />My Orders
        </Link>

        {/* ── Loading skeletons ── */}
        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Skeleton h={32} w="55%" />
            <Skeleton h={16} w="35%" />
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2,3].map(i => <Skeleton key={i} h={60} />)}
            </div>
          </div>
        )}

        {/* ── Error ── */}
        {error && (
          <div style={{ textAlign: 'center', padding: '60px 24px' }}>
            <div style={{ width: 72, height: 72, borderRadius: 20, background: T.redBg, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <i className="fa-solid fa-receipt" style={{ fontSize: '1.6rem', color: T.red }} />
            </div>
            <h2 style={{ fontFamily: T.font, fontWeight: 700, fontSize: '1.15rem', color: T.text, margin: '0 0 8px' }}>Order not found</h2>
            <p style={{ fontFamily: T.font, fontSize: '0.82rem', color: T.muted, margin: '0 0 24px' }}>We couldn't find order #{id}.</p>
            <Link to="/account/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: T.radius, background: T.brand, color: '#fff', textDecoration: 'none', fontFamily: T.font, fontSize: '0.83rem', fontWeight: 700 }}>
              <i className="fa-solid fa-arrow-left" style={{ fontSize: '0.65rem' }} />Back to My Orders
            </Link>
          </div>
        )}

        {!loading && !error && order && (
          <>
            {/* ── Header ── */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 28, flexWrap: 'wrap' }}>
              <div>
                <p style={{ margin: '0 0 3px', fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: T.muted }}>
                  AfroLink Market
                </p>
                <h1 style={{ margin: '0 0 4px', fontFamily: T.font, fontSize: '1.8rem', fontWeight: 800, color: T.text, lineHeight: 1.1 }}>
                  Order #{order.order_number}
                </h1>
                <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.78rem', color: T.muted }}>
                  Placed {new Date(order.placed_at).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <Badge type={STATUS_BADGE[order.status] ?? 'grey'}>{order.status}</Badge>
                <Badge type={order.payment_status === 'paid' ? 'green' : 'yellow'}>
                  {order.payment_status === 'paid' ? 'Paid' : 'Payment Pending'}
                </Badge>
              </div>
            </div>

            {/* ── Progress tracker ── */}
            <div style={{ background: '#fff', border: `1.5px solid ${T.border}`, borderRadius: T.radius, padding: '28px 24px', marginBottom: 20 }}>
              <p style={{ margin: '0 0 24px', fontFamily: T.font, fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.muted, display: 'flex', alignItems: 'center', gap: 7 }}>
                <i className="fa-solid fa-route" style={{ color: T.brand }} />Delivery Status
              </p>

              {order.status === 'cancelled' ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px', borderRadius: T.radius, background: T.redBg, border: `1.5px solid #fca5a5` }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: T.red, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <i className="fa-solid fa-ban" style={{ color: '#fff', fontSize: '0.9rem' }} />
                  </div>
                  <div>
                    <p style={{ margin: 0, fontFamily: T.font, fontWeight: 700, fontSize: '0.88rem', color: T.red }}>Order Cancelled</p>
                    <p style={{ margin: '3px 0 0', fontFamily: T.font, fontSize: '0.73rem', color: T.muted }}>This order has been cancelled.</p>
                  </div>
                </div>
              ) : (
                <div className="ot-steps">
                  {STEPS.map((step, i) => {
                    const stepIdx = STATUS_ORDER.indexOf(step.key);
                    const done    = stepIdx < currentIdx;
                    const active  = stepIdx === currentIdx;
                    return (
                      <div key={step.key} className={`ot-step${done ? ' done' : active ? ' active' : ''}`}>
                        <div className={`ot-dot${done ? ' done' : active ? ' active' : ''}`}>
                          {done
                            ? <i className="fa-solid fa-check" style={{ fontSize: '0.65rem' }} />
                            : <i className={`fa-solid ${step.icon}`} />}
                        </div>
                        <div className="ot-step-label">
                          <div className={`main${done ? ' done' : active ? ' active' : ''}`}>{step.label}</div>
                          <div className="sub" style={{ fontSize: '0.67rem', color: T.muted, marginTop: 2 }}>{step.sub}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── Info tiles: date + address ── */}
            <div className="ot-info-grid">
              <InfoTile icon="fa-calendar-days" label="Order Date">
                <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.82rem', fontWeight: 600, color: T.text }}>
                  {new Date(order.placed_at).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
                <p style={{ margin: '2px 0 0', fontFamily: T.font, fontSize: '0.7rem', color: T.muted }}>
                  {new Date(order.placed_at).toLocaleTimeString('en-CA', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </InfoTile>
              <InfoTile icon="fa-location-dot" label="Shipping To">
                <AddressBlock addr={addr} />
              </InfoTile>
            </div>

            {/* ── Items ── */}
            <div style={{ background: '#fff', border: `1.5px solid ${T.border}`, borderRadius: T.radius, overflow: 'hidden', marginBottom: 20 }}>
              {/* Section header */}
              <div style={{ padding: '14px 20px', borderBottom: `1px solid ${T.border}`, background: T.cream, display: 'flex', alignItems: 'center', gap: 8 }}>
                <i className="fa-solid fa-box-open" style={{ color: T.brand, fontSize: '0.82rem' }} />
                <span style={{ fontFamily: T.font, fontWeight: 700, fontSize: '0.85rem', color: T.text }}>
                  Items Ordered ({items.length})
                </span>
              </div>

              {/* Item rows */}
              <div style={{ padding: '0 20px' }}>
                {items.length === 0 ? (
                  <p style={{ fontFamily: T.font, fontSize: '0.8rem', color: T.muted, padding: '20px 0', textAlign: 'center' }}>No item details available.</p>
                ) : items.map((item, idx) => (
                  <div key={item.id ?? idx} style={{ display: 'flex', gap: 14, padding: '14px 0', borderBottom: idx < items.length - 1 ? `1px solid ${T.border}` : 'none', alignItems: 'center' }}>
                    <div style={{ width: 52, height: 52, borderRadius: 10, background: T.sand, flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${T.border}` }}>
                      {(item.image_url || item.product?.image_url)
                        ? <img src={item.image_url ?? item.product.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <i className="fa-solid fa-box-open" style={{ color: T.muted, opacity: 0.35, fontSize: '1rem' }} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontFamily: T.font, fontWeight: 600, fontSize: '0.85rem', color: T.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.product_name ?? item.product?.name ?? item.name ?? `Item #${idx + 1}`}
                      </p>
                      <p style={{ margin: '3px 0 0', fontFamily: T.font, fontSize: '0.7rem', color: T.muted }}>
                        Qty {item.quantity} × {formatPrice(item.unit_price, item.currency ?? currency)}
                      </p>
                    </div>
                    <span style={{ fontFamily: T.font, fontWeight: 700, fontSize: '0.88rem', color: T.brand, flexShrink: 0 }}>
                      {formatPrice(item.total_price ?? item.unit_price * item.quantity, item.currency ?? currency)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Totals footer */}
              <div style={{ padding: '14px 20px', borderTop: `1.5px solid ${T.border}`, background: T.cream }}>
                {parseFloat(order.discount_amount ?? 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}>
                    <span style={{ fontFamily: T.font, fontSize: '0.78rem', color: T.muted }}>Discount</span>
                    <span style={{ fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.green }}>−{formatPrice(order.discount_amount, currency)}</span>
                  </div>
                )}
                {parseFloat(order.tax_amount ?? 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}>
                    <span style={{ fontFamily: T.font, fontSize: '0.78rem', color: T.muted }}>Tax</span>
                    <span style={{ fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.text }}>{formatPrice(order.tax_amount, currency)}</span>
                  </div>
                )}
                {parseFloat(order.shipping_amount ?? 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}>
                    <span style={{ fontFamily: T.font, fontSize: '0.78rem', color: T.muted }}>
                      <i className="fa-solid fa-truck-fast" style={{ marginRight: 5, fontSize: '0.65rem' }} />Delivery
                    </span>
                    <span style={{ fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.text }}>{formatPrice(order.shipping_amount, currency)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, marginTop: 6, borderTop: `1px solid ${T.border}` }}>
                  <span style={{ fontFamily: T.font, fontSize: '0.78rem', fontWeight: 700, color: T.text, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Total</span>
                  <span style={{ fontFamily: T.font, fontSize: '1.5rem', fontWeight: 800, color: T.text, lineHeight: 1 }}>
                    {formatPrice(order.total_amount, currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* ── Notes ── */}
            {order.notes && (
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '14px 16px', borderRadius: T.radius, background: T.yellowBg, border: `1.5px solid #fde68a`, marginBottom: 20 }}>
                <i className="fa-solid fa-note-sticky" style={{ color: T.yellow, marginTop: 2, flexShrink: 0 }} />
                <div>
                  <p style={{ margin: '0 0 3px', fontFamily: T.font, fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.yellow }}>Order Notes</p>
                  <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.8rem', color: T.yellow, lineHeight: 1.6 }}>{order.notes}</p>
                </div>
              </div>
            )}

            {/* ── Actions ── */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to="/shop"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: T.radius, background: T.brand, color: '#fff', textDecoration: 'none', fontFamily: T.font, fontSize: '0.83rem', fontWeight: 700, transition: 'opacity 0.15s' }}
                onMouseEnter={e => e.currentTarget.style.opacity = '0.88'}
                onMouseLeave={e => e.currentTarget.style.opacity = '1'}
              >
                <i className="fa-solid fa-bag-shopping" style={{ fontSize: '0.75rem' }} />Shop Again
              </Link>
              <Link to="/account/orders"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: T.radius, border: `1.5px solid ${T.border}`, background: '#fff', color: T.text, textDecoration: 'none', fontFamily: T.font, fontSize: '0.83rem', fontWeight: 600, transition: 'background 0.14s' }}
                onMouseEnter={e => e.currentTarget.style.background = T.cream}
                onMouseLeave={e => e.currentTarget.style.background = '#fff'}
              >
                <i className="fa-solid fa-list" style={{ fontSize: '0.75rem' }} />All Orders
              </Link>
            </div>
          </>
        )}
      </div>
    </PageLayout>
  );
}