import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { toast } from 'react-toastify';
import PageLayout from '../components/common/PageLayout';
import { T, formatPrice } from '../styles/designTokens';

const FREE_THRESHOLD = 50;

const CA_PROVINCES = [
  ['AB','Alberta'],['BC','British Columbia'],['MB','Manitoba'],['NB','New Brunswick'],
  ['NL','Newfoundland and Labrador'],['NS','Nova Scotia'],['NT','Northwest Territories'],
  ['NU','Nunavut'],['ON','Ontario'],['PE','Prince Edward Island'],['QC','Quebec'],
  ['SK','Saskatchewan'],['YT','Yukon'],
];

/* ─── Shared Field ───────────────────────────────────────── */
function Field({ label, required, children, hint }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <label style={{ display: 'block', fontFamily: T.font, fontSize: '0.73rem', fontWeight: 600, color: T.text, marginBottom: 6, letterSpacing: '0.01em' }}>
        {label}{required && <span style={{ color: T.red, marginLeft: 3 }}>*</span>}
      </label>
      {children}
      {hint && <p style={{ margin: '5px 0 0', fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>{hint}</p>}
    </div>
  );
}

/* ─── Shared Input styles ────────────────────────────────── */
function inputStyle(focused) {
  return {
    width: '100%', boxSizing: 'border-box', padding: '10px 12px',
    borderRadius: 9, border: `1.5px solid ${focused ? T.brand : T.border}`,
    background: '#fff', fontFamily: T.font, fontSize: '0.83rem', color: T.text,
    outline: 'none', transition: 'border-color 0.15s',
  };
}

function StyledInput({ ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      {...props}
      onFocus={e => { setFocused(true); props.onFocus?.(e); }}
      onBlur={e => { setFocused(false); props.onBlur?.(e); }}
      style={inputStyle(focused)}
    />
  );
}

function StyledSelect({ children, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <select
      {...props}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        ...inputStyle(focused),
        appearance: 'none', cursor: 'pointer',
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23A89A8A' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', paddingRight: 32,
      }}
    >
      {children}
    </select>
  );
}

/* ─── Section card ───────────────────────────────────────── */
function Section({ icon, title, children }) {
  return (
    <div style={{ background: '#fff', borderRadius: T.radius, border: `1.5px solid ${T.border}`, overflow: 'hidden', marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 20px', borderBottom: `1px solid ${T.border}`, background: T.cream }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: T.brand, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <i className={`fa-solid ${icon}`} style={{ color: '#fff', fontSize: '0.72rem' }} />
        </div>
        <span style={{ fontFamily: T.font, fontWeight: 700, fontSize: '0.88rem', color: T.text }}>{title}</span>
      </div>
      <div style={{ padding: '20px 20px 4px' }}>{children}</div>
    </div>
  );
}

/* ─── Order summary item row ─────────────────────────────── */
function SummaryItem({ item }) {
  const currency = item.currency ?? 'CAD';
  const price    = parseFloat(item.sale_price ?? item.base_price);
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 0', borderBottom: `1px solid ${T.border}` }}>
      <div style={{ width: 42, height: 42, borderRadius: 9, background: T.sand, flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${T.border}` }}>
        {item.image_url
          ? <img src={item.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <i className="fa-solid fa-box-open" style={{ fontSize: '0.85rem', color: T.muted, opacity: 0.4 }} />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontFamily: T.font, fontWeight: 600, fontSize: '0.8rem', color: T.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</p>
        <p style={{ margin: '2px 0 0', fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>
          Qty {item.quantity} × {formatPrice(price, currency)}
        </p>
      </div>
      <span style={{ fontFamily: T.font, fontWeight: 700, fontSize: '0.85rem', color: T.brand, flexShrink: 0 }}>
        {formatPrice(price * item.quantity, currency)}
      </span>
    </div>
  );
}

/* ─── SummaryRow ─────────────────────────────────────────── */
function SummaryRow({ label, value, accent, bold }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${T.border}` }}>
      <span style={{ fontFamily: T.font, fontSize: '0.8rem', color: T.muted }}>{label}</span>
      <span style={{ fontFamily: T.font, fontSize: '0.82rem', fontWeight: bold ? 700 : 600, color: accent === 'green' ? T.green : T.text }}>{value}</span>
    </div>
  );
}

/* ─── Main Checkout ──────────────────────────────────────── */
export default function Checkout() {
  const { items, total, clear } = useCart();
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const [loading, setLoading] = useState(false);

  const [addr, setAddr] = useState({
    name:       user?.profile?.first_name ? `${user.profile.first_name} ${user.profile.last_name ?? ''}`.trim() : '',
    phone:      user?.phone ?? '',
    line1:      '',
    line2:      '',
    city:       '',
    province:   'ON',
    postalCode: '',
    country:    'Canada',
  });

  const setA = (k, v) => setAddr(a => ({ ...a, [k]: v }));

  const delivery   = total >= FREE_THRESHOLD ? 0 : 4.99;
  const grandTotal = total + delivery;

  const handleSubmit = async e => {
    e.preventDefault();
    if (!items.length) { toast.error('Your cart is empty'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/orders', {
        items: items.map(i => ({ productId: i.id, quantity: i.quantity })),
        shippingAddress: {
          name:          addr.name,
          phone:         addr.phone,
          address_line1: addr.line1,
          address_line2: addr.line2 || undefined,
          city:          addr.city,
          province:      addr.province,
          postal_code:   addr.postalCode,
          country:       addr.country,
        },
      });
      clear();
      toast.success('Order placed successfully!');
      navigate(`/orders/${data.data?.id ?? data.id}`);
    } catch (err) {
      toast.error(err.response?.data?.error ?? 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  /* Empty cart redirect */
  if (items.length === 0) return (
    <PageLayout>
      <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 24px', textAlign: 'center' }}>
        <div style={{ width: 80, height: 80, borderRadius: 20, background: T.sand, border: `2px dashed ${T.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <i className="fa-solid fa-cart-shopping" style={{ fontSize: '1.8rem', color: T.muted, opacity: 0.45 }} />
        </div>
        <h2 style={{ margin: '0 0 8px', fontFamily: T.font, fontSize: '1.3rem', fontWeight: 700, color: T.text }}>Nothing to check out</h2>
        <p style={{ margin: '0 0 24px', fontFamily: T.font, fontSize: '0.83rem', color: T.muted }}>Your cart is empty.</p>
        <Link to="/shop" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 22px', borderRadius: T.radius, background: T.brand, color: '#fff', textDecoration: 'none', fontFamily: T.font, fontSize: '0.85rem', fontWeight: 700 }}>
          <i className="fa-solid fa-bag-shopping" style={{ fontSize: '0.78rem' }} />Browse the Market
        </Link>
      </div>
    </PageLayout>
  );

  return (
    <PageLayout>
      <style>{`
        @keyframes fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        .co-wrap { display:grid; grid-template-columns:1fr 360px; gap:0; align-items:start; min-height:100vh; background:${T.cream}; animation:fadeUp 0.3s ease; }
        .co-form-col { padding:44px 48px 60px 44px; box-sizing:border-box; }
        .co-summary-col { padding:44px 32px 60px; box-sizing:border-box; background:#fff; border-left:1.5px solid ${T.border}; position:sticky; top:0; min-height:100vh; }
        @media(max-width:900px){
          .co-wrap { grid-template-columns:1fr; }
          .co-form-col { padding:28px 24px 32px; }
          .co-summary-col { border-left:none; border-top:1.5px solid ${T.border}; position:static; min-height:unset; padding:28px 24px 40px; }
        }
        @media(max-width:480px){
          .co-form-col { padding:20px 16px 24px; }
          .co-summary-col { padding:20px 16px 32px; }
        }
        .co-grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
        @media(max-width:480px){ .co-grid-2 { grid-template-columns:1fr; } }
      `}</style>

      <div className="co-wrap">

        {/* ══ Left — Form ══ */}
        <div className="co-form-col">
          {/* Header */}
          <div style={{ marginBottom: 28 }}>
            <Link to="/cart" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: T.font, fontSize: '0.75rem', fontWeight: 600, color: T.muted, textDecoration: 'none', marginBottom: 16, transition: 'color 0.14s' }}
              onMouseEnter={e => e.currentTarget.style.color = T.text}
              onMouseLeave={e => e.currentTarget.style.color = T.muted}
            >
              <i className="fa-solid fa-arrow-left" style={{ fontSize: '0.6rem' }} />Back to bag
            </Link>
            <p style={{ margin: '0 0 4px', fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: T.muted }}>AfroLink Market</p>
            <h1 style={{ margin: 0, fontFamily: T.font, fontSize: '1.9rem', fontWeight: 800, color: T.text, lineHeight: 1.1 }}>Checkout</h1>
          </div>

          <form onSubmit={handleSubmit}>
            {/* Contact */}
            <Section icon="fa-user" title="Contact Information">
              <div className="co-grid-2">
                <Field label="Full Name" required>
                  <StyledInput required value={addr.name} onChange={e => setA('name', e.target.value)} placeholder="Jane Doe" />
                </Field>
                <Field label="Phone Number" hint="For delivery updates">
                  <StyledInput type="tel" value={addr.phone} onChange={e => setA('phone', e.target.value)} placeholder="+1 (613) 555-0100" />
                </Field>
              </div>
            </Section>

            {/* Shipping */}
            <Section icon="fa-location-dot" title="Shipping Address">
              <Field label="Street Address" required>
                <StyledInput required value={addr.line1} onChange={e => setA('line1', e.target.value)} placeholder="123 Main Street" />
              </Field>
              <Field label="Apt / Suite / Unit">
                <StyledInput value={addr.line2} onChange={e => setA('line2', e.target.value)} placeholder="Apt 4B (optional)" />
              </Field>
              <div className="co-grid-2">
                <Field label="City" required>
                  <StyledInput required value={addr.city} onChange={e => setA('city', e.target.value)} placeholder="Ottawa" />
                </Field>
                <Field label="Province" required>
                  <StyledSelect value={addr.province} onChange={e => setA('province', e.target.value)} required>
                    {CA_PROVINCES.map(([code, name]) => (
                      <option key={code} value={code}>{code} — {name}</option>
                    ))}
                  </StyledSelect>
                </Field>
              </div>
              <div className="co-grid-2">
                <Field label="Postal Code" required>
                  <StyledInput required value={addr.postalCode} onChange={e => setA('postalCode', e.target.value.toUpperCase())} placeholder="K1A 0A6" maxLength={7} />
                </Field>
                <Field label="Country">
                  <StyledInput value={addr.country} disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                </Field>
              </div>
            </Section>

            {/* Payment */}
            <Section icon="fa-credit-card" title="Payment">
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', borderRadius: T.radius, background: T.brandLight, border: `1.5px solid ${T.border}`, marginBottom: 16 }}>
                <i className="fa-solid fa-circle-info" style={{ color: T.brand, marginTop: 2, flexShrink: 0 }} />
                <div>
                  <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, color: T.text }}>Stripe integration coming soon</p>
                  <p style={{ margin: '3px 0 0', fontFamily: T.font, fontSize: '0.73rem', color: T.muted, lineHeight: 1.5 }}>
                    Your order will be confirmed on placement. Payment will be collected securely via Stripe.
                  </p>
                </div>
              </div>
              {/* Card preview placeholder */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['fa-cc-visa','fa-cc-mastercard','fa-cc-amex','fa-cc-paypal'].map(icon => (
                  <i key={icon} className={`fa-brands ${icon}`} style={{ fontSize: '1.8rem', color: T.border }} />
                ))}
              </div>
            </Section>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !items.length}
              onMouseEnter={e => !loading && (e.currentTarget.style.opacity = '0.9')}
              onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
              style={{ width: '100%', padding: '15px', borderRadius: T.radius, border: 'none', background: loading ? T.muted : T.brand, color: '#fff', fontFamily: T.font, fontSize: '0.95rem', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: '0 4px 18px rgba(0,0,0,0.12)', transition: 'opacity 0.15s' }}
            >
              {loading
                ? <><i className="fa-solid fa-spinner fa-spin" />Placing order…</>
                : <><i className="fa-solid fa-lock" style={{ fontSize: '0.78rem' }} />Place Order — {formatPrice(grandTotal, 'CAD')}</>}
            </button>
          </form>
        </div>

        {/* ══ Right — Summary ══ */}
        <div className="co-summary-col">
          <div style={{ marginBottom: 24 }}>
            <p style={{ margin: '0 0 2px', fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: T.muted }}>Order Summary</p>
            <h2 style={{ margin: 0, fontFamily: T.font, fontSize: '1.15rem', fontWeight: 700, color: T.text }}>
              {items.length} item{items.length !== 1 ? 's' : ''}
            </h2>
          </div>

          {/* Items */}
          <div style={{ marginBottom: 16 }}>
            {items.map(item => <SummaryItem key={item.id} item={item} />)}
          </div>

          {/* Totals */}
          <SummaryRow label="Subtotal"  value={formatPrice(total, 'CAD')} />
          <SummaryRow
            label={<><i className="fa-solid fa-truck-fast" style={{ marginRight: 6, fontSize: '0.65rem' }} />Delivery</>}
            value={delivery === 0 ? 'Free' : formatPrice(delivery, 'CAD')}
            accent={delivery === 0 ? 'green' : null}
          />

          {/* Grand total */}
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '18px 0 20px' }}>
            <span style={{ fontFamily: T.font, fontSize: '0.72rem', fontWeight: 700, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Total</span>
            <span style={{ fontFamily: T.font, fontSize: '2rem', fontWeight: 800, color: T.text, lineHeight: 1 }}>
              {formatPrice(grandTotal, 'CAD')}
            </span>
          </div>

          {/* Free delivery note */}
          {delivery === 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: T.radius, background: T.greenBg, border: `1.5px solid #bbf7d0`, marginBottom: 16 }}>
              <i className="fa-solid fa-circle-check" style={{ color: T.green, fontSize: '0.85rem', flexShrink: 0 }} />
              <span style={{ fontFamily: T.font, fontSize: '0.73rem', fontWeight: 600, color: T.green }}>Free delivery applied!</span>
            </div>
          ) : (
            <div style={{ padding: '10px 12px', borderRadius: T.radius, background: T.sand, border: `1.5px solid ${T.border}`, marginBottom: 16 }}>
              <span style={{ fontFamily: T.font, fontSize: '0.72rem', color: T.muted }}>
                <i className="fa-solid fa-truck-fast" style={{ marginRight: 6 }} />
                Add {formatPrice(FREE_THRESHOLD - total, 'CAD')} more to unlock free delivery
              </span>
            </div>
          )}

          {/* Trust strip */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 20, paddingTop: 20, borderTop: `1px solid ${T.border}` }}>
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