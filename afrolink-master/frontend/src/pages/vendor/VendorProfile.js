import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import PageLayout from '../../components/common/PageLayout';
import { toast } from 'react-toastify';

import { T } from '../../styles/designTokens';

const TABS = [
  { key: 'products', label: 'Products', icon: 'fa-bag-shopping' },
  { key: 'recipes',  label: 'Recipes',  icon: 'fa-bowl-food'   },
  { key: 'videos',   label: 'Videos',   icon: 'fa-circle-play' },
];

/* ─── atoms ─────────────────────────────────────────────── */
function Avatar({ url, name, size = 96 }) {
  const initials = name ? name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() : '?';
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: url ? 'transparent' : 'var(--brand)', border: '3px solid #fff', boxShadow: '0 4px 18px rgba(0,0,0,0.14)', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {url
        ? <img src={url} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : <span style={{ fontFamily: T.font, fontWeight: 700, fontSize: size * 0.3, color: '#fff' }}>{initials}</span>}
    </div>
  );
}

function StatPill({ value, label }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontFamily: T.font, fontWeight: 700, fontSize: '1rem', color: T.text }}>{value}</div>
      <div style={{ fontFamily: T.font, fontSize: '0.68rem', color: T.muted, marginTop: 1 }}>{label}</div>
    </div>
  );
}

function Divider() {
  return <div style={{ width: 1, height: 30, background: T.border, alignSelf: 'center' }} />;
}

/* ─── edit modal field atoms ─────────────────────────────── */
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
  const [form, setForm] = useState({
    first_name:   profile?.first_name    ?? '',
    last_name:    profile?.last_name     ?? '',
    display_name: profile?.display_name  ?? '',
    bio:          profile?.bio           ?? '',
    avatar_url:   profile?.avatar_url    ?? '',
    website_url:  profile?.website_url   ?? '',
    country:      profile?.country       ?? '',
    province:     profile?.province      ?? '',
    city:         profile?.city          ?? '',
    social_instagram: profile?.social_links?.instagram ?? '',
    social_twitter:   profile?.social_links?.twitter   ?? '',
    social_facebook:  profile?.social_links?.facebook  ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [imgOk,  setImgOk]  = useState(!!profile?.avatar_url);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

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

  // Trap scroll behind modal
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      {/* Backdrop */}
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(28,20,16,0.45)', backdropFilter: 'blur(4px)' }} />

      {/* Panel */}
      <div style={{ position: 'relative', width: '100%', maxWidth: 580, maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: 20, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: `1px solid ${T.border}`, position: 'sticky', top: 0, background: '#fff', zIndex: 1, borderRadius: '20px 20px 0 0' }}>
          <div>
            <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.muted }}>Vendor Portal</p>
            <h2 style={{ margin: '2px 0 0', fontFamily: T.font, fontWeight: 700, fontSize: '1.1rem', color: T.text }}>Edit Profile</h2>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', color: T.muted, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', transition: 'all 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.background = T.sand}
            onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Avatar preview + URL */}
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

          {/* Name row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <FieldLabel>First Name</FieldLabel>
              <EditInput value={form.first_name} onChange={e => set('first_name', e.target.value)} placeholder="Jane" />
            </div>
            <div>
              <FieldLabel>Last Name</FieldLabel>
              <EditInput value={form.last_name} onChange={e => set('last_name', e.target.value)} placeholder="Doe" />
            </div>
          </div>

          {/* Display name */}
          <div>
            <FieldLabel>Display / Store Name</FieldLabel>
            <EditInput value={form.display_name} onChange={e => set('display_name', e.target.value)} placeholder="Jane's African Kitchen" maxLength={150} />
            <p style={{ margin: '4px 0 0', fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>This is the name customers see on your store</p>
          </div>

          {/* Bio */}
          <div>
            <FieldLabel>Bio</FieldLabel>
            <EditTextarea value={form.bio} onChange={e => set('bio', e.target.value)} placeholder="Tell customers about your store, your story, what makes your products special…" rows={3} />
          </div>

          {/* Website */}
          <div>
            <FieldLabel>Website</FieldLabel>
            <EditInput value={form.website_url} onChange={e => set('website_url', e.target.value)} placeholder="https://yourstore.com" type="url" />
          </div>

          {/* Location */}
          <div>
            <FieldLabel>Location</FieldLabel>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <EditInput value={form.city}     onChange={e => set('city',     e.target.value)} placeholder="City"     />
              <EditInput value={form.province} onChange={e => set('province', e.target.value)} placeholder="Province" />
              <EditInput value={form.country}  onChange={e => set('country',  e.target.value)} placeholder="Country"  />
            </div>
          </div>

          {/* Social links */}
          <div>
            <FieldLabel>Social Links</FieldLabel>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { key: 'social_instagram', icon: 'fa-instagram', placeholder: 'Instagram username', brand: true },
                { key: 'social_twitter',   icon: 'fa-x-twitter', placeholder: 'X / Twitter username', brand: true },
                { key: 'social_facebook',  icon: 'fa-facebook',  placeholder: 'Facebook username', brand: true },
              ].map(s => (
                <div key={s.key} style={{ position: 'relative' }}>
                  <i className={`fa-${s.brand ? 'brands' : 'solid'} ${s.icon}`} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: T.muted, fontSize: '0.8rem', pointerEvents: 'none' }} />
                  <input
                    value={form[s.key]}
                    onChange={e => set(s.key, e.target.value)}
                    placeholder={s.placeholder}
                    style={{ width: '100%', boxSizing: 'border-box', paddingLeft: 34, paddingRight: 12, paddingTop: 9, paddingBottom: 9, borderRadius: 9, fontFamily: T.font, fontSize: '0.82rem', color: T.text, border: `1.5px solid ${T.border}`, background: '#fff', outline: 'none', transition: 'border-color 0.15s' }}
                    onFocus={e => e.target.style.borderColor = 'var(--brand)'}
                    onBlur={e => e.target.style.borderColor = T.border}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '16px 24px 20px', borderTop: `1px solid ${T.border}`, position: 'sticky', bottom: 0, background: '#fff', borderRadius: '0 0 20px 20px' }}>
          <button onClick={onClose} style={{ padding: '9px 20px', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 600, color: T.text, cursor: 'pointer', transition: 'background 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.background = T.sand}
            onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving} style={{ padding: '9px 24px', borderRadius: 9, border: 'none', background: saving ? T.muted : 'var(--brand)', color: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 130, justifyContent: 'center', transition: 'opacity 0.15s', boxShadow: '0 2px 10px rgba(0,0,0,0.14)' }}>
            {saving ? <><i className="fa-solid fa-spinner fa-spin" /> Saving…</> : <><i className="fa-solid fa-floppy-disk" /> Save Changes</>}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── product card ─────────────────────────────────────── */
function ProductCard({ product }) {
  const price = parseFloat(product.sale_price ?? product.base_price).toFixed(2);
  const hasDiscount = product.sale_price && +product.sale_price < +product.base_price;
  return (
    <div className="vp-card" style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}`, overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer', transition: 'all 0.18s' }}>
      <div style={{ height: 140, background: T.sand, position: 'relative', overflow: 'hidden' }}>
        {product.image_url
          ? <img src={product.image_url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><i className="fa-solid fa-image" style={{ fontSize: '2rem', color: T.muted, opacity: 0.3 }} /></div>}
        {hasDiscount && (
          <span style={{ position: 'absolute', top: 8, right: 8, background: T.red, color: '#fff', fontFamily: T.font, fontSize: '0.62rem', fontWeight: 700, padding: '2px 7px', borderRadius: 99 }}>
            {Math.round((1 - +product.sale_price / +product.base_price) * 100)}% OFF
          </span>
        )}
      </div>
      <div style={{ padding: '10px 12px 12px' }}>
        <div style={{ fontFamily: T.font, fontWeight: 600, fontSize: '0.8rem', color: T.text, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{product.name}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span style={{ fontFamily: T.font, fontWeight: 700, fontSize: '0.92rem', color: 'var(--brand)' }}>${price}</span>
          {hasDiscount && <span style={{ fontFamily: T.font, fontSize: '0.7rem', color: T.muted, textDecoration: 'line-through' }}>${parseFloat(product.base_price).toFixed(2)}</span>}
        </div>
      </div>
    </div>
  );
}

/* ─── recipe card ─────────────────────────────────────── */
function RecipeCard({ recipe }) {
  const time = (recipe.prep_time_min ?? 0) + (recipe.cook_time_min ?? 0);
  const tag  = recipe.dietary_tags?.[0];
  const cover = recipe.images?.[0]?.url ?? recipe.cover_url;
  return (
    <div className="vp-card" style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}`, overflow: 'hidden', cursor: 'pointer', transition: 'all 0.18s' }}>
      <div style={{ height: 140, background: T.sand, position: 'relative', overflow: 'hidden' }}>
        {cover ? <img src={cover} alt={recipe.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><i className="fa-solid fa-bowl-food" style={{ fontSize: '2rem', color: T.muted, opacity: 0.3 }} /></div>}
        {recipe.difficulty && <span style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(0,0,0,0.54)', color: '#fff', fontFamily: T.font, fontSize: '0.6rem', fontWeight: 600, padding: '2px 7px', borderRadius: 99, textTransform: 'capitalize' }}>{recipe.difficulty}</span>}
      </div>
      <div style={{ padding: '10px 12px 12px' }}>
        <div style={{ fontFamily: T.font, fontWeight: 600, fontSize: '0.8rem', color: T.text, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{recipe.title}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {tag && <span style={{ fontFamily: T.font, fontSize: '0.62rem', fontWeight: 600, color: T.green, background: T.greenBg, padding: '2px 8px', borderRadius: 99 }}>{tag}</span>}
          {time > 0 && <span style={{ fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}><i className="fa-regular fa-clock" style={{ marginRight: 3 }} />{time} min</span>}
        </div>
      </div>
    </div>
  );
}

/* ─── video card ─────────────────────────────────────── */
function VideoCard({ video }) {
  const views = video.view_count >= 1000 ? `${(video.view_count / 1000).toFixed(1)}k` : video.view_count;
  return (
    <div className="vp-card" style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}`, overflow: 'hidden', cursor: 'pointer', transition: 'all 0.18s' }}>
      <div style={{ height: 140, background: '#1C1410', position: 'relative', overflow: 'hidden' }}>
        {video.thumbnail_url ? <img src={video.thumbnail_url} alt={video.title} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><i className="fa-solid fa-film" style={{ fontSize: '2rem', color: '#fff', opacity: 0.2 }} /></div>}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.22)' }}>
            <i className="fa-solid fa-play" style={{ fontSize: '0.75rem', color: T.text, marginLeft: 2 }} />
          </div>
        </div>
        {video.duration_sec && <span style={{ position: 'absolute', bottom: 7, right: 8, background: 'rgba(0,0,0,0.7)', color: '#fff', fontFamily: T.font, fontSize: '0.6rem', fontWeight: 600, padding: '2px 6px', borderRadius: 4 }}>{Math.floor(video.duration_sec / 60)}:{String(video.duration_sec % 60).padStart(2, '0')}</span>}
      </div>
      <div style={{ padding: '10px 12px 12px' }}>
        <div style={{ fontFamily: T.font, fontWeight: 600, fontSize: '0.8rem', color: T.text, marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{video.title}</div>
        <div style={{ fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}><i className="fa-solid fa-eye" style={{ marginRight: 4 }} />{views} Views</div>
      </div>
    </div>
  );
}

/* ─── empty state ───────────────────────────────────────── */
function Empty({ icon, message }) {
  return (
    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '56px 24px', background: '#fff', borderRadius: 16, border: `1.5px solid ${T.border}` }}>
      <div style={{ width: 64, height: 64, borderRadius: 18, background: T.sand, margin: '0 auto 16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <i className={`fa-solid ${icon}`} style={{ fontSize: '1.5rem', color: T.muted }} />
      </div>
      <p style={{ fontFamily: T.font, fontSize: '0.83rem', color: T.muted, margin: 0 }}>{message}</p>
    </div>
  );
}

/* ─── main component ────────────────────────────────────── */
export default function VendorProfile() {
  const { id }   = useParams();
  const { user } = useAuth();
  const isOwn    = !id || user?.id === id;

  const [profile,   setProfile]   = useState(null);
  const [products,  setProducts]  = useState([]);
  const [recipes,   setRecipes]   = useState([]);
  const [videos,    setVideos]    = useState([]);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(false);
  const [tab,       setTab]       = useState('products');
  const [loading,   setLoading]   = useState(true);
  const [editOpen,  setEditOpen]  = useState(false);

  const vendorId = id ?? user?.id;

  useEffect(() => {
    if (!vendorId) return;
    Promise.all([
      api.get(`/users/${vendorId}/profile`).catch(() => null),
      api.get(`/products?vendorId=${vendorId}&limit=12`).catch(() => null),
      api.get(`/recipes?authorId=${vendorId}&limit=12`).catch(() => null),
      api.get(`/videos?authorId=${vendorId}&limit=12`).catch(() => null),
      api.get(`/users/${vendorId}/followers/count`).catch(() => null),
    ]).then(([prof, prods, recs, vids, fols]) => {
      setProfile(prof?.data?.data ?? prof?.data ?? null);
      setProducts(prods?.data?.data ?? []);
      setRecipes(recs?.data?.data ?? []);
      setVideos(vids?.data?.data ?? []);
      setFollowers(fols?.data?.count ?? fols?.data ?? 0);
    }).finally(() => setLoading(false));
  }, [vendorId]);

  const handleFollow = async () => {
    try {
      if (following) {
        await api.delete(`/users/${vendorId}/follow`);
        setFollowers(f => Math.max(0, f - 1));
      } else {
        await api.post(`/users/${vendorId}/follow`);
        setFollowers(f => f + 1);
      }
      setFollowing(f => !f);
    } catch { toast.error('Could not update follow status'); }
  };

  const fmtFollowers = n => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k`;
    return String(n);
  };

  const displayName = profile?.display_name
    ?? [profile?.first_name, profile?.last_name].filter(Boolean).join(' ')
    ?? 'Vendor';

  if (loading) return (
    <PageLayout>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 300, gap: 14, color: T.muted, fontFamily: T.font }}>
        <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '1.8rem' }} />
        <span style={{ fontSize: '0.82rem' }}>Loading profile…</span>
      </div>
    </PageLayout>
  );

  return (
    <PageLayout>
      <style>{`
        .vp-card:hover { transform: translateY(-3px); box-shadow: 0 8px 28px rgba(0,0,0,0.10); border-color: var(--brand) !important; }
        .vp-tab-btn    { transition: all 0.15s; }
        .vp-btn        { transition: all 0.15s; }
        .vp-btn:hover  { opacity: 0.88; transform: translateY(-1px); }
      `}</style>

      {/* ── Edit modal ── */}
      {editOpen && (
        <EditProfileModal
          profile={profile}
          onClose={() => setEditOpen(false)}
          onSaved={updated => setProfile(updated)}
        />
      )}

      <div style={{ fontFamily: T.font, maxWidth: 1100, margin: '0 auto', padding: '0 0 48px' }}>

        {/* ── Banner ── */}
        <div style={{ background: 'linear-gradient(135deg, #2B1A0E 0%, #5C2E00 50%, #8B4513 100%)', height: 160, position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, opacity: 0.08, backgroundImage: `repeating-linear-gradient(45deg, #fff 0px, #fff 1px, transparent 1px, transparent 12px), repeating-linear-gradient(-45deg, #fff 0px, #fff 1px, transparent 1px, transparent 12px)` }} />
        </div>

        {/* ── Profile header card ── */}
        <div style={{ margin: '0 24px', background: '#fff', borderRadius: '0 0 18px 18px', border: `1.5px solid ${T.border}`, borderTop: 'none', padding: '0 28px 20px', position: 'relative' }}>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18 }}>
            {/* Avatar */}
            <div style={{ marginTop: -40, flexShrink: 0 }}>
              <Avatar url={profile?.avatar_url} name={displayName} size={84} />
            </div>

            {/* Name + bio */}
            <div style={{ flex: 1, paddingTop: 12, minWidth: 0 }}>
              <h1 style={{ margin: 0, fontFamily: T.font, fontWeight: 700, fontSize: '1.3rem', color: T.text, lineHeight: 1.2 }}>{displayName}</h1>
              {profile?.bio && (
                <p style={{ margin: '4px 0 0', fontFamily: T.font, fontSize: '0.78rem', color: T.muted, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                  {profile.bio}
                </p>
              )}
              {/* Location + website */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 6 }}>
                {[profile?.city, profile?.province, profile?.country].filter(Boolean).join(', ') && (
                  <span style={{ fontFamily: T.font, fontSize: '0.72rem', color: T.muted, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <i className="fa-solid fa-location-dot" style={{ fontSize: '0.65rem' }} />
                    {[profile?.city, profile?.province, profile?.country].filter(Boolean).join(', ')}
                  </span>
                )}
                {profile?.website_url && (
                  <a href={profile.website_url} target="_blank" rel="noreferrer" style={{ fontFamily: T.font, fontSize: '0.72rem', color: 'var(--brand)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <i className="fa-solid fa-globe" style={{ fontSize: '0.65rem' }} />
                    Website
                  </a>
                )}
                {/* Social icons */}
                {['instagram', 'twitter', 'facebook'].map(s => profile?.social_links?.[s] && (
                  <span key={s} style={{ fontFamily: T.font, fontSize: '0.72rem', color: T.muted, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <i className={`fa-brands fa-${s === 'twitter' ? 'x-twitter' : s}`} style={{ fontSize: '0.72rem' }} />
                    {profile.social_links[s]}
                  </span>
                ))}
              </div>
            </div>

            {/* Stats + actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, paddingTop: 12, flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <StatPill value={fmtFollowers(followers)} label="Followers" />
                <Divider />
                <StatPill value={products.length} label="Products" />
                <Divider />
                <StatPill value={recipes.length} label="Recipes" />
              </div>

              {/* Own profile: Edit + Add Product */}
              {isOwn && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="vp-btn"
                    onClick={() => setEditOpen(true)}
                    style={{ padding: '8px 18px', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', color: T.text, fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <i className="fa-solid fa-pen-to-square" style={{ fontSize: '0.72rem' }} />
                    Edit Profile
                  </button>
                  <Link to="/vendor/products/new" className="vp-btn"
                    style={{ textDecoration: 'none', padding: '8px 18px', borderRadius: 9, border: 'none', background: 'var(--brand)', color: '#fff', fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, boxShadow: '0 2px 10px rgba(0,0,0,0.14)' }}>
                    <i className="fa-solid fa-plus" style={{ fontSize: '0.72rem' }} />
                    Add Product
                  </Link>
                </div>
              )}

              {/* Other vendor: Follow + Shop */}
              {!isOwn && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="vp-btn" onClick={handleFollow}
                    style={{ padding: '8px 20px', borderRadius: 9, border: `1.5px solid ${following ? T.border : 'var(--brand)'}`, background: following ? '#fff' : 'var(--brand)', color: following ? T.text : '#fff', fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>
                    {following ? 'Following' : 'Follow'}
                  </button>
                  <Link to={`/vendor/${vendorId}/store`} className="vp-btn"
                    style={{ textDecoration: 'none', padding: '8px 20px', borderRadius: 9, border: 'none', background: T.green, color: '#fff', fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, boxShadow: '0 2px 10px rgba(27,107,69,0.22)' }}>
                    <i className="fa-solid fa-store" style={{ fontSize: '0.72rem' }} />
                    Shop Store
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* ── Tab bar ── */}
          <div style={{ display: 'flex', gap: 0, marginTop: 20, borderBottom: `2px solid ${T.border}` }}>
            {TABS.map(t => {
              const counts = { products: products.length, recipes: recipes.length, videos: videos.length };
              const active = tab === t.key;
              return (
                <button key={t.key} className="vp-tab-btn" onClick={() => setTab(t.key)}
                  style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 20px', background: 'none', border: 'none', borderBottom: `2.5px solid ${active ? 'var(--brand)' : 'transparent'}`, marginBottom: -2, color: active ? 'var(--brand)' : T.muted, fontFamily: T.font, fontSize: '0.82rem', fontWeight: active ? 700 : 500, cursor: 'pointer' }}>
                  <i className={`fa-solid ${t.icon}`} style={{ fontSize: '0.72rem' }} />
                  {t.label}
                  <span style={{ padding: '1px 8px', borderRadius: 99, background: active ? 'var(--brand)' : T.sand, color: active ? '#fff' : T.muted, fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700 }}>
                    {counts[t.key]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Content grid ── */}
        <div style={{ padding: '24px 24px 0' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 }}>
            {tab === 'products' && (products.length === 0 ? <Empty icon="fa-bag-shopping" message="No products listed yet." /> : products.map(p => <ProductCard key={p.id} product={p} />))}
            {tab === 'recipes'  && (recipes.length  === 0 ? <Empty icon="fa-bowl-food"    message="No recipes shared yet."  /> : recipes.map(r  => <RecipeCard  key={r.id} recipe={r}   />))}
            {tab === 'videos'   && (videos.length   === 0 ? <Empty icon="fa-circle-play"  message="No videos uploaded yet." /> : videos.map(v   => <VideoCard   key={v.id} video={v}    />))}
          </div>
        </div>
      </div>
    </PageLayout>
  );
}