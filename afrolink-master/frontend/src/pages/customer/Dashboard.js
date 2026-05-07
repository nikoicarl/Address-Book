import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import PageLayout from '../../components/common/PageLayout';
import { toast } from 'react-toastify';
import { T, formatPrice, STATUS_BADGE, BADGE_STYLE } from '../../styles/designTokens';

/* ─── Breakpoint hook ───────────────────────────────────── */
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
  pending:   { label: 'Pending',   badge: STATUS_BADGE.pending   },
  confirmed: { label: 'Confirmed', badge: STATUS_BADGE.confirmed },
  preparing: { label: 'Preparing', badge: STATUS_BADGE.preparing },
  ready:     { label: 'Ready',     badge: STATUS_BADGE.ready     },
  shipped:   { label: 'Shipped',   badge: STATUS_BADGE.shipped   },
  delivered: { label: 'Delivered', badge: STATUS_BADGE.delivered },
  cancelled: { label: 'Cancelled', badge: STATUS_BADGE.cancelled },
};

function Badge({ type, children }) {
  const s = BADGE_STYLE[type] ?? BADGE_STYLE.grey;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 99, background: s.bg, color: s.color, fontFamily: T.font, fontSize: '0.68rem', fontWeight: 600 }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {children}
    </span>
  );
}

function StatCard({ label, value, icon, iconBg, iconColor, loading, sub }) {
  return (
    <div style={{ background: '#fff', borderRadius: T.radius, border: `1px solid ${T.border}`, padding: '18px 16px 16px', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em', lineHeight: 1.3 }}>
          {label}
        </p>
        <div style={{ width: 34, height: 34, borderRadius: 9, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <i className={`fa-solid ${icon}`} style={{ fontSize: '0.82rem', color: iconColor }} />
        </div>
      </div>
      {loading
        ? <div style={{ height: 26, width: '55%', borderRadius: 6, background: T.sand }} />
        : <p style={{ margin: 0, fontFamily: T.font, fontSize: '1.5rem', fontWeight: 800, color: T.text, lineHeight: 1 }}>{value}</p>}
      {sub && !loading && (
        <p style={{ margin: '5px 0 0', fontFamily: T.font, fontSize: '0.7rem', color: T.muted }}>{sub}</p>
      )}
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

function SkeletonRow() {
  return (
    <tr>
      {[90, 70, 80, 60, 50].map((w, i) => (
        <td key={i} style={{ padding: '12px 14px' }}>
          <div style={{ height: 14, width: `${w}%`, borderRadius: 4, background: T.sand }} />
        </td>
      ))}
    </tr>
  );
}

function ProfileField({ icon, label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '9px 0', borderBottom: `1px solid ${T.border}` }}>
      <div style={{ width: 28, height: 28, borderRadius: 7, background: T.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
        <i className={`fa-solid ${icon}`} style={{ fontSize: '0.65rem', color: 'var(--brand)' }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: '0 0 1px', fontFamily: T.font, fontSize: '0.62rem', fontWeight: 600, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.07em' }}>{label}</p>
        <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, color: T.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value || '—'}</p>
      </div>
    </div>
  );
}

function FieldLabel({ children, required }) {
  return (
    <label style={{ display: 'block', fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, color: T.text, marginBottom: 5, letterSpacing: '0.01em' }}>
      {children}{required && <span style={{ color: T.red, marginLeft: 3 }}>*</span>}
    </label>
  );
}

function EditInput({ value, onChange, placeholder, type = 'text', maxLength }) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      type={type} value={value} onChange={onChange} placeholder={placeholder} maxLength={maxLength}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 9, fontFamily: T.font, fontSize: '0.82rem', color: T.text, border: `1.5px solid ${focused ? 'var(--brand)' : T.border}`, background: '#fff', outline: 'none', transition: 'border-color 0.15s' }}
    />
  );
}

function EditTextarea({ value, onChange, placeholder, rows = 3 }) {
  const [focused, setFocused] = useState(false);
  return (
    <textarea
      value={value} onChange={onChange} placeholder={placeholder} rows={rows}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 9, fontFamily: T.font, fontSize: '0.82rem', color: T.text, border: `1.5px solid ${focused ? 'var(--brand)' : T.border}`, background: '#fff', outline: 'none', resize: 'vertical', lineHeight: 1.6, transition: 'border-color 0.15s' }}
    />
  );
}

/* ─── Edit Profile Modal ─────────────────────────────────── */
function EditProfileModal({ profile, onClose, onSaved }) {
  const p        = profile?.profile ?? {};
  const topLevel = profile ?? {};

  const [form, setForm] = useState({
    first_name:       p.first_name              ?? '',
    last_name:        p.last_name               ?? '',
    display_name:     p.display_name            ?? '',
    bio:              p.bio                     ?? '',
    avatar_url:       p.avatar_url              ?? '',
    website_url:      p.website_url             ?? '',
    phone:            topLevel.phone            ?? '',
    country:          p.country                 ?? '',
    province:         p.province                ?? '',
    city:             p.city                    ?? '',
    social_instagram: p.social_links?.instagram ?? '',
    social_twitter:   p.social_links?.twitter   ?? '',
    social_facebook:  p.social_links?.facebook  ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [imgOk,  setImgOk]  = useState(!!p.avatar_url);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        first_name:   form.first_name.trim()   || undefined,
        last_name:    form.last_name.trim()    || undefined,
        display_name: form.display_name.trim() || undefined,
        bio:          form.bio.trim()          || undefined,
        avatar_url:   form.avatar_url.trim()   || undefined,
        website_url:  form.website_url.trim()  || undefined,
        country:      form.country.trim()      || undefined,
        province:     form.province.trim()     || undefined,
        city:         form.city.trim()         || undefined,
        social_links: {
          instagram: form.social_instagram.trim() || undefined,
          twitter:   form.social_twitter.trim()   || undefined,
          facebook:  form.social_facebook.trim()  || undefined,
        },
      };
      const res = await api.patch('/users/me/profile', payload);
      toast.success('Profile updated!');
      onSaved(res.data?.data ?? res.data);
      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.message ?? 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
    >
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(28,20,16,0.45)', backdropFilter: 'blur(4px)' }} />

      <div style={{ position: 'relative', width: '100%', maxWidth: 580, maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: 20, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: `1px solid ${T.border}`, position: 'sticky', top: 0, background: '#fff', zIndex: 1, borderRadius: '20px 20px 0 0' }}>
          <div>
            <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.muted }}>My Account</p>
            <h2 style={{ margin: '2px 0 0', fontFamily: T.font, fontWeight: 700, fontSize: '1.1rem', color: T.text }}>Edit Profile</h2>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', color: T.muted, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem' }} onMouseEnter={e => e.currentTarget.style.background = T.cream} onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 20 }}>

          <div>
            <FieldLabel>Profile Photo</FieldLabel>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', border: `2px solid ${T.border}`, background: T.sand, overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {form.avatar_url
                  ? <img src={form.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onLoad={() => setImgOk(true)} onError={() => setImgOk(false)} />
                  : <i className="fa-solid fa-user" style={{ color: T.muted, opacity: 0.4 }} />}
              </div>
              <div style={{ flex: 1 }}>
                <EditInput value={form.avatar_url} onChange={e => { set('avatar_url', e.target.value); setImgOk(false); }} placeholder="https://cdn.example.com/photo.jpg" />
                {form.avatar_url && (
                  <p style={{ margin: '4px 0 0', fontFamily: T.font, fontSize: '0.68rem', color: imgOk ? T.green : T.red }}>
                    <i className={`fa-solid fa-${imgOk ? 'circle-check' : 'circle-xmark'}`} style={{ marginRight: 4 }} />
                    {imgOk ? 'Image loaded' : 'Cannot load this URL'}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div><FieldLabel>First Name</FieldLabel><EditInput value={form.first_name} onChange={e => set('first_name', e.target.value)} placeholder="Jane" /></div>
            <div><FieldLabel>Last Name</FieldLabel><EditInput value={form.last_name} onChange={e => set('last_name', e.target.value)} placeholder="Doe" /></div>
          </div>

          <div>
            <FieldLabel>Display Name</FieldLabel>
            <EditInput value={form.display_name} onChange={e => set('display_name', e.target.value)} placeholder="Jane Doe" maxLength={150} />
            <p style={{ margin: '4px 0 0', fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>This is the name other users see</p>
          </div>

          <div><FieldLabel>Bio</FieldLabel><EditTextarea value={form.bio} onChange={e => set('bio', e.target.value)} placeholder="Tell us a little about yourself…" rows={3} /></div>

          <div><FieldLabel>Website</FieldLabel><EditInput value={form.website_url} onChange={e => set('website_url', e.target.value)} placeholder="https://yoursite.com" type="url" /></div>

          <div>
            <FieldLabel>Location</FieldLabel>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <EditInput value={form.city}     onChange={e => set('city',     e.target.value)} placeholder="City"     />
              <EditInput value={form.province} onChange={e => set('province', e.target.value)} placeholder="Province" />
              <EditInput value={form.country}  onChange={e => set('country',  e.target.value)} placeholder="Country"  />
            </div>
          </div>

          <div>
            <FieldLabel>Social Links</FieldLabel>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { key: 'social_instagram', icon: 'fa-instagram', placeholder: 'Instagram username' },
                { key: 'social_twitter',   icon: 'fa-x-twitter', placeholder: 'X / Twitter username' },
                { key: 'social_facebook',  icon: 'fa-facebook',  placeholder: 'Facebook username' },
              ].map(s => (
                <div key={s.key} style={{ position: 'relative' }}>
                  <i className={`fa-brands ${s.icon}`} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: T.muted, fontSize: '0.8rem', pointerEvents: 'none' }} />
                  <input
                    value={form[s.key]} onChange={e => set(s.key, e.target.value)} placeholder={s.placeholder}
                    style={{ width: '100%', boxSizing: 'border-box', paddingLeft: 34, paddingRight: 12, paddingTop: 9, paddingBottom: 9, borderRadius: 9, fontFamily: T.font, fontSize: '0.82rem', color: T.text, border: `1.5px solid ${T.border}`, background: '#fff', outline: 'none', transition: 'border-color 0.15s' }}
                    onFocus={e => e.target.style.borderColor = 'var(--brand)'}
                    onBlur={e  => e.target.style.borderColor = T.border}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '16px 24px 20px', borderTop: `1px solid ${T.border}`, position: 'sticky', bottom: 0, background: '#fff', borderRadius: '0 0 20px 20px' }}>
          <button onClick={onClose} style={{ padding: '9px 20px', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 600, color: T.text, cursor: 'pointer' }} onMouseEnter={e => e.currentTarget.style.background = T.cream} onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving} style={{ padding: '9px 24px', borderRadius: 9, border: 'none', background: saving ? T.muted : 'var(--brand)', color: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 130, justifyContent: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.14)' }}>
            {saving ? <><i className="fa-solid fa-spinner fa-spin" /> Saving…</> : <><i className="fa-solid fa-floppy-disk" /> Save Changes</>}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════ */
export default function CustomerDashboard() {
  const { user } = useAuth();
  const { isMobile, isTablet, isDesktop } = useBreakpoint();

  const [orders,   setOrders]   = useState([]);
  const [profile,  setProfile]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([
      api.get('/orders?limit=5').then(r => setOrders(r.data?.data ?? [])).catch(() => {}),
      api.get('/users/me').then(r => setProfile(r.data)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [user?.id]);

  /* ── Derived stats ── */
  // Currency comes from the orders themselves (set by the vendor on the
  // product), not from the customer's profile. Use the first order's
  // currency, falling back to 'CAD'. Each order row uses o.currency
  // directly so mixed-currency histories display correctly per row.
  const currency   = orders.find(o => o.currency)?.currency ?? 'CAD';
  const totalSpent = orders.filter(o => o.payment_status === 'paid').reduce((s, o) => s + parseFloat(o.total_amount), 0);
  const inTransit  = orders.filter(o => o.status === 'shipped').length;
  const delivered  = orders.filter(o => o.status === 'delivered').length;
  const pending    = orders.filter(o => ['pending', 'confirmed', 'preparing'].includes(o.status)).length;
  const firstName  = profile?.profile?.first_name || user?.email?.split('@')[0] || 'there';

  const pad      = isMobile ? '16px' : isTablet ? '20px 24px' : '28px 32px';
  const statCols = isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)';
  const mainCols = isDesktop ? '1fr 300px' : '1fr';

  return (
    <PageLayout>
      {editOpen && (
        <EditProfileModal
          profile={profile}
          onClose={() => setEditOpen(false)}
          onSaved={updated =>
            setProfile(prev => ({
              ...prev,
              profile: { ...(prev?.profile ?? {}), ...updated },
            }))
          }
        />
      )}

      <div style={{ padding: pad, maxWidth: 1200, margin: '0 auto', fontFamily: T.font }}>

        {/* ── Page title ── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: isMobile ? 16 : 24, flexWrap: 'wrap' }}>
          <div>
            <p style={{ margin: '0 0 2px', fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.muted }}>My Account</p>
            <h1 style={{ margin: 0, fontSize: isMobile ? '1.25rem' : '1.55rem', fontWeight: 700, color: T.text }}>
              Welcome back, {firstName}!
            </h1>
          </div>
          <Link to="/shop" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 7, padding: isMobile ? '7px 14px' : '8px 18px', borderRadius: 9, background: 'var(--brand)', color: '#fff', fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}>
            <i className="fa-solid fa-bag-shopping" style={{ fontSize: '0.72rem' }} />
            {isMobile ? 'Shop' : 'Continue Shopping'}
          </Link>
        </div>

        {/* ── Stat cards ── */}
        <div style={{ display: 'grid', gridTemplateColumns: statCols, gap: isMobile ? 10 : 12, marginBottom: isMobile ? 14 : 20 }}>
          <StatCard label="Total Orders" value={orders.length}                     sub={`${delivered} delivered`} icon="fa-bag-shopping" iconBg={T.blueBg}   iconColor={T.blue}   loading={loading} />
          <StatCard label="Total Spent"  value={formatPrice(totalSpent, currency)} sub="across all orders"        icon="fa-dollar-sign"  iconBg={T.greenBg}  iconColor={T.green}  loading={loading} />
          <StatCard label="In Transit"   value={inTransit}                         sub="on the way"               icon="fa-truck-fast"   iconBg="#FEF3E8"    iconColor="#C2692A"  loading={loading} />
          <StatCard label="Pending"      value={pending}                           sub="being prepared"           icon="fa-rotate"       iconBg={T.yellowBg} iconColor={T.yellow} loading={loading} />
        </div>

        {/* ── Main grid ── */}
        <div style={{ display: 'grid', gridTemplateColumns: mainCols, gap: 16, alignItems: 'start' }}>

          {/* ── Left: Recent Orders ── */}
          <div style={{ background: '#fff', borderRadius: T.radius, border: `1px solid ${T.border}`, overflow: 'hidden' }}>
            <div style={{ padding: isMobile ? '14px 16px 12px' : '18px 20px 14px', borderBottom: `1px solid ${T.border}` }}>
              <SectionHeader
                title="Recent Orders"
                action={
                  <Link to="/account/orders" style={{ textDecoration: 'none', fontFamily: T.font, fontSize: '0.74rem', fontWeight: 600, color: 'var(--brand)', display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                    View all <i className="fa-solid fa-arrow-right" style={{ fontSize: '0.6rem' }} />
                  </Link>
                }
              />
              <p style={{ margin: '-8px 0 0', fontFamily: T.font, fontSize: '0.71rem', color: T.muted }}>Your most recent purchases</p>
            </div>

            <div style={{ overflowX: 'auto' }}>
              {orders.length === 0 && !loading ? (
                <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: T.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                    <i className="fa-solid fa-bag-shopping" style={{ fontSize: '1.1rem', color: T.muted, opacity: 0.5 }} />
                  </div>
                  <p style={{ margin: '0 0 14px', fontFamily: T.font, fontSize: '0.82rem', color: T.muted }}>No orders yet</p>
                  <Link to="/shop" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, background: 'var(--brand)', color: '#fff', fontFamily: T.font, fontSize: '0.76rem', fontWeight: 600 }}>
                    Start Shopping
                  </Link>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: T.font }}>
                  <thead>
                    <tr style={{ background: T.cream }}>
                      {['Order', 'Date', 'Status', 'Total', ''].map(h => (
                        <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: '0.65rem', fontWeight: 700, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap', borderBottom: `1px solid ${T.border}` }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {loading
                      ? [1,2,3].map(i => <SkeletonRow key={i} />)
                      : orders.map((o, idx) => {
                          const cfg = STATUS_CFG[o.status] ?? { label: o.status, badge: 'grey' };
                          return (
                            <tr key={o.id} style={{ background: idx % 2 === 0 ? '#fff' : T.cream, borderBottom: `1px solid ${T.border}` }}>
                              <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                                <Link to={`/orders/${o.id}`} style={{ fontFamily: T.font, fontWeight: 700, fontSize: '0.82rem', color: 'var(--brand)', textDecoration: 'none' }}>
                                  #{o.order_number}
                                </Link>
                              </td>
                              <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                                <span style={{ fontFamily: T.font, fontSize: '0.78rem', color: T.muted }}>
                                  {new Date(o.placed_at).toLocaleDateString('en-CA')}
                                </span>
                              </td>
                              <td style={{ padding: '12px 14px' }}>
                                <Badge type={cfg.badge}>{cfg.label}</Badge>
                              </td>
                              <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                                {/* Use o.currency (set by the vendor) per row */}
                                <span style={{ fontFamily: T.font, fontWeight: 700, fontSize: '0.85rem', color: 'var(--brand)' }}>
                                  {formatPrice(parseFloat(o.total_amount), o.currency ?? currency)}
                                </span>
                              </td>
                              <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                                <Link to={`/orders/${o.id}`} style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 7, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.7rem', fontWeight: 600, color: T.text, whiteSpace: 'nowrap' }}>
                                  <i className="fa-solid fa-eye" style={{ fontSize: '0.65rem', color: 'var(--brand)' }} />
                                  View
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* ── Right column ── */}
          <div style={{ display: 'grid', gridTemplateColumns: isTablet ? '1fr 1fr' : '1fr', gap: 16 }}>

            {/* Profile card */}
            <div style={{ background: '#fff', borderRadius: T.radius, border: `1px solid ${T.border}`, padding: isMobile ? '16px' : '18px 20px' }}>
              <SectionHeader
                title="My Profile"
                action={
                  <button onClick={() => setEditOpen(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 11px', borderRadius: 7, border: `1.5px solid ${T.border}`, fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, color: T.text, background: '#fff', cursor: 'pointer' }} onMouseEnter={e => e.currentTarget.style.background = T.cream} onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                    <i className="fa-solid fa-pen" style={{ fontSize: '0.6rem', color: 'var(--brand)' }} />Edit
                  </button>
                }
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, padding: '12px', background: T.cream, borderRadius: 10, border: `1px solid ${T.border}` }}>
                <div style={{ width: 44, height: 44, borderRadius: 11, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span style={{ fontFamily: T.font, fontWeight: 800, fontSize: '1.1rem', color: '#fff' }}>
                    {(profile?.profile?.first_name?.[0] ?? user?.email?.[0] ?? '?').toUpperCase()}
                  </span>
                </div>
                <div>
                  <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.86rem', fontWeight: 700, color: T.text }}>
                    {profile?.profile?.first_name} {profile?.profile?.last_name}
                  </p>
                  <p style={{ margin: '2px 0 0', fontFamily: T.font, fontSize: '0.7rem', color: T.muted }}>
                    {profile?.email ?? user?.email}
                  </p>
                </div>
              </div>

              <div>
                <ProfileField icon="fa-envelope"     label="Email" value={profile?.email ?? user?.email} />
                <ProfileField icon="fa-location-dot" label="City"  value={profile?.profile?.city} />
                {profile?.phone && <ProfileField icon="fa-phone" label="Phone" value={profile?.phone} />}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0' }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: T.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <i className="fa-solid fa-shield-check" style={{ fontSize: '0.65rem', color: 'var(--brand)' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: '0 0 1px', fontFamily: T.font, fontSize: '0.62rem', fontWeight: 600, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Email Status</p>
                    <Badge type={profile?.is_email_verified ? 'green' : 'yellow'}>
                      {profile?.is_email_verified ? 'Verified' : 'Pending'}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick actions */}
            <div style={{ background: '#fff', borderRadius: T.radius, border: `1px solid ${T.border}`, padding: isMobile ? '16px' : '18px 20px' }}>
              <SectionHeader title="Quick Actions" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  { to: '/shop',              icon: 'fa-bag-shopping',      label: 'Browse Products', sub: "Explore what's available"  },
                  { to: '/account/orders',    icon: 'fa-clock-rotate-left', label: 'Order History',   sub: 'View all your past orders' },
                  { to: '/account/addresses', icon: 'fa-location-dot',      label: 'My Addresses',    sub: 'Manage delivery addresses' },
                ].map(a => (
                  <Link key={a.to} to={a.to} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10, border: `1.5px solid ${T.border}`, background: '#fff', transition: 'background 0.15s' }} onMouseEnter={e => e.currentTarget.style.background = T.cream} onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: T.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <i className={`fa-solid ${a.icon}`} style={{ fontSize: '0.75rem', color: 'var(--brand)' }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.text }}>{a.label}</p>
                      {!isMobile && <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>{a.sub}</p>}
                    </div>
                    <i className="fa-solid fa-chevron-right" style={{ flexShrink: 0, fontSize: '0.58rem', color: T.muted }} />
                  </Link>
                ))}

                <button onClick={() => setEditOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10, border: `1.5px solid ${T.border}`, background: '#fff', cursor: 'pointer', width: '100%', textAlign: 'left', transition: 'background 0.15s' }} onMouseEnter={e => e.currentTarget.style.background = T.cream} onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: T.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <i className="fa-solid fa-circle-user" style={{ fontSize: '0.75rem', color: 'var(--brand)' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.text }}>Edit Profile</p>
                    {!isMobile && <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>Update your account details</p>}
                  </div>
                  <i className="fa-solid fa-chevron-right" style={{ flexShrink: 0, fontSize: '0.58rem', color: T.muted }} />
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    </PageLayout>
  );
}