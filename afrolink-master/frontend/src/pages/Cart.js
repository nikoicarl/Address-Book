import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { toast } from 'react-toastify';
import PageLayout from '../components/common/PageLayout';
import { T, formatPrice } from '../styles/designTokens';

const FREE_THRESHOLD = 50;

const PROMOS = {
  AFROLINK25: { pct: 0.25, label: '25% off' },
  WELCOME10:  { pct: 0.10, label: '10% off' },
};

/* ─── CartItem ───────────────────────────────────────────── */
function CartItem({ item, onRemove, onQty, index }) {
  const [exiting, setExiting] = useState(false);
  const [delHov,  setDelHov]  = useState(false);

  // Each item carries its own currency from products.currency in the schema
  const currency = item.currency ?? 'CAD';
  const price    = parseFloat(item.sale_price ?? item.base_price);
  const orig     = item.sale_price ? parseFloat(item.base_price) : null;

  const doRemove = () => { setExiting(true); setTimeout(() => onRemove(item.id), 300); };

  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: 16,
      padding: '20px 0', borderBottom: `1px solid ${T.border}`,
      opacity: exiting ? 0 : 1, transform: exiting ? 'translateX(20px)' : 'none',
      transition: 'opacity 0.3s ease, transform 0.3s ease',
      animationDelay: `${index * 60}ms`,
    }}>
      {/* Thumbnail */}
      <div style={{ width: 72, height: 72, flexShrink: 0, borderRadius: T.radius, background: T.sand, overflow: 'hidden', border: `1.5px solid ${T.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {item.image_url
          ? <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <i className="fa-solid fa-box-open" style={{ fontSize: '1.3rem', color: T.muted, opacity: 0.35 }} />}
      </div>

      {/* Details */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: '0 0 2px', fontFamily: T.font, fontWeight: 600, fontSize: '0.88rem', color: T.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {item.name}
        </p>
        {item.vendor_name && (
          <p style={{ margin: '0 0 10px', fontFamily: T.font, fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.muted }}>
            {item.vendor_name}
          </p>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          {/* Stepper */}
          <div style={{ display: 'inline-flex', alignItems: 'center', border: `1.5px solid ${T.border}`, borderRadius: 99, overflow: 'hidden', background: '#fff' }}>
            <button
              onClick={() => item.quantity <= 1 ? doRemove() : onQty(item.id, item.quantity - 1)}
              onMouseEnter={e => e.currentTarget.style.background = T.sand}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
              style={{ width: 32, height: 32, background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: '1rem', color: item.quantity <= 1 ? T.red : T.text, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.12s' }}
            >
              {item.quantity <= 1 ? <i className="fa-solid fa-trash-can" style={{ fontSize: '0.6rem' }} /> : '−'}
            </button>
            <span style={{ fontFamily: T.font, fontSize: '0.82rem', fontWeight: 700, color: T.text, minWidth: 24, textAlign: 'center' }}>
              {item.quantity}
            </span>
            <button
              onClick={() => onQty(item.id, item.quantity + 1)}
              onMouseEnter={e => e.currentTarget.style.background = T.sand}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
              style={{ width: 32, height: 32, background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: '1rem', color: T.text, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.12s' }}
            >
              +
            </button>
          </div>

          {/* Price + remove */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ textAlign: 'right' }}>
              <p style={{ margin: 0, fontFamily: T.font, fontWeight: 800, fontSize: '0.95rem', color: T.text }}>
                {formatPrice(price * item.quantity, currency)}
              </p>
              <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>
                {orig
                  ? <>{formatPrice(price, currency)} <span style={{ textDecoration: 'line-through' }}>{formatPrice(orig, currency)}</span> each</>
                  : <>{formatPrice(price, currency)} each</>}
              </p>
            </div>
            <button
              onClick={doRemove}
              onMouseEnter={() => setDelHov(true)}
              onMouseLeave={() => setDelHov(false)}
              style={{ width: 30, height: 30, borderRadius: 8, border: `1.5px solid ${delHov ? '#fca5a5' : T.border}`, background: delHov ? T.redBg : '#fff', color: delHov ? T.red : T.muted, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.68rem', flexShrink: 0, transition: 'all 0.15s' }}
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── DeliveryBar ────────────────────────────────────────── */
function DeliveryBar({ total, currency }) {
  const pct  = Math.min(100, (total / FREE_THRESHOLD) * 100);
  const left = Math.max(0, FREE_THRESHOLD - total);
  const free = left === 0;

  return (
    <div style={{ marginBottom: 20, padding: '12px 14px', borderRadius: T.radius, background: free ? T.greenBg : T.sand, border: `1.5px solid ${free ? '#bbf7d0' : T.border}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, color: free ? T.green : T.muted }}>
          {free
            ? <><i className="fa-solid fa-circle-check" style={{ marginRight: 5 }} />Free delivery unlocked!</>
            : <><i className="fa-solid fa-truck-fast" style={{ marginRight: 5 }} />{formatPrice(left, currency)} more for free delivery</>}
        </span>
        <span style={{ fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>{formatPrice(FREE_THRESHOLD, currency)}</span>
      </div>
      <div style={{ height: 4, borderRadius: 99, background: T.border, overflow: 'hidden' }}>
        <div style={{ height: '100%', borderRadius: 99, width: `${pct}%`, background: free ? T.green : T.brand, transition: 'width 0.5s cubic-bezier(0.34,1.56,0.64,1)' }} />
      </div>
    </div>
  );
}

/* ─── PromoField ─────────────────────────────────────────── */
function PromoField({ total, applied, onApply }) {
  const [code,    setCode]    = useState('');
  const [busy,    setBusy]    = useState(false);
  const [focused, setFocused] = useState(false);

  const apply = () => {
    const k = code.trim().toUpperCase();
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      if (PROMOS[k]) {
        onApply({ key: k, discount: total * PROMOS[k].pct, label: PROMOS[k].label });
        toast.success(`🎉 ${PROMOS[k].label} applied!`);
        setCode('');
      } else {
        toast.error('Invalid promo code');
      }
    }, 600);
  };

  if (applied) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: T.radius, background: T.greenBg, border: `1.5px solid #bbf7d0` }}>
      <span style={{ fontFamily: T.font, fontSize: '0.75rem', fontWeight: 600, color: T.green, display: 'flex', alignItems: 'center', gap: 7 }}>
        <i className="fa-solid fa-tag" />{applied.label} applied
      </span>
      <button onClick={() => onApply(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.green, fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, opacity: 0.75 }}>
        Remove
      </button>
    </div>
  );

  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <div style={{ position: 'relative', flex: 1 }}>
        <i className="fa-solid fa-ticket-simple" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: T.muted, fontSize: '0.7rem', pointerEvents: 'none' }} />
        <input
          value={code}
          onChange={e => setCode(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && code.trim() && apply()}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Promo code…"
          style={{ width: '100%', boxSizing: 'border-box', paddingLeft: 32, paddingRight: 12, paddingTop: 9, paddingBottom: 9, borderRadius: 9, border: `1.5px solid ${focused ? T.brand : T.border}`, background: '#fff', color: T.text, fontFamily: T.font, fontSize: '0.8rem', outline: 'none', transition: 'border-color 0.15s' }}
        />
      </div>
      <button
        onClick={apply}
        disabled={!code.trim() || busy}
        style={{ padding: '9px 16px', borderRadius: 9, border: `1.5px solid ${code.trim() ? T.brand : T.border}`, background: code.trim() ? T.brand : '#fff', color: code.trim() ? '#fff' : T.muted, fontFamily: T.font, fontSize: '0.78rem', fontWeight: 700, cursor: code.trim() ? 'pointer' : 'not-allowed', transition: 'all 0.15s', flexShrink: 0, whiteSpace: 'nowrap' }}
      >
        {busy ? <i className="fa-solid fa-spinner fa-spin" /> : 'Apply'}
      </button>
    </div>
  );
}

/* ─── SummaryRow ─────────────────────────────────────────── */
function SummaryRow({ label, value, accent, bold }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: `1px solid ${T.border}` }}>
      <span style={{ fontFamily: T.font, fontSize: '0.8rem', color: T.muted }}>{label}</span>
      <span style={{ fontFamily: T.font, fontSize: '0.82rem', fontWeight: bold ? 700 : 600, color: accent === 'green' ? T.green : T.text }}>
        {value}
      </span>
    </div>
  );
}

/* ─── Main Cart ──────────────────────────────────────────── */
export default function Cart() {
  const { items, remove, updateQty, total, clear } = useCart();
  const [promo,  setPromo]  = useState(null);
  const navigate = useNavigate();

  // Currency comes from vendor products (products.currency), not the customer's profile.
  const summaryCurrency = items.find(i => i.currency)?.currency ?? 'CAD';

  const discount   = promo?.discount ?? 0;
  const delivery   = total >= FREE_THRESHOLD ? 0 : 4.99;
  const grandTotal = total - discount + delivery;

  /* ── Empty state ── */
  if (items.length === 0) return (
    <PageLayout>
      <style>{`
        @keyframes cartFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
        @keyframes fadeUp    { from{opacity:0;transform:translateY(22px)} to{opacity:1;transform:translateY(0)} }
      `}</style>
      <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 24px', textAlign: 'center', animation: 'fadeUp 0.4s ease' }}>
        <div style={{ width: 96, height: 96, borderRadius: 26, background: T.sand, border: `2px dashed ${T.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 26, animation: 'cartFloat 3s ease-in-out infinite' }}>
          <i className="fa-solid fa-cart-shopping" style={{ fontSize: '2rem', color: T.muted, opacity: 0.5 }} />
        </div>
        <h2 style={{ margin: '0 0 10px', fontFamily: T.font, fontSize: '1.5rem', fontWeight: 700, color: T.text }}>Nothing here yet</h2>
        <p style={{ margin: '0 0 28px', fontFamily: T.font, fontSize: '0.84rem', color: T.muted, lineHeight: 1.7, maxWidth: 300 }}>
          Your bag is empty. Head to the shop and find something you love.
        </p>
        <Link
          to="/shop"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 9, padding: '12px 26px', borderRadius: T.radius, background: T.brand, color: '#fff', textDecoration: 'none', fontFamily: T.font, fontSize: '0.88rem', fontWeight: 700, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', transition: 'transform 0.15s' }}
          onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'none'}
        >
          <i className="fa-solid fa-bag-shopping" style={{ fontSize: '0.82rem' }} />Browse the Market
        </Link>
      </div>
    </PageLayout>
  );

  return (
    <PageLayout>
      <style>{`
        @keyframes fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        .cart-wrap { display:grid; grid-template-columns:1fr 360px; align-items:start; min-height:100vh; background:${T.cream}; animation:fadeUp 0.3s ease; }
        .cart-items-col { padding:44px 48px 60px 44px; box-sizing:border-box; }
        .cart-summary-col { padding:44px 36px 60px; box-sizing:border-box; background:#fff; border-left:1.5px solid ${T.border}; position:sticky; top:0; min-height:100vh; }
        @media(max-width:900px){
          .cart-wrap { grid-template-columns:1fr; }
          .cart-items-col { padding:28px 24px 32px; }
          .cart-summary-col { border-left:none; border-top:1.5px solid ${T.border}; position:static; min-height:unset; padding:28px 24px 40px; }
        }
        @media(max-width:480px){
          .cart-items-col { padding:20px 16px 24px; }
          .cart-summary-col { padding:20px 16px 32px; }
        }
      `}</style>

      <div className="cart-wrap">

        {/* ══ Items ══ */}
        <div className="cart-items-col">
          <div style={{ marginBottom: 28 }}>
            <p style={{ margin: '0 0 4px', fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: T.muted }}>AfroLink Market</p>
            <h1 style={{ margin: 0, fontFamily: T.font, fontSize: '1.9rem', fontWeight: 800, color: T.text, lineHeight: 1.1 }}>Your Bag</h1>
            <p style={{ margin: '5px 0 0', fontFamily: T.font, fontSize: '0.78rem', color: T.muted }}>{items.length} item{items.length !== 1 ? 's' : ''}</p>
          </div>

          <div>
            {items.map((item, i) => (
              <CartItem
                key={item.id} item={item} index={i}
                onRemove={id => { remove(id); toast.info('Removed from bag'); }}
                onQty={updateQty}
              />
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, flexWrap: 'wrap', gap: 10 }}>
            <Link
              to="/shop"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.muted, textDecoration: 'none', transition: 'color 0.14s' }}
              onMouseEnter={e => e.currentTarget.style.color = T.text}
              onMouseLeave={e => e.currentTarget.style.color = T.muted}
            >
              <i className="fa-solid fa-arrow-left" style={{ fontSize: '0.6rem' }} />Continue shopping
            </Link>
            <button
              onClick={() => { clear(); toast.info('Bag cleared'); }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#fca5a5'; e.currentTarget.style.color = T.red; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.muted; }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: `1.5px solid ${T.border}`, borderRadius: 8, padding: '6px 13px', fontFamily: T.font, fontSize: '0.73rem', fontWeight: 600, color: T.muted, cursor: 'pointer', transition: 'all 0.14s' }}
            >
              <i className="fa-regular fa-trash-can" style={{ fontSize: '0.65rem' }} />Clear bag
            </button>
          </div>
        </div>

        {/* ══ Summary ══ */}
        <div className="cart-summary-col">
          <div style={{ marginBottom: 24 }}>
            <p style={{ margin: '0 0 2px', fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: T.muted }}>Order Summary</p>
            <h2 style={{ margin: 0, fontFamily: T.font, fontSize: '1.15rem', fontWeight: 700, color: T.text }}>Review & Checkout</h2>
          </div>

          {/* DeliveryBar now receives the resolved currency */}
          <DeliveryBar total={total} currency={summaryCurrency} />

          <div style={{ marginBottom: 4 }}>
            <SummaryRow label="Subtotal" value={formatPrice(total, summaryCurrency)} />
            {discount > 0 && (
              <SummaryRow
                label={<><i className="fa-solid fa-tag" style={{ marginRight: 5, fontSize: '0.65rem' }} />{promo.label}</>}
                value={`−${formatPrice(discount, summaryCurrency)}`}
                accent="green"
              />
            )}
            <SummaryRow
              label={<><i className="fa-solid fa-truck-fast" style={{ marginRight: 6, fontSize: '0.65rem' }} />Delivery</>}
              value={delivery === 0 ? 'Free' : formatPrice(delivery, summaryCurrency)}
              accent={delivery === 0 ? 'green' : null}
            />
          </div>

          {/* Grand total */}
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '18px 0 20px' }}>
            <span style={{ fontFamily: T.font, fontSize: '0.72rem', fontWeight: 700, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Total</span>
            <span style={{ fontFamily: T.font, fontSize: '2.2rem', fontWeight: 800, color: T.text, lineHeight: 1 }}>
              {formatPrice(grandTotal, summaryCurrency)}
            </span>
          </div>

          <div style={{ marginBottom: 20 }}>
            <p style={{ margin: '0 0 8px', fontFamily: T.font, fontSize: '0.7rem', fontWeight: 600, color: T.muted }}>Have a promo code?</p>
            <PromoField total={total} applied={promo} onApply={setPromo} />
          </div>

          <button
            onClick={() => navigate('/checkout')}
            onMouseEnter={e => { e.currentTarget.style.opacity = '0.9'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
            onMouseLeave={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.transform = 'none'; }}
            style={{ width: '100%', padding: '14px', borderRadius: T.radius, border: 'none', background: T.brand, color: '#fff', fontFamily: T.font, fontSize: '0.92rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, boxShadow: '0 4px 18px rgba(0,0,0,0.12)', transition: 'opacity 0.15s, transform 0.15s' }}
          >
            <i className="fa-solid fa-lock" style={{ fontSize: '0.76rem' }} />Proceed to Checkout
          </button>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 22, marginTop: 22, paddingTop: 20, borderTop: `1px solid ${T.border}` }}>
            {[['fa-shield-halved','Secure'],['fa-rotate-left','Easy returns'],['fa-circle-check','Verified vendors']].map(([icon, label]) => (
              <div key={icon} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                <i className={`fa-solid ${icon}`} style={{ fontSize: '0.88rem', color: T.muted }} />
                <span style={{ fontFamily: T.font, fontSize: '0.58rem', fontWeight: 600, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.07em', textAlign: 'center', whiteSpace: 'nowrap' }}>{label}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </PageLayout>
  );
}