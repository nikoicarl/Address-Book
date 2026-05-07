import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import VendorLayout from '../../components/common/VendorLayout';
import DataTable from '../../components/common/DataTable';
import { T } from '../../styles/designTokens';
import { formatPrice, formatPriceCompact } from '../../utils/currencyUtils';

const BRAND = T.brand;
const DEFAULT_CURRENCY = 'CAD';

function useBreakpoint() {
  const getState = () => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1200;
    return { isMobile: w < 640, isTablet: w >= 640 && w < 1024, isDesktop: w >= 1024 };
  };
  const [bp, setBp] = useState(getState);
  useEffect(() => {
    const handler = () => setBp(getState());
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  return bp;
}

const STATUS_CFG = {
  pending:   { label: 'Pending',   badge: 'yellow' },
  confirmed: { label: 'Confirmed', badge: 'blue'   },
  preparing: { label: 'Preparing', badge: 'yellow' },
  ready:     { label: 'Ready',     badge: 'blue'   },
  shipped:   { label: 'Shipped',   badge: 'blue'   },
  delivered: { label: 'Delivered', badge: 'green'  },
  cancelled: { label: 'Cancelled', badge: 'red'    },
};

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
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 99, background: s.bg, color: s.color, fontFamily: T.font, fontSize: '0.68rem', fontWeight: 600 }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {children}
    </span>
  );
}

function StatCard({ label, value, icon, iconBg, iconColor, loading, sub }) {
  return (
    <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${T.border}`, padding: '18px 16px 16px', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em', lineHeight: 1.3 }}>{label}</p>
        <div style={{ width: 34, height: 34, borderRadius: 9, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <i className={`fa-solid ${icon}`} style={{ fontSize: '0.82rem', color: iconColor }} />
        </div>
      </div>
      {loading
        ? <div style={{ height: 26, width: '55%', borderRadius: 6, background: T.sand }} />
        : <p style={{ margin: 0, fontFamily: T.font, fontSize: '1.5rem', fontWeight: 800, color: T.text, lineHeight: 1 }}>{value}</p>}
      {sub && !loading && <p style={{ margin: '5px 0 0', fontFamily: T.font, fontSize: '0.7rem', color: T.muted }}>{sub}</p>}
    </div>
  );
}

function ChartTooltip({ active, payload, label, currency }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 8, padding: '8px 14px', fontFamily: T.font, fontSize: '0.74rem', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}>
      <p style={{ margin: '0 0 3px', fontWeight: 700, color: T.text }}>Week {label}</p>
      <p style={{ margin: 0, color: BRAND, fontWeight: 600 }}>{formatPriceCompact(payload[0]?.value ?? 0, currency)}</p>
    </div>
  );
}

function SectionHeader({ title, action }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 8, flexWrap: 'wrap' }}>
      <h2 style={{ margin: 0, fontFamily: T.font, fontSize: '0.88rem', fontWeight: 700, color: T.text }}>{title}</h2>
      {action}
    </div>
  );
}

function OrderDetailModal({ order, onClose }) {
  const [detail,  setDetail]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(false);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  useEffect(() => {
    api.get(`/orders/${order.id}`)
      .then(r => setDetail(r.data?.data ?? r.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [order.id]);

  const cfg              = STATUS_CFG[order.status] ?? { label: order.status, badge: 'grey' };
  const resolvedCurrency = detail?.currency ?? order.currency ?? DEFAULT_CURRENCY;
  const earlyCurrency    = order.currency ?? DEFAULT_CURRENCY;
  const addr     = detail?.shipping_address ?? order.shipping_address ?? {};
  const items    = detail?.items ?? detail?.order_items ?? [];
  const subtotal = parseFloat(detail?.subtotal        ?? order.subtotal        ?? 0);
  const discount = parseFloat(detail?.discount_amount ?? order.discount_amount ?? 0);
  const tax      = parseFloat(detail?.tax_amount      ?? order.tax_amount      ?? 0);
  const shipping = parseFloat(detail?.shipping_amount ?? order.shipping_amount ?? 0);
  const total    = parseFloat(detail?.total_amount    ?? order.total_amount    ?? 0);

  const TotalRow = ({ label, value, color }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: `1px solid ${T.border}` }}>
      <span style={{ fontFamily: T.font, fontSize: '0.78rem', color: color ?? T.muted }}>{label}</span>
      <span style={{ fontFamily: T.font, fontSize: '0.78rem', fontWeight: 500, color: color ?? T.text }}>{value}</span>
    </div>
  );

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)', display: 'flex', flexDirection: 'column' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px', borderBottom: `1px solid ${T.border}`, position: 'sticky', top: 0, background: '#fff', zIndex: 1, borderRadius: '16px 16px 0 0' }}>
          <div>
            <p style={{ margin: '0 0 2px', fontFamily: T.font, fontSize: '0.65rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.muted }}>Order Details</p>
            <h2 style={{ margin: 0, fontFamily: T.font, fontSize: '1.1rem', fontWeight: 800, color: T.text }}>#{order.order_number}</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Badge type={cfg.badge}>{cfg.label}</Badge>
            <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, border: `1.5px solid ${T.border}`, background: '#fff', color: T.muted, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem' }}>
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
        </div>

        <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            {[
              { label: 'Placed', value: new Date(order.placed_at).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' }) },
              { label: 'Payment', value: order.payment_status ?? '—', badge: order.payment_status === 'paid' ? 'green' : 'yellow' },
              { label: 'Total', value: formatPrice(total, loading ? earlyCurrency : resolvedCurrency), color: BRAND },
            ].map(m => (
              <div key={m.label} style={{ background: T.cream, borderRadius: 10, padding: '10px 12px', border: `1px solid ${T.border}` }}>
                <p style={{ margin: '0 0 4px', fontFamily: T.font, fontSize: '0.62rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.muted }}>{m.label}</p>
                {m.badge
                  ? <Badge type={m.badge}>{m.value}</Badge>
                  : <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.82rem', fontWeight: 700, color: m.color ?? T.text }}>{m.value}</p>}
              </div>
            ))}
          </div>

          {loading && <div style={{ textAlign: 'center', padding: '32px 0', color: T.muted }}><i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '1.4rem' }} /><p style={{ marginTop: 10, fontFamily: T.font, fontSize: '0.8rem' }}>Loading order details…</p></div>}
          {error   && <div style={{ textAlign: 'center', padding: '24px 0', color: T.red }}><i className="fa-solid fa-circle-exclamation" style={{ fontSize: '1.2rem' }} /><p style={{ marginTop: 8, fontFamily: T.font, fontSize: '0.8rem' }}>Could not load full order details.</p></div>}

          {!loading && !error && (
            <>
              {items.length > 0 && (
                <div>
                  <p style={{ margin: '0 0 10px', fontFamily: T.font, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.muted }}>Items ({items.length})</p>
                  <div style={{ border: `1.5px solid ${T.border}`, borderRadius: 12, overflow: 'hidden' }}>
                    {items.map((item, idx) => {
                      const itemCurrency = item.currency ?? resolvedCurrency;
                      return (
                        <div key={item.id ?? idx} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderBottom: idx < items.length - 1 ? `1px solid ${T.border}` : 'none', background: idx % 2 === 0 ? '#fff' : T.cream }}>
                          <div style={{ width: 42, height: 42, borderRadius: 8, background: T.sand, flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {(item.image_url ?? item.product?.image_url) ? <img src={item.image_url ?? item.product?.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <i className="fa-solid fa-box" style={{ color: T.muted, fontSize: '0.8rem', opacity: 0.5 }} />}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, color: T.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.product_name ?? item.product?.name ?? item.name ?? `Item #${idx + 1}`}</p>
                            {item.attributes && Object.keys(item.attributes).length > 0 && (
                              <p style={{ margin: '2px 0 0', fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>{Object.entries(item.attributes).map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>
                            )}
                            <p style={{ margin: '2px 0 0', fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>Qty: {item.quantity} × {formatPrice(item.unit_price, itemCurrency)}</p>
                          </div>
                          <p style={{ margin: 0, fontFamily: T.font, fontWeight: 700, fontSize: '0.85rem', color: BRAND, whiteSpace: 'nowrap' }}>{formatPrice(item.total_price ?? item.unit_price * item.quantity, itemCurrency)}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {items.length === 0 && <div style={{ textAlign: 'center', padding: '16px 0', color: T.muted }}><i className="fa-solid fa-box-open" style={{ fontSize: '1.1rem', opacity: 0.4 }} /><p style={{ margin: '8px 0 0', fontFamily: T.font, fontSize: '0.78rem' }}>No item breakdown available.</p></div>}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div style={{ background: T.cream, borderRadius: 12, padding: '14px 16px', border: `1px solid ${T.border}` }}>
                  <p style={{ margin: '0 0 10px', fontFamily: T.font, fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.muted }}>Summary</p>
                  <TotalRow label="Subtotal" value={formatPrice(subtotal, resolvedCurrency)} />
                  {discount > 0 && <TotalRow label="Discount" value={`-${formatPrice(discount, resolvedCurrency)}`} color={T.green} />}
                  {tax > 0      && <TotalRow label="Tax"      value={formatPrice(tax,      resolvedCurrency)} />}
                  {shipping > 0 && <TotalRow label="Shipping" value={formatPrice(shipping, resolvedCurrency)} />}
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, marginTop: 4 }}>
                    <span style={{ fontFamily: T.font, fontSize: '0.82rem', fontWeight: 700, color: T.text }}>Total</span>
                    <span style={{ fontFamily: T.font, fontSize: '0.9rem', fontWeight: 800, color: BRAND }}>{formatPrice(total, resolvedCurrency)}</span>
                  </div>
                </div>
                <div style={{ background: T.cream, borderRadius: 12, padding: '14px 16px', border: `1px solid ${T.border}` }}>
                  <p style={{ margin: '0 0 10px', fontFamily: T.font, fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.muted }}>Ship To</p>
                  {Object.keys(addr).length === 0
                    ? <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.76rem', color: T.muted }}>No address on record</p>
                    : (
                      <div style={{ fontFamily: T.font, fontSize: '0.76rem', lineHeight: 1.7, color: T.text }}>
                        {(addr.name || addr.full_name) && <p style={{ margin: 0, fontWeight: 600 }}>{addr.name ?? addr.full_name}</p>}
                        {addr.address_line1 && <p style={{ margin: 0 }}>{addr.address_line1}</p>}
                        {addr.address_line2 && <p style={{ margin: 0 }}>{addr.address_line2}</p>}
                        {(addr.city || addr.province || addr.postal_code) && <p style={{ margin: 0 }}>{[addr.city, addr.province, addr.postal_code].filter(Boolean).join(', ')}</p>}
                        {addr.country && <p style={{ margin: 0, color: T.muted }}>{addr.country}</p>}
                        {addr.phone && <p style={{ margin: '4px 0 0', color: T.muted }}><i className="fa-solid fa-phone" style={{ marginRight: 5, fontSize: '0.65rem' }} />{addr.phone}</p>}
                      </div>
                    )}
                </div>
              </div>

              {(detail?.notes || order.notes) && (
                <div style={{ background: T.yellowBg, border: '1px solid #fde68a', borderRadius: 10, padding: '11px 14px', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <i className="fa-solid fa-note-sticky" style={{ color: T.yellow, marginTop: 2, flexShrink: 0 }} />
                  <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.78rem', color: T.yellow }}>{detail?.notes ?? order.notes}</p>
                </div>
              )}
            </>
          )}
        </div>

        <div style={{ padding: '14px 22px', borderTop: `1px solid ${T.border}`, display: 'flex', justifyContent: 'flex-end', gap: 8, position: 'sticky', bottom: 0, background: '#fff', borderRadius: '0 0 16px 16px' }}>
          <button onClick={onClose} style={{ padding: '8px 18px', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.text, cursor: 'pointer' }}>Close</button>
          <Link to="/vendor/orders" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 9, background: BRAND, color: '#fff', fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600 }}>
            <i className="fa-solid fa-arrow-right" style={{ fontSize: '0.65rem' }} />Manage Orders
          </Link>
        </div>
      </div>
    </div>
  );
}

function makeRecentOrderColumns(onViewOrder) {
  return [
    { key: 'order_number', label: 'Order',  render: o => <span style={{ fontFamily: T.font, fontWeight: 700, fontSize: '0.82rem', color: T.text }}>#{o.order_number}</span> },
    { key: 'placed_at',    label: 'Date',   render: o => <span style={{ fontFamily: T.font, fontSize: '0.78rem', color: T.muted, whiteSpace: 'nowrap' }}>{new Date(o.placed_at).toLocaleDateString('en-CA')}</span> },
    { key: 'status',       label: 'Status', render: o => { const cfg = STATUS_CFG[o.status] ?? { label: o.status, badge: 'grey' }; return <Badge type={cfg.badge}>{cfg.label}</Badge>; } },
    { key: 'total_amount', label: 'Total',  align: 'right', render: o => <span style={{ fontFamily: T.font, fontWeight: 700, fontSize: '0.85rem', color: BRAND }}>{formatPrice(o.total_amount, o.currency ?? DEFAULT_CURRENCY)}</span> },
    {
      key: 'actions', label: '', align: 'right',
      render: o => (
        <button
          onClick={(e) => { e.stopPropagation(); onViewOrder(o); }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 7, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.7rem', fontWeight: 600, color: T.text, cursor: 'pointer', whiteSpace: 'nowrap' }}
          onMouseEnter={e => e.currentTarget.style.background = T.cream}
          onMouseLeave={e => e.currentTarget.style.background = '#fff'}
        >
          <i className="fa-solid fa-eye" style={{ fontSize: '0.65rem', color: BRAND }} />View
        </button>
      ),
    },
  ];
}

export default function VendorDashboard() {
  const { user } = useAuth();
  const { isMobile, isTablet, isDesktop } = useBreakpoint();
  const [orders,        setOrders]        = useState([]);
  const [products,      setProducts]      = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    // Guard: wait until the auth user is available before fetching.
    // This prevents a race where user.id is undefined on first render.
    if (!user?.id) return;

    Promise.all([
      // ── FIX ─────────────────────────────────────────────────────────────
      // /orders must NOT include vendorId as a query param.
      // The backend scopes orders to the authenticated vendor via the JWT
      // token — adding vendorId=... causes the query to return no results
      // because the backend doesn't recognise that parameter.
      // ─────────────────────────────────────────────────────────────────────
      api.get('/orders?limit=20')
        .then(r => setOrders(r.data?.data ?? []))
        .catch(() => {}),

      // /products DOES accept vendorId to filter the public catalogue.
      api.get(`/products?vendorId=${user.id}&limit=10`)
        .then(r => setProducts(r.data?.data ?? []))
        .catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [user?.id]); // depend on user.id, not the whole user object, to avoid re-runs

  const handleViewOrder  = useCallback((order) => setSelectedOrder(order), []);
  const handleCloseModal = useCallback(() => setSelectedOrder(null), []);

  // primaryCurrency: vendor profile currency first (set at registration),
  // then fall back through data if not yet on the user object.
  const primaryCurrency =
    user?.currency ??
    products.find(p => p.currency)?.currency ??
    orders.find(o => o.currency)?.currency ??
    DEFAULT_CURRENCY;

  const todaysSales  = orders.filter(o => o.payment_status === 'paid' && new Date(o.placed_at).toDateString() === new Date().toDateString()).reduce((s, o) => s + parseFloat(o.total_amount), 0);
  const totalRevenue = orders.filter(o => o.payment_status === 'paid').reduce((s, o) => s + parseFloat(o.total_amount), 0);
  const inProgress   = orders.filter(o => ['confirmed', 'preparing', 'shipped'].includes(o.status)).length;
  const activeProds  = products.filter(p => p.is_active).length;

  const fallback  = [340, 520, 410, 680, 590, 740, 620, 810];
  const chartData = Array.from({ length: 8 }, (_, i) => {
    const w     = i + 1;
    const sales = orders.filter(o => o.payment_status === 'paid').filter(o => Math.ceil(new Date(o.placed_at).getDate() / 7) === w).reduce((s, o) => s + parseFloat(o.total_amount), 0);
    return { week: `W${w}`, sales: Math.round(sales) || fallback[i] };
  });

  const recentOrders       = orders.slice(0, 5);
  const lowStockProds      = products.filter(p => (p.quantity_available ?? 0) <= 5 && p.is_active).slice(0, 4);
  const recentOrderColumns = makeRecentOrderColumns(handleViewOrder);

  const pad      = isMobile ? '16px' : isTablet ? '20px 22px' : '28px';
  const statCols = isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)';
  const mainCols = isDesktop ? '1fr 320px' : '1fr';
  const chartH   = isMobile ? 150 : 200;

  return (
    <VendorLayout>
      {selectedOrder && <OrderDetailModal order={selectedOrder} onClose={handleCloseModal} />}

      <div style={{ padding: pad, maxWidth: 1200, margin: '0 auto', fontFamily: T.font }}>

        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: isMobile ? 16 : 24, flexWrap: 'wrap' }}>
          <div>
            <p style={{ margin: '0 0 2px', fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.muted }}>Vendor Portal</p>
            <h1 style={{ margin: 0, fontSize: isMobile ? '1.25rem' : '1.55rem', fontWeight: 700, color: T.text }}>Dashboard</h1>
          </div>
          <Link to="/vendor/profile" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 7, padding: isMobile ? '7px 14px' : '8px 18px', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', color: T.text, fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }} onMouseEnter={e => e.currentTarget.style.background = T.cream} onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
            <i className="fa-solid fa-store" style={{ fontSize: '0.72rem', color: BRAND }} />
            {isMobile ? 'Profile' : 'My Store Profile'}
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: statCols, gap: isMobile ? 10 : 12, marginBottom: isMobile ? 14 : 20 }}>
          <StatCard label="Today's Sales"   value={formatPrice(todaysSales, primaryCurrency)}          sub={`${formatPriceCompact(totalRevenue, primaryCurrency)} total`}        icon="fa-dollar-sign"  iconBg={T.greenBg}  iconColor={T.green}  loading={loading} />
          <StatCard label="In Progress"     value={inProgress}                                          sub="confirmed · preparing"                                               icon="fa-rotate"       iconBg="#FEF3E8"    iconColor="#C2692A"  loading={loading} />
          <StatCard label="Total Orders"    value={orders.length}                                       sub={`${orders.filter(o => o.status === 'delivered').length} delivered`}  icon="fa-bag-shopping" iconBg={T.blueBg}   iconColor={T.blue}   loading={loading} />
          <StatCard label="Active Products" value={activeProds}                                         sub={`${products.length} in catalogue`}                                   icon="fa-box-open"     iconBg={T.yellowBg} iconColor={T.yellow} loading={loading} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: mainCols, gap: 16, alignItems: 'start' }}>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>

            <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${T.border}`, padding: isMobile ? '16px 14px 12px' : '20px 20px 14px' }}>
              <SectionHeader
                title="Weekly Revenue"
                action={
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Link to="/vendor/products/new" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, background: BRAND, color: '#fff', fontFamily: T.font, fontSize: '0.74rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      <i className="fa-solid fa-plus" style={{ fontSize: '0.65rem' }} />{isMobile ? 'Add' : 'Add Product'}
                    </Link>
                    <Link to="/vendor/orders" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.74rem', fontWeight: 500, color: T.text, whiteSpace: 'nowrap' }}>
                      {isMobile ? 'Orders' : 'All Orders'}
                    </Link>
                  </div>
                }
              />
              <ResponsiveContainer width="100%" height={chartH}>
                <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={BRAND} stopOpacity={0.15} />
                      <stop offset="95%" stopColor={BRAND} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke={T.border} strokeDasharray="3 3" />
                  <XAxis dataKey="week" tick={{ fontFamily: T.font, fontSize: '0.68rem', fill: T.muted }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontFamily: T.font, fontSize: '0.68rem', fill: T.muted }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip currency={primaryCurrency} />} cursor={{ stroke: T.border, strokeWidth: 1 }} />
                  <Area type="monotone" dataKey="sales" stroke={BRAND} strokeWidth={2} fill="url(#salesGrad)" dot={{ r: 3, fill: '#fff', stroke: BRAND, strokeWidth: 2 }} activeDot={{ r: 5, fill: BRAND }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${T.border}`, overflow: 'hidden' }}>
              <div style={{ padding: isMobile ? '14px 16px 12px' : '18px 20px 14px', borderBottom: `1px solid ${T.border}` }}>
                <SectionHeader title="Recent Orders" action={<Link to="/vendor/orders" style={{ textDecoration: 'none', fontFamily: T.font, fontSize: '0.74rem', fontWeight: 600, color: BRAND, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>View all <i className="fa-solid fa-arrow-right" style={{ fontSize: '0.6rem' }} /></Link>} />
                <p style={{ margin: '-8px 0 0', fontFamily: T.font, fontSize: '0.71rem', color: T.muted }}>Click <strong>View</strong> on any row to see full order details.</p>
              </div>
              <div style={{ padding: isMobile ? '12px' : '20px', overflowX: 'auto' }}>
                <DataTable columns={recentOrderColumns} data={recentOrders} loading={loading} emptyIcon="fa-bag-shopping" emptyText="No orders yet" pageSize={5} showPagination={false} />
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: isTablet ? '1fr 1fr' : '1fr', gap: 16, alignItems: 'start' }}>

            <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${T.border}`, padding: isMobile ? '16px' : '18px 20px' }}>
              <SectionHeader title="Quick Actions" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  { to: '/vendor/products/new', icon: 'fa-plus',         label: 'Add New Product',  sub: 'List a new item for sale'       },
                  { to: '/vendor/orders',       icon: 'fa-bag-shopping', label: 'Manage Orders',    sub: 'View and update order statuses' },
                  { to: '/vendor/products',     icon: 'fa-box-open',     label: 'My Products',      sub: 'Edit your catalogue'            },
                  { to: '/vendor/profile',      icon: 'fa-store',        label: 'My Store Profile', sub: 'View your public storefront'    },
                ].map(a => (
                  <Link key={a.to} to={a.to} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10, border: `1.5px solid ${T.border}`, background: '#fff', transition: 'background 0.15s' }} onMouseEnter={e => e.currentTarget.style.background = T.cream} onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: T.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <i className={`fa-solid ${a.icon}`} style={{ fontSize: '0.75rem', color: BRAND }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.text }}>{a.label}</p>
                      {!isMobile && <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>{a.sub}</p>}
                    </div>
                    <i className="fa-solid fa-chevron-right" style={{ flexShrink: 0, fontSize: '0.58rem', color: T.muted }} />
                  </Link>
                ))}
              </div>
            </div>

            <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${T.border}`, padding: isMobile ? '16px' : '18px 20px' }}>
              <SectionHeader title="Low Stock" action={<Link to="/vendor/products" style={{ textDecoration: 'none', fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, color: BRAND }}>Manage</Link>} />
              {loading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{[1, 2].map(i => <div key={i} style={{ height: 42, borderRadius: 8, background: T.sand }} />)}</div>
              ) : lowStockProds.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: T.greenBg, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
                    <i className="fa-solid fa-circle-check" style={{ color: T.green, fontSize: '1rem' }} />
                  </div>
                  <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.78rem', color: T.muted }}>All products well-stocked</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {lowStockProds.map((p, idx) => {
                    const qty          = p.quantity_available ?? 0;
                    const prodCurrency = p.currency ?? primaryCurrency;
                    return (
                      <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', borderBottom: idx < lowStockProds.length - 1 ? `1px solid ${T.border}` : 'none' }}>
                        <div style={{ width: 34, height: 34, borderRadius: 8, background: T.sand, flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {p.image_url ? <img src={p.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <i className="fa-solid fa-image" style={{ color: T.muted, fontSize: '0.78rem', opacity: 0.5 }} />}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.76rem', fontWeight: 600, color: T.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</p>
                          <p style={{ margin: '1px 0 0', fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>{formatPrice(p.sale_price ?? p.base_price, prodCurrency)}</p>
                          <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.68rem', color: qty === 0 ? T.red : T.yellow }}>{qty === 0 ? 'Out of stock' : `${qty} left`}</p>
                        </div>
                        <Badge type={qty === 0 ? 'red' : 'yellow'}>{qty === 0 ? 'Out' : 'Low'}</Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </VendorLayout>
  );
}