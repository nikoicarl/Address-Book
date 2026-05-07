import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { toast } from 'react-toastify';
import VendorLayout from '../../components/common/VendorLayout';
import { T } from '../../styles/designTokens';
const BRAND = T.brand;

/* ─── currency ───────────────────────────────────────────── */
const CURRENCY_SYMBOLS = {
  CAD: 'CA$', USD: '$', EUR: '€', GBP: '£',
  NGN: '₦', GHS: 'GH₵', KES: 'KSh', ZAR: 'R',
};
const DEFAULT_CURRENCY = 'CAD';
function sym(code) {
  if (!code) return CURRENCY_SYMBOLS[DEFAULT_CURRENCY];
  return CURRENCY_SYMBOLS[code] ?? code;
}

/* ─── constants ──────────────────────────────────────────── */
const PAGE_SIZE_OPTIONS = [10, 25, 50];

const STATUS_BADGE = {
  pending:   'yellow',
  confirmed: 'blue',
  preparing: 'yellow',
  ready:     'blue',
  shipped:   'blue',
  delivered: 'green',
  cancelled: 'red',
};

/* Statuses that can be advanced to the next step */
const NEXT_STATUS = {
  pending:   'confirmed',
  confirmed: 'preparing',
  preparing: 'ready',
  ready:     'shipped',
  shipped:   'delivered',
};

/* Statuses that can be cancelled */
const CANCELLABLE = new Set(['pending', 'confirmed']);

const FILTERS = [
  { key: 'all',       label: 'All',       icon: 'fa-border-all'     },
  { key: 'pending',   label: 'Pending',   icon: 'fa-clock'          },
  { key: 'active',    label: 'Active',    icon: 'fa-circle-check'   },
  { key: 'delivered', label: 'Delivered', icon: 'fa-truck-ramp-box' },
  { key: 'cancelled', label: 'Cancelled', icon: 'fa-circle-xmark'   },
];

const COLUMNS = [
  { key: 'order_number',   label: 'Order',   sortable: true  },
  { key: 'placed_at',      label: 'Date',    sortable: true  },
  { key: 'status',         label: 'Status',  sortable: true  },
  { key: 'payment_status', label: 'Payment', sortable: true  },
  { key: 'total_amount',   label: 'Total',   sortable: true  },
  { key: '_action',        label: 'Actions', sortable: false },
];

/* ─── atoms ──────────────────────────────────────────────── */
function Badge({ type, children }) {
  const map = {
    green:  { bg: T.greenBg,  color: T.green,  dot: '#22c55e' },
    yellow: { bg: T.yellowBg, color: T.yellow, dot: '#f59e0b' },
    blue:   { bg: T.blueBg,   color: T.blue,   dot: '#3b82f6' },
    red:    { bg: T.redBg,    color: T.red,    dot: '#ef4444' },
    grey:   { bg: T.greyBg,   color: T.grey,   dot: '#9ca3af' },
  };
  const s = map[type] ?? map.grey;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 99, background: s.bg, color: s.color, fontFamily: T.font, fontSize: '0.7rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {children}
    </span>
  );
}

function SortIcon({ col, sortKey, sortDir }) {
  if (col !== sortKey) return <i className="fa-solid fa-sort" style={{ opacity: 0.3, fontSize: '0.6rem', marginLeft: 4 }} />;
  return <i className={`fa-solid fa-sort-${sortDir === 'asc' ? 'up' : 'down'}`} style={{ fontSize: '0.6rem', marginLeft: 4, color: BRAND }} />;
}

/* Small icon-only action button */
function ActionBtn({ icon, title, variant = 'outline', onClick, disabled }) {
  const [hov, setHov] = useState(false);
  const styles = {
    outline: { bg: hov ? T.cream  : '#fff',    border: `1.5px solid ${T.border}`,             color: hov ? T.text  : T.muted  },
    primary: { bg: hov ? '#c25a1a' : BRAND,  border: 'none',                               color: '#fff'               },
    danger:  { bg: hov ? T.redBg : '#fff',    border: `1.5px solid ${hov ? '#fca5a5' : T.border}`, color: hov ? T.red : T.muted },
  };
  const s = styles[variant] ?? styles.outline;
  return (
    <button
      title={title}
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ width: 30, height: 30, borderRadius: 7, border: s.border, background: s.bg, color: s.color, cursor: disabled ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', transition: 'all 0.13s', opacity: disabled ? 0.4 : 1, flexShrink: 0 }}
    >
      <i className={`fa-solid ${icon}`} />
    </button>
  );
}

/* Advance status pill button (used in drawer footer + mobile cards) */
function AdvanceButton({ label, onClick }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 13px', borderRadius: 8, border: 'none', background: hov ? '#c25a1a' : BRAND, color: '#fff', fontFamily: T.font, fontSize: '0.73rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s', whiteSpace: 'nowrap' }}
    >
      <i className="fa-solid fa-arrow-right" style={{ fontSize: '0.62rem' }} />
      Mark {label}
    </button>
  );
}

/* ─── Cancel confirmation modal ──────────────────────────── */
function CancelModal({ order, onConfirm, onClose }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy]     = useState(false);

  const submit = async () => {
    setBusy(true);
    await onConfirm(order.id, reason.trim());
    setBusy(false);
  };

  useEffect(() => {
    const h = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 420, boxShadow: '0 20px 60px rgba(0,0,0,0.18)', fontFamily: T.font }}>
        {/* Header */}
        <div style={{ padding: '18px 22px 0', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: T.redBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ color: T.red, fontSize: '1rem' }} />
          </div>
          <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 7, border: `1.5px solid ${T.border}`, background: '#fff', color: T.muted, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', marginTop: 4 }}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        {/* Body */}
        <div style={{ padding: '14px 22px 20px' }}>
          <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 700, color: T.text }}>Cancel Order #{order.order_number}?</h3>
          <p style={{ margin: '0 0 16px', fontSize: '0.8rem', color: T.muted, lineHeight: 1.6 }}>
            This will mark the order as cancelled. The customer may be eligible for a refund depending on your policy.
          </p>
          <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, color: T.text, marginBottom: 6 }}>
            Reason <span style={{ color: T.muted, fontWeight: 400 }}>(optional)</span>
          </label>
          <textarea
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="e.g. Item out of stock, customer requested…"
            rows={3}
            style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 9, border: `1.5px solid ${T.border}`, fontFamily: T.font, fontSize: '0.8rem', color: T.text, resize: 'vertical', outline: 'none', lineHeight: 1.5 }}
          />
        </div>
        {/* Footer */}
        <div style={{ padding: '12px 22px 18px', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button onClick={onClose} disabled={busy} style={{ padding: '8px 16px', borderRadius: 8, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.text, cursor: 'pointer' }}>
            Keep Order
          </button>
          <button onClick={submit} disabled={busy} style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: busy ? T.muted : T.red, color: '#fff', fontFamily: T.font, fontSize: '0.78rem', fontWeight: 700, cursor: busy ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            {busy ? <><i className="fa-solid fa-spinner fa-spin" />Cancelling…</> : <><i className="fa-solid fa-ban" />Cancel Order</>}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Order Detail Drawer ────────────────────────────────── */
function OrderDrawer({ order, detail, loading, onClose, onAdvance, onCancel }) {
  /* Resolve currency from the fetched detail first, then the list row */
  const orderCurrency = detail?.currency ?? order?.currency ?? DEFAULT_CURRENCY;
  const orderSym      = sym(orderCurrency);
  const nextSt        = order ? NEXT_STATUS[order.status] : null;
  const canCancel     = order && CANCELLABLE.has(order.status);

  useEffect(() => {
    if (!order) return;
    const h = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [order, onClose]);

  if (!order) return null;

  const addr = (() => {
    const raw = detail?.shipping_address ?? order.shipping_address ?? {};
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  })();
  const items = detail?.items ?? detail?.order_items ?? [];

  const LineRow = ({ label, value, bold, accent, negative }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0' }}>
      <span style={{ fontFamily: T.font, fontSize: '0.79rem', color: bold ? T.text : T.muted }}>{label}</span>
      <span style={{ fontFamily: T.font, fontSize: '0.79rem', fontWeight: bold ? 700 : 500, color: negative ? T.green : accent ? BRAND : T.text }}>
        {value}
      </span>
    </div>
  );

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 1000, animation: 'fadeIn 0.2s ease' }} />

      {/* Drawer panel */}
      <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: '100%', maxWidth: 480, background: '#fff', zIndex: 1001, display: 'flex', flexDirection: 'column', boxShadow: '-8px 0 40px rgba(0,0,0,0.14)', animation: 'slideIn 0.25s cubic-bezier(0.16,1,0.3,1)', fontFamily: T.font }}>

        {/* Header */}
        <div style={{ padding: '18px 22px', borderBottom: `1px solid ${T.border}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, background: T.cream, flexShrink: 0 }}>
          <div>
            <p style={{ margin: 0, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.muted }}>Order Details</p>
            <h2 style={{ margin: '2px 0 4px', fontSize: '1.15rem', fontWeight: 800, color: T.text }}>#{order.order_number}</h2>
            <p style={{ margin: 0, fontSize: '0.72rem', color: T.muted }}>
              {new Date(order.placed_at).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', color: T.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', flexShrink: 0, marginTop: 2 }}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Scrollable body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 22px 24px' }}>

          {/* Status badges */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
            <Badge type={STATUS_BADGE[order.status] ?? 'grey'}>{order.status}</Badge>
            <Badge type={order.payment_status === 'paid' ? 'green' : 'yellow'}>{order.payment_status}</Badge>
            {orderCurrency && (
              <span style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 10px', borderRadius: 99, background: T.greyBg, color: T.grey, fontFamily: T.font, fontSize: '0.68rem', fontWeight: 600 }}>
                {orderCurrency}
              </span>
            )}
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[80, 130, 100].map((h, i) => <div key={i} style={{ height: h, borderRadius: 10, background: T.sand }} />)}
            </div>
          ) : (
            <>
              {/* Items */}
              {items.length > 0 && (
                <section style={{ marginBottom: 18 }}>
                  <p style={{ margin: '0 0 10px', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.muted }}>
                    Items ({items.length})
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {items.map((item, idx) => {
                      /* Item may have its own currency (multi-vendor); fall back to order currency */
                      const itemSym = sym(item.currency ?? orderCurrency);
                      return (
                        <div key={item.id ?? idx} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 12px', borderRadius: 10, background: T.cream, border: `1px solid ${T.border}` }}>
                          <div style={{ width: 44, height: 44, borderRadius: 8, background: T.sand, flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {(item.image_url ?? item.product?.image_url)
                              ? <img src={item.image_url ?? item.product?.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              : <i className="fa-solid fa-box-open" style={{ fontSize: '0.9rem', color: T.muted, opacity: 0.5 }} />}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ margin: 0, fontSize: '0.82rem', fontWeight: 600, color: T.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.product_name ?? item.product?.name ?? item.name ?? `Item #${idx + 1}`}
                            </p>
                            <p style={{ margin: '2px 0 0', fontSize: '0.7rem', color: T.muted }}>
                              Qty {item.quantity} × {itemSym}{parseFloat(item.unit_price).toFixed(2)}
                            </p>
                            {item.attributes && Object.keys(item.attributes).length > 0 && (
                              <p style={{ margin: '2px 0 0', fontSize: '0.68rem', color: T.muted }}>
                                {Object.entries(item.attributes).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                              </p>
                            )}
                          </div>
                          <span style={{ fontWeight: 700, fontSize: '0.85rem', color: BRAND, flexShrink: 0 }}>
                            {itemSym}{parseFloat(item.total_price ?? item.unit_price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {items.length === 0 && (
                <div style={{ textAlign: 'center', padding: '24px 0', color: T.muted, marginBottom: 18 }}>
                  <i className="fa-solid fa-box-open" style={{ fontSize: '1.2rem', opacity: 0.35 }} />
                  <p style={{ margin: '8px 0 0', fontSize: '0.78rem' }}>No item breakdown available.</p>
                </div>
              )}

              {/* Price breakdown — always uses order-level currency */}
              <section style={{ marginBottom: 18, padding: '14px 16px', borderRadius: 12, border: `1px solid ${T.border}` }}>
                <p style={{ margin: '0 0 8px', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.muted }}>
                  Price Breakdown ({orderCurrency})
                </p>
                <LineRow label="Subtotal" value={`${orderSym}${parseFloat(detail?.subtotal ?? order.subtotal ?? order.total_amount).toFixed(2)}`} />
                {parseFloat(detail?.discount_amount ?? order.discount_amount ?? 0) > 0 && (
                  <LineRow label="Discount" value={`-${orderSym}${parseFloat(detail?.discount_amount ?? order.discount_amount).toFixed(2)}`} negative />
                )}
                {parseFloat(detail?.tax_amount ?? order.tax_amount ?? 0) > 0 && (
                  <LineRow label="Tax" value={`${orderSym}${parseFloat(detail?.tax_amount ?? order.tax_amount).toFixed(2)}`} />
                )}
                {parseFloat(detail?.shipping_amount ?? order.shipping_amount ?? 0) > 0 && (
                  <LineRow label="Shipping" value={`${orderSym}${parseFloat(detail?.shipping_amount ?? order.shipping_amount).toFixed(2)}`} />
                )}
                <div style={{ borderTop: `1px solid ${T.border}`, marginTop: 6, paddingTop: 6 }}>
                  <LineRow label="Total" value={`${orderSym}${parseFloat(order.total_amount).toFixed(2)}`} bold accent />
                </div>
              </section>

              {/* Shipping address */}
              {(addr.name || addr.address_line1 || addr.city || addr.street) && (
                <section style={{ marginBottom: 18, padding: '14px 16px', borderRadius: 12, border: `1px solid ${T.border}` }}>
                  <p style={{ margin: '0 0 10px', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.muted }}>
                    <i className="fa-solid fa-location-dot" style={{ marginRight: 5 }} />Shipping Address
                  </p>
                  <div style={{ fontSize: '0.8rem', color: T.text, lineHeight: 1.8 }}>
                    {addr.name          && <div style={{ fontWeight: 600 }}>{addr.name}</div>}
                    {addr.address_line1 && <div>{addr.address_line1}</div>}
                    {addr.address_line2 && <div>{addr.address_line2}</div>}
                    {addr.street        && <div>{addr.street}</div>}
                    {(addr.city || addr.province || addr.postal_code) && (
                      <div>{[addr.city, addr.province, addr.postal_code].filter(Boolean).join(', ')}</div>
                    )}
                    {addr.country && <div>{addr.country}</div>}
                    {addr.phone && (
                      <div style={{ color: T.muted, marginTop: 4 }}>
                        <i className="fa-solid fa-phone" style={{ marginRight: 5, fontSize: '0.7rem' }} />{addr.phone}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Notes */}
              {(detail?.notes ?? order.notes) && (
                <section style={{ padding: '12px 16px', borderRadius: 12, border: `1px solid ${T.border}`, background: T.cream }}>
                  <p style={{ margin: '0 0 6px', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.muted }}>
                    <i className="fa-solid fa-note-sticky" style={{ marginRight: 5 }} />Notes
                  </p>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: T.text, lineHeight: 1.6 }}>{detail?.notes ?? order.notes}</p>
                </section>
              )}
            </>
          )}
        </div>

        {/* Footer actions */}
        <div style={{ padding: '14px 22px', borderTop: `1px solid ${T.border}`, background: T.cream, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Advance */}
          {nextSt && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <AdvanceButton label={nextSt} onClick={() => { onAdvance(order.id, nextSt); onClose(); }} />
              <p style={{ margin: 0, fontSize: '0.68rem', color: T.muted }}>
                <strong>{order.status}</strong> → <strong>{nextSt}</strong>
              </p>
            </div>
          )}
          {/* Cancel */}
          {canCancel && (
            <button
              onClick={() => onCancel(order)}
              style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 13px', borderRadius: 8, border: `1.5px solid #fca5a5`, background: T.redBg, color: T.red, fontFamily: T.font, fontSize: '0.73rem', fontWeight: 600, cursor: 'pointer' }}
            >
              <i className="fa-solid fa-ban" style={{ fontSize: '0.65rem' }} />
              Cancel Order
            </button>
          )}
          {/* Delivered — no further action */}
          {order.status === 'delivered' && (
            <p style={{ margin: 0, fontSize: '0.72rem', color: T.green, fontWeight: 600 }}>
              <i className="fa-solid fa-circle-check" style={{ marginRight: 6 }} />Order delivered — no further action needed.
            </p>
          )}
          {order.status === 'cancelled' && (
            <p style={{ margin: 0, fontSize: '0.72rem', color: T.red, fontWeight: 600 }}>
              <i className="fa-solid fa-ban" style={{ marginRight: 6 }} />This order has been cancelled.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

/* ─── Mobile order card ──────────────────────────────────── */
function OrderCard({ o, onAdvance, onCancel, onClick }) {
  /* Use this order's own currency */
  const orderSym = sym(o.currency ?? DEFAULT_CURRENCY);
  const nextSt   = NEXT_STATUS[o.status];
  const canCx    = CANCELLABLE.has(o.status);

  return (
    <div onClick={onClick} style={{ background: '#fff', borderRadius: 12, border: `1.5px solid ${T.border}`, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10, cursor: 'pointer' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <span style={{ fontWeight: 800, fontSize: '0.9rem', color: T.text, fontFamily: T.font }}>#{o.order_number}</span>
          <div style={{ fontSize: '0.72rem', color: T.muted, fontFamily: T.font, marginTop: 2 }}>{new Date(o.placed_at).toLocaleDateString('en-CA')}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontWeight: 800, fontSize: '1rem', color: BRAND, fontFamily: T.font }}>
            {orderSym}{parseFloat(o.total_amount).toFixed(2)}
          </span>
          <i className="fa-solid fa-chevron-right" style={{ fontSize: '0.6rem', color: T.muted }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Badge type={STATUS_BADGE[o.status] ?? 'grey'}>{o.status}</Badge>
        <Badge type={o.payment_status === 'paid' ? 'green' : 'yellow'}>{o.payment_status}</Badge>
      </div>

      {(nextSt || canCx) && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} onClick={e => e.stopPropagation()}>
          {nextSt && <AdvanceButton label={nextSt} onClick={() => onAdvance(o.id, nextSt)} />}
          {canCx && (
            <button
              onClick={() => onCancel(o)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, border: `1.5px solid #fca5a5`, background: T.redBg, color: T.red, fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer' }}
            >
              <i className="fa-solid fa-ban" style={{ fontSize: '0.6rem' }} />Cancel
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════ */
export default function VendorOrders() {
  const { user } = useAuth();
  const [orders,       setOrders]       = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [filter,       setFilter]       = useState('all');
  const [search,       setSearch]       = useState('');
  const [hovRow,       setHovRow]       = useState(null);
  const [sortKey,      setSortKey]      = useState('placed_at');
  const [sortDir,      setSortDir]      = useState('desc');
  const [page,         setPage]         = useState(1);
  const [pageSize,     setPageSize]     = useState(10);

  /* drawer */
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderDetail,   setOrderDetail]   = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  /* cancel modal */
  const [cancelTarget, setCancelTarget] = useState(null);

  useEffect(() => {
    api.get(`/orders?vendorId=${user?.id}&limit=200`)
      .then(r => setOrders(r.data?.data ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => { setPage(1); }, [filter, search, sortKey, sortDir, pageSize]);

  /* open drawer */
  const openOrder = useCallback(async (o) => {
    setSelectedOrder(o);
    setOrderDetail(null);
    setDetailLoading(true);
    try {
      const r = await api.get(`/orders/${o.id}`);
      setOrderDetail(r.data?.data ?? r.data);
    } catch {
      toast.error('Could not load order details');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDrawer = useCallback(() => { setSelectedOrder(null); setOrderDetail(null); }, []);

  /* advance status */
  const advance = async (id, status) => {
    try {
      await api.patch(`/orders/${id}/status`, { status });
      setOrders(os => os.map(o => o.id === id ? { ...o, status } : o));
      setSelectedOrder(prev => prev?.id === id ? { ...prev, status } : prev);
      toast.success(`Order marked as ${status}`);
    } catch {
      toast.error('Failed to update order');
    }
  };

  /* cancel */
  const confirmCancel = async (id, reason) => {
    try {
      await api.patch(`/orders/${id}/status`, { status: 'cancelled', note: reason || undefined });
      setOrders(os => os.map(o => o.id === id ? { ...o, status: 'cancelled' } : o));
      setSelectedOrder(prev => prev?.id === id ? { ...prev, status: 'cancelled' } : prev);
      toast.success('Order cancelled');
      setCancelTarget(null);
    } catch {
      toast.error('Failed to cancel order');
    }
  };

  const handleSort = key => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const ACTIVE_STATUSES = ['pending', 'confirmed', 'preparing', 'ready', 'shipped'];

  const counts = {
    all:       orders.length,
    pending:   orders.filter(o => o.status === 'pending').length,
    active:    orders.filter(o => ACTIVE_STATUSES.includes(o.status)).length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    cancelled: orders.filter(o => o.status === 'cancelled').length,
  };

  const filtered = orders.filter(o => {
    const matchSearch = !search.trim() || o.order_number?.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      filter === 'all'       ? true :
      filter === 'pending'   ? o.status === 'pending' :
      filter === 'active'    ? ACTIVE_STATUSES.includes(o.status) :
      filter === 'delivered' ? o.status === 'delivered' :
      filter === 'cancelled' ? o.status === 'cancelled' : true;
    return matchSearch && matchFilter;
  });

  const sorted = [...filtered].sort((a, b) => {
    let av = a[sortKey], bv = b[sortKey];
    if (sortKey === 'total_amount') { av = parseFloat(av); bv = parseFloat(bv); }
    if (sortKey === 'placed_at')   { av = new Date(av);   bv = new Date(bv);   }
    if (av < bv) return sortDir === 'asc' ? -1 :  1;
    if (av > bv) return sortDir === 'asc' ?  1 : -1;
    return 0;
  });

  const totalPages  = Math.max(1, Math.ceil(sorted.length / pageSize));
  const displayed   = sorted.slice((page - 1) * pageSize, page * pageSize);

  const pageNumbers = useCallback(() => {
    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || Math.abs(i - page) <= 2) pages.push(i);
      else if (pages[pages.length - 1] !== '…') pages.push('…');
    }
    return pages;
  }, [page, totalPages]);

  return (
    <VendorLayout>
      <style>{`
        @keyframes fadeIn  { from { opacity:0 } to { opacity:1 } }
        @keyframes slideIn { from { transform:translateX(100%) } to { transform:translateX(0) } }
        .vo-th { cursor:pointer; user-select:none; white-space:nowrap; }
        .vo-th:hover { color:${T.text} !important; }
        .vo-row { cursor:pointer; transition:background 0.1s; }
        .vo-row:hover td { background:${T.cream} !important; }
        .vo-page-btn { display:inline-flex; align-items:center; justify-content:center; min-width:32px; height:32px; padding:0 6px; border-radius:7px; border:1.5px solid ${T.border}; background:#fff; color:${T.text}; font-family:${T.font}; font-size:0.78rem; font-weight:600; cursor:pointer; transition:all 0.13s; }
        .vo-page-btn:hover:not(:disabled) { border-color:${BRAND}; color:${BRAND}; }
        .vo-page-btn.active { background:${BRAND}; border-color:${BRAND}; color:#fff; }
        .vo-page-btn:disabled { opacity:0.35; cursor:not-allowed; }
        /* ── filter bar ── */
        .vo-filter-bar {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }
        /* pills scroll container + right-edge fade hint */
        .vo-pills-wrap { position:relative; flex:1; min-width:0; }
        .vo-pills-wrap::after {
          content:''; pointer-events:none;
          position:absolute; top:0; right:0; bottom:0; width:40px;
          background:linear-gradient(to right, transparent, #FDFAF6);
          border-radius:0 99px 99px 0;
        }
        .vo-pills {
          display:flex; gap:6px; overflow-x:auto;
          padding-bottom:4px; padding-right:32px;
          scrollbar-width:none;
        }
        .vo-pills::-webkit-scrollbar { display:none; }

        /* ── search ── */
        .vo-search-wrap { position:relative; }
        .vo-search-wrap input {
          padding-left:32px; padding-right:12px; padding-top:8px; padding-bottom:8px;
          border-radius:9px; border:1.5px solid ${T.border};
          background:#fff; font-family:${T.font}; font-size:0.8rem; color:${T.text};
          width:200px; outline:none; box-sizing:border-box;
          transition:border-color 0.15s;
        }
        .vo-search-wrap input:focus { border-color:${BRAND}; }
        .vo-search-icon {
          position:absolute; left:11px; top:50%; transform:translateY(-50%);
          color:${T.muted}; font-size:0.75rem; pointer-events:none;
        }

        /* ── table / cards ── */
        @media (max-width:640px) {
          .vo-desktop-table { display:none !important; }
          .vo-mobile-cards  { display:flex !important; }
          /* stack toolbar vertically, stretch children full width */
          .vo-filter-bar    { flex-direction:column; align-items:stretch; gap:10px; }
          .vo-pills-wrap    { flex:unset; width:100%; }
          .vo-pills         { flex:unset; }
          .vo-search-wrap   { width:100%; }
          .vo-search-wrap input { width:100%; }
        }
        @media (min-width:641px) {
          .vo-desktop-table { display:block !important; }
          .vo-mobile-cards  { display:none  !important; }
        }
      `}</style>

      <div style={{ padding: '28px 20px', maxWidth: 1100, margin: '0 auto', fontFamily: T.font }}>

        {/* Page header */}
        <div style={{ marginBottom: 24 }}>
          <p style={{ margin: '0 0 4px', fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.muted }}>Vendor Portal</p>
          <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 700, color: T.text, lineHeight: 1.2 }}>Orders</h1>
          <p style={{ margin: '6px 0 0', fontSize: '0.8rem', color: T.muted }}>
            {orders.length} order{orders.length !== 1 ? 's' : ''} in your store
          </p>
        </div>

        {/* Toolbar */}
        <div className="vo-filter-bar">
          <div className="vo-pills-wrap">
          <div className="vo-pills">
            {FILTERS.map(f => {
              const active = filter === f.key;
              return (
                <button key={f.key} onClick={() => setFilter(f.key)} style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 13px', borderRadius: 99, border: `1.5px solid ${active ? BRAND : T.border}`, background: active ? BRAND : '#fff', color: active ? '#fff' : T.muted, fontFamily: T.font, fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                  <i className={`fa-solid ${f.icon}`} style={{ fontSize: '0.65rem' }} />
                  {f.label}
                  <span style={{ padding: '1px 7px', borderRadius: 99, background: active ? 'rgba(255,255,255,0.22)' : T.sand, color: active ? '#fff' : T.text, fontSize: '0.68rem', fontWeight: 700 }}>
                    {counts[f.key]}
                  </span>
                </button>
              );
            })}
          </div>{/* pills */}
          </div>{/* pills-wrap */}
          <div className="vo-search-wrap">
            <i className="fa-solid fa-magnifying-glass vo-search-icon" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search order #…" />
          </div>
        </div>

        {/* States */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 80, color: T.muted }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '1.6rem' }} />
            <p style={{ marginTop: 12, fontFamily: T.font, fontSize: '0.82rem' }}>Loading orders…</p>
          </div>
        ) : orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '72px 24px', background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}` }}>
            <div style={{ width: 64, height: 64, borderRadius: 16, background: T.sand, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
              <i className="fa-solid fa-bag-shopping" style={{ fontSize: '1.6rem', color: T.muted }} />
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: '1rem', fontWeight: 700, fontFamily: T.font, color: T.text }}>No orders yet</h3>
            <p style={{ margin: 0, fontSize: '0.82rem', color: T.muted, fontFamily: T.font }}>Orders placed with your products will appear here.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 48, background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}` }}>
            <i className="fa-solid fa-filter-circle-xmark" style={{ fontSize: '1.5rem', color: T.muted }} />
            <p style={{ marginTop: 10, fontFamily: T.font, fontSize: '0.82rem', color: T.muted }}>Nothing matches your filter or search.</p>
            <button onClick={() => { setSearch(''); setFilter('all'); }} style={{ marginTop: 10, padding: '7px 16px', borderRadius: 8, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.text, cursor: 'pointer' }}>
              Clear filters
            </button>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="vo-desktop-table" style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}`, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: T.font }}>
                <thead>
                  <tr style={{ background: T.cream, borderBottom: `1.5px solid ${T.border}` }}>
                    {COLUMNS.map(col => (
                      <th key={col.key} className={col.sortable ? 'vo-th' : ''} onClick={col.sortable ? () => handleSort(col.key) : undefined}
                        style={{ padding: '12px 18px', textAlign: col.key === '_action' ? 'right' : 'left', fontSize: '0.67rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: sortKey === col.key ? BRAND : T.muted, whiteSpace: 'nowrap' }}>
                        {col.label}
                        {col.sortable && <SortIcon col={col.key} sortKey={sortKey} sortDir={sortDir} />}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {displayed.map((o, idx) => {
                    const isLast     = idx === displayed.length - 1;
                    const nextSt     = NEXT_STATUS[o.status];
                    const canCx      = CANCELLABLE.has(o.status);
                    const isSelected = selectedOrder?.id === o.id;
                    /* Per-order currency */
                    const orderSym   = sym(o.currency ?? DEFAULT_CURRENCY);

                    return (
                      <tr
                        key={o.id}
                        className="vo-row"
                        onClick={() => openOrder(o)}
                        onMouseEnter={() => setHovRow(o.id)}
                        onMouseLeave={() => setHovRow(null)}
                        style={{ borderBottom: isLast ? 'none' : `1px solid ${T.border}`, background: isSelected ? T.cream : 'transparent', outline: isSelected ? `2px solid ${BRAND}` : 'none', outlineOffset: -2 }}
                      >
                        <td style={{ padding: '13px 18px', background: 'inherit' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontWeight: 800, fontSize: '0.88rem', color: T.text }}>#{o.order_number}</span>
                            <i className="fa-solid fa-chevron-right" style={{ fontSize: '0.55rem', color: T.muted, opacity: 0.5 }} />
                          </div>
                        </td>
                        <td style={{ padding: '13px 18px', background: 'inherit', whiteSpace: 'nowrap' }}>
                          <span style={{ fontSize: '0.8rem', color: T.muted }}>{new Date(o.placed_at).toLocaleDateString('en-CA')}</span>
                        </td>
                        <td style={{ padding: '13px 18px', background: 'inherit' }}>
                          <Badge type={STATUS_BADGE[o.status] ?? 'grey'}>{o.status}</Badge>
                        </td>
                        <td style={{ padding: '13px 18px', background: 'inherit' }}>
                          <Badge type={o.payment_status === 'paid' ? 'green' : 'yellow'}>{o.payment_status}</Badge>
                        </td>
                        <td style={{ padding: '13px 18px', background: 'inherit', whiteSpace: 'nowrap' }}>
                          <span style={{ fontWeight: 800, fontSize: '0.88rem', color: BRAND }}>
                            {orderSym}{parseFloat(o.total_amount).toFixed(2)}
                          </span>
                        </td>
                        {/* Actions cell — stopPropagation so row click doesn't open drawer */}
                        <td style={{ padding: '13px 18px', background: 'inherit' }} onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', alignItems: 'center' }}>
                            {/* View */}
                            <ActionBtn
                              icon="fa-eye"
                              title="View order details"
                              onClick={() => openOrder(o)}
                            />
                            {/* Advance */}
                            {nextSt && (
                              <ActionBtn
                                icon="fa-arrow-right"
                                title={`Mark as ${nextSt}`}
                                variant="primary"
                                onClick={() => advance(o.id, nextSt)}
                              />
                            )}
                            {/* Cancel */}
                            {canCx && (
                              <ActionBtn
                                icon="fa-ban"
                                title="Cancel order"
                                variant="danger"
                                onClick={() => setCancelTarget(o)}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="vo-mobile-cards" style={{ flexDirection: 'column', gap: 10 }}>
              {displayed.map(o => (
                <OrderCard
                  key={o.id}
                  o={o}
                  onAdvance={advance}
                  onCancel={setCancelTarget}
                  onClick={() => openOrder(o)}
                />
              ))}
            </div>

            {/* Pagination */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                <span style={{ fontFamily: T.font, fontSize: '0.78rem', color: T.muted }}>
                  {filtered.length === 0 ? '0 results' : `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, filtered.length)} of ${filtered.length}`}
                </span>
                <select value={pageSize} onChange={e => setPageSize(Number(e.target.value))} style={{ padding: '4px 8px', borderRadius: 7, border: `1.5px solid ${T.border}`, fontFamily: T.font, fontSize: '0.78rem', color: T.text, background: '#fff', cursor: 'pointer', outline: 'none' }}>
                  {PAGE_SIZE_OPTIONS.map(n => <option key={n} value={n}>Show {n}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <button className="vo-page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                  <i className="fa-solid fa-chevron-left" style={{ fontSize: '0.65rem' }} />
                </button>
                {pageNumbers().map((p, i) =>
                  p === '…'
                    ? <span key={`e${i}`} style={{ padding: '0 4px', color: T.muted, fontFamily: T.font, fontSize: '0.78rem' }}>…</span>
                    : <button key={p} className={`vo-page-btn${page === p ? ' active' : ''}`} onClick={() => setPage(p)}>{p}</button>
                )}
                <button className="vo-page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
                  <i className="fa-solid fa-chevron-right" style={{ fontSize: '0.65rem' }} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Detail drawer */}
      <OrderDrawer
        order={selectedOrder}
        detail={orderDetail}
        loading={detailLoading}
        onClose={closeDrawer}
        onAdvance={advance}
        onCancel={setCancelTarget}
      />

      {/* Cancel confirmation modal */}
      {cancelTarget && (
        <CancelModal
          order={cancelTarget}
          onConfirm={confirmCancel}
          onClose={() => setCancelTarget(null)}
        />
      )}
    </VendorLayout>
  );
}