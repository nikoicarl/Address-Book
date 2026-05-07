import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import PageLayout from '../../components/common/PageLayout';
import { toast } from 'react-toastify';
import { T } from '../../styles/designTokens';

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

/* ─── Field atoms ───────────────────────────────────────── */
function FieldLabel({ children, required }) {
  return (
    <label style={{ display: 'block', fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, color: T.text, marginBottom: 5, letterSpacing: '0.01em' }}>
      {children}{required && <span style={{ color: T.red, marginLeft: 3 }}>*</span>}
    </label>
  );
}

function Field({ label, required, children }) {
  return (
    <div>
      <FieldLabel required={required}>{label}</FieldLabel>
      {children}
    </div>
  );
}

function EditInput({ value, onChange, placeholder, type = 'text', maxLength, disabled }) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      type={type} value={value} onChange={onChange} placeholder={placeholder}
      maxLength={maxLength} disabled={disabled}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{
        width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 9,
        fontFamily: T.font, fontSize: '0.82rem', color: T.text,
        border: `1.5px solid ${focused ? T.brand : T.border}`,
        background: disabled ? T.cream : '#fff',
        outline: 'none', transition: 'border-color 0.15s',
        opacity: disabled ? 0.6 : 1,
      }}
    />
  );
}

function EditSelect({ value, onChange, children }) {
  const [focused, setFocused] = useState(false);
  return (
    <select
      value={value} onChange={onChange}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{
        width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 9,
        fontFamily: T.font, fontSize: '0.82rem', color: T.text,
        border: `1.5px solid ${focused ? T.brand : T.border}`,
        background: '#fff', outline: 'none', transition: 'border-color 0.15s',
        appearance: 'none', cursor: 'pointer',
      }}
    >
      {children}
    </select>
  );
}

/* ─── Empty state ───────────────────────────────────────── */
function EmptyState({ onAdd }) {
  return (
    <div style={{ textAlign: 'center', padding: '56px 24px', background: '#fff', borderRadius: 16, border: `1.5px solid ${T.border}` }}>
      <div style={{ width: 64, height: 64, borderRadius: 18, background: T.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
        <i className="fa-solid fa-location-dot" style={{ fontSize: '1.5rem', color: T.muted, opacity: 0.5 }} />
      </div>
      <p style={{ margin: '0 0 4px', fontFamily: T.font, fontSize: '0.9rem', fontWeight: 700, color: T.text }}>No addresses yet</p>
      <p style={{ margin: '0 0 20px', fontFamily: T.font, fontSize: '0.78rem', color: T.muted }}>Add a delivery address to speed up checkout</p>
      <button
        onClick={onAdd}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '9px 20px', borderRadius: 9, border: 'none', background: T.brand, color: '#fff', fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
      >
        <i className="fa-solid fa-plus" style={{ fontSize: '0.7rem' }} />
        Add First Address
      </button>
    </div>
  );
}

/* ─── Skeleton card ─────────────────────────────────────── */
function SkeletonCard() {
  return (
    <div style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}`, padding: '18px 20px' }}>
      {[80, 60, 50, 40].map((w, i) => (
        <div key={i} style={{ height: 13, width: `${w}%`, borderRadius: 4, background: T.sand, marginBottom: i < 3 ? 10 : 0 }} />
      ))}
    </div>
  );
}

/* ─── Address card ──────────────────────────────────────── */
function AddressCard({ address, onEdit, onDelete, onSetDefault, settingDefault, deleting }) {
  const isDefault = address.is_default;
  const lines = [
    address.address_line1,
    address.address_line2,
    [address.city, address.province, address.postal_code].filter(Boolean).join(', '),
    address.country,
  ].filter(Boolean);

  return (
    <div style={{
      background: '#fff', borderRadius: 14,
      border: `1.5px solid ${isDefault ? T.brand : T.border}`,
      padding: '18px 20px', position: 'relative',
      boxShadow: isDefault ? `0 0 0 3px ${T.greenBg}` : 'none',
      transition: 'box-shadow 0.2s, border-color 0.2s',
    }}>
      {/* Default badge */}
      {isDefault && (
        <span style={{
          position: 'absolute', top: 14, right: 14,
          display: 'inline-flex', alignItems: 'center', gap: 4,
          padding: '3px 9px', borderRadius: 99,
          background: T.greenBg, color: T.green,
          fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700,
        }}>
          <i className="fa-solid fa-circle-check" style={{ fontSize: '0.6rem' }} />
          Default
        </span>
      )}

      {/* Label */}
      {address.label && (
        <p style={{ margin: '0 0 8px', fontFamily: T.font, fontSize: '0.68rem', fontWeight: 700, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.09em' }}>
          <i className={`fa-solid fa-${address.label === 'home' ? 'house' : address.label === 'work' ? 'briefcase' : 'location-dot'}`} style={{ marginRight: 5 }} />
          {address.label}
        </p>
      )}

      {/* Recipient */}
      <p style={{ margin: '0 0 6px', fontFamily: T.font, fontSize: '0.88rem', fontWeight: 700, color: T.text }}>
        {[address.first_name, address.last_name].filter(Boolean).join(' ') || '—'}
      </p>

      {/* Address lines */}
      <div style={{ fontFamily: T.font, fontSize: '0.78rem', color: T.muted, lineHeight: 1.7, marginBottom: 6 }}>
        {lines.map((l, i) => <p key={i} style={{ margin: 0 }}>{l}</p>)}
      </div>

      {/* Phone */}
      {address.phone && (
        <p style={{ margin: '0 0 14px', fontFamily: T.font, fontSize: '0.74rem', color: T.muted }}>
          <i className="fa-solid fa-phone" style={{ marginRight: 5, fontSize: '0.65rem' }} />
          {address.phone}
        </p>
      )}
      {!address.phone && <div style={{ marginBottom: 14 }} />}

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          onClick={() => onEdit(address)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, color: T.text, cursor: 'pointer' }}
          onMouseEnter={e => e.currentTarget.style.background = T.cream}
          onMouseLeave={e => e.currentTarget.style.background = '#fff'}
        >
          <i className="fa-solid fa-pen" style={{ fontSize: '0.6rem', color: T.brand }} />
          Edit
        </button>

        {!isDefault && (
          <button
            onClick={() => onSetDefault(address.id)}
            disabled={settingDefault}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, color: T.text, cursor: settingDefault ? 'not-allowed' : 'pointer', opacity: settingDefault ? 0.6 : 1 }}
            onMouseEnter={e => !settingDefault && (e.currentTarget.style.background = T.cream)}
            onMouseLeave={e => e.currentTarget.style.background = '#fff'}
          >
            {settingDefault
              ? <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '0.6rem' }} />
              : <i className="fa-solid fa-circle-check" style={{ fontSize: '0.6rem', color: T.green }} />}
            Set Default
          </button>
        )}

        <button
          onClick={() => onDelete(address.id)}
          disabled={deleting}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, border: `1.5px solid ${T.redBg}`, background: T.redBg, fontFamily: T.font, fontSize: '0.72rem', fontWeight: 600, color: T.red, cursor: deleting ? 'not-allowed' : 'pointer', opacity: deleting ? 0.6 : 1, marginLeft: 'auto' }}
          onMouseEnter={e => !deleting && (e.currentTarget.style.opacity = '0.8')}
          onMouseLeave={e => e.currentTarget.style.opacity = deleting ? '0.6' : '1'}
        >
          {deleting
            ? <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '0.6rem' }} />
            : <i className="fa-solid fa-trash" style={{ fontSize: '0.6rem' }} />}
          Delete
        </button>
      </div>
    </div>
  );
}

/* ─── Address Form Modal ────────────────────────────────── */
const EMPTY_FORM = {
  label: 'home',
  first_name: '', last_name: '',
  phone: '',
  address_line1: '', address_line2: '',
  city: '', province: '', postal_code: '', country: 'Canada',
  is_default: false,
};

function AddressModal({ address, onClose, onSaved }) {
  const isEdit = !!address?.id;
  const [form, setForm] = useState(isEdit ? {
    label:         address.label         ?? 'home',
    first_name:    address.first_name    ?? '',
    last_name:     address.last_name     ?? '',
    phone:         address.phone         ?? '',
    address_line1: address.address_line1 ?? '',
    address_line2: address.address_line2 ?? '',
    city:          address.city          ?? '',
    province:      address.province      ?? '',
    postal_code:   address.postal_code   ?? '',
    country:       address.country       ?? 'Canada',
    is_default:    address.is_default    ?? false,
  } : { ...EMPTY_FORM });

  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  /* Lock scroll + Escape */
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const handler = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handler);
    };
  }, [onClose]);

  const handleSave = async () => {
    if (!form.address_line1.trim()) { toast.error('Street address is required'); return; }
    if (!form.city.trim())          { toast.error('City is required'); return; }
    if (!form.country.trim())       { toast.error('Country is required'); return; }

    setSaving(true);
    try {
      const payload = {
        label:         form.label         || undefined,
        first_name:    form.first_name.trim()    || undefined,
        last_name:     form.last_name.trim()     || undefined,
        phone:         form.phone.trim()         || undefined,
        address_line1: form.address_line1.trim(),
        address_line2: form.address_line2.trim() || undefined,
        city:          form.city.trim(),
        province:      form.province.trim()      || undefined,
        postal_code:   form.postal_code.trim()   || undefined,
        country:       form.country.trim(),
        is_default:    form.is_default,
      };

      let res;
      if (isEdit) {
        res = await api.patch(`/users/me/addresses/${address.id}`, payload);
      } else {
        res = await api.post('/users/me/addresses', payload);
      }
      toast.success(isEdit ? 'Address updated!' : 'Address added!');
      onSaved(res.data?.data ?? res.data);
      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.message ?? 'Failed to save address');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(28,20,16,0.45)', backdropFilter: 'blur(4px)' }} />

      <div style={{ position: 'relative', width: '100%', maxWidth: 560, maxHeight: '92vh', overflowY: 'auto', background: '#fff', borderRadius: 20, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: `1px solid ${T.border}`, position: 'sticky', top: 0, background: '#fff', zIndex: 1, borderRadius: '20px 20px 0 0' }}>
          <div>
            <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.muted }}>Delivery Addresses</p>
            <h2 style={{ margin: '2px 0 0', fontFamily: T.font, fontWeight: 700, fontSize: '1.1rem', color: T.text }}>
              {isEdit ? 'Edit Address' : 'Add New Address'}
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{ width: 34, height: 34, borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', color: T.muted, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem' }}
            onMouseEnter={e => e.currentTarget.style.background = T.cream}
            onMouseLeave={e => e.currentTarget.style.background = '#fff'}
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* Label */}
          <Field label="Address Type">
            <div style={{ display: 'flex', gap: 8 }}>
              {['home', 'work', 'other'].map(l => (
                <button
                  key={l}
                  onClick={() => set('label', l)}
                  style={{
                    flex: 1, padding: '8px 0', borderRadius: 9, cursor: 'pointer',
                    border: `1.5px solid ${form.label === l ? T.brand : T.border}`,
                    background: form.label === l ? T.greenBg : '#fff',
                    color: form.label === l ? T.green : T.muted,
                    fontFamily: T.font, fontSize: '0.76rem', fontWeight: 600,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    transition: 'all 0.15s',
                  }}
                >
                  <i className={`fa-solid fa-${l === 'home' ? 'house' : l === 'work' ? 'briefcase' : 'location-dot'}`} style={{ fontSize: '0.7rem' }} />
                  {l.charAt(0).toUpperCase() + l.slice(1)}
                </button>
              ))}
            </div>
          </Field>

          {/* Name */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="First Name">
              <EditInput value={form.first_name} onChange={e => set('first_name', e.target.value)} placeholder="Jane" />
            </Field>
            <Field label="Last Name">
              <EditInput value={form.last_name} onChange={e => set('last_name', e.target.value)} placeholder="Doe" />
            </Field>
          </div>

          {/* Phone */}
          <Field label="Phone">
            <EditInput value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+1 (555) 000-0000" type="tel" />
          </Field>

          {/* Street */}
          <Field label="Street Address" required>
            <EditInput value={form.address_line1} onChange={e => set('address_line1', e.target.value)} placeholder="123 Main St" />
          </Field>

          {/* Apt / Suite */}
          <Field label="Apt, Suite, Unit (optional)">
            <EditInput value={form.address_line2} onChange={e => set('address_line2', e.target.value)} placeholder="Apt 4B" />
          </Field>

          {/* City + Province */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="City" required>
              <EditInput value={form.city} onChange={e => set('city', e.target.value)} placeholder="North Bay" />
            </Field>
            <Field label="Province / State">
              <EditInput value={form.province} onChange={e => set('province', e.target.value)} placeholder="Ontario" />
            </Field>
          </div>

          {/* Postal + Country */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Postal / ZIP Code">
              <EditInput value={form.postal_code} onChange={e => set('postal_code', e.target.value)} placeholder="P1B 2E3" />
            </Field>
            <Field label="Country" required>
              <EditInput value={form.country} onChange={e => set('country', e.target.value)} placeholder="Canada" />
            </Field>
          </div>

          {/* Set as default */}
          <button
            onClick={() => set('is_default', !form.is_default)}
            style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
              borderRadius: 10, border: `1.5px solid ${form.is_default ? T.brand : T.border}`,
              background: form.is_default ? T.greenBg : '#fff',
              cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
            }}
          >
            <div style={{
              width: 20, height: 20, borderRadius: 6, flexShrink: 0,
              border: `2px solid ${form.is_default ? T.brand : T.border}`,
              background: form.is_default ? T.brand : '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.15s',
            }}>
              {form.is_default && <i className="fa-solid fa-check" style={{ fontSize: '0.55rem', color: '#fff' }} />}
            </div>
            <div>
              <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, color: form.is_default ? T.green : T.text }}>Set as default address</p>
              <p style={{ margin: '1px 0 0', fontFamily: T.font, fontSize: '0.68rem', color: T.muted }}>Used automatically at checkout</p>
            </div>
          </button>

        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '16px 24px 20px', borderTop: `1px solid ${T.border}`, position: 'sticky', bottom: 0, background: '#fff', borderRadius: '0 0 20px 20px' }}>
          <button
            onClick={onClose}
            style={{ padding: '9px 20px', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 600, color: T.text, cursor: 'pointer' }}
            onMouseEnter={e => e.currentTarget.style.background = T.cream}
            onMouseLeave={e => e.currentTarget.style.background = '#fff'}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            style={{ padding: '9px 24px', borderRadius: 9, border: 'none', background: saving ? T.muted : T.brand, color: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 140, justifyContent: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.14)' }}
          >
            {saving
              ? <><i className="fa-solid fa-spinner fa-spin" /> Saving…</>
              : <><i className="fa-solid fa-floppy-disk" /> {isEdit ? 'Save Changes' : 'Add Address'}</>}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Delete confirm modal ──────────────────────────────── */
function DeleteConfirmModal({ onConfirm, onCancel, loading }) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const handler = e => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', handler);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handler);
    };
  }, [onCancel]);

  return (
    <div
      onClick={e => e.target === e.currentTarget && onCancel()}
      style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(28,20,16,0.5)', backdropFilter: 'blur(4px)' }} />
      <div style={{ position: 'relative', width: '100%', maxWidth: 380, background: '#fff', borderRadius: 18, boxShadow: '0 20px 60px rgba(0,0,0,0.22)', padding: '28px 24px 24px' }}>
        <div style={{ width: 48, height: 48, borderRadius: 14, background: T.redBg, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <i className="fa-solid fa-trash" style={{ fontSize: '1.1rem', color: T.red }} />
        </div>
        <h3 style={{ margin: '0 0 8px', fontFamily: T.font, fontSize: '1rem', fontWeight: 700, color: T.text, textAlign: 'center' }}>Delete Address?</h3>
        <p style={{ margin: '0 0 24px', fontFamily: T.font, fontSize: '0.78rem', color: T.muted, textAlign: 'center', lineHeight: 1.6 }}>
          This address will be permanently removed. This can't be undone.
        </p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={onCancel}
            style={{ flex: 1, padding: '10px 0', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 600, color: T.text, cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            style={{ flex: 1, padding: '10px 0', borderRadius: 9, border: 'none', background: T.red, color: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: loading ? 0.7 : 1 }}
          >
            {loading ? <><i className="fa-solid fa-spinner fa-spin" /> Deleting…</> : 'Yes, Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════════════════════ */
export default function AddressesPage() {
  const { isMobile, isTablet, isDesktop } = useBreakpoint();

  const [addresses,     setAddresses]     = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [modalOpen,     setModalOpen]     = useState(false);
  const [editAddress,   setEditAddress]   = useState(null);   // null = add, object = edit
  const [deleteTarget,  setDeleteTarget]  = useState(null);   // id to delete
  const [deletingId,    setDeletingId]    = useState(null);
  const [settingDefault, setSettingDefault] = useState(null); // id being set

  useEffect(() => {
    api.get('/users/me/addresses')
      .then(r => setAddresses(r.data?.data ?? r.data ?? []))
      .catch(() => toast.error('Could not load addresses'))
      .finally(() => setLoading(false));
  }, []);

  const openAdd  = useCallback(() => { setEditAddress(null); setModalOpen(true); }, []);
  const openEdit = useCallback((addr) => { setEditAddress(addr); setModalOpen(true); }, []);
  const closeModal = useCallback(() => { setModalOpen(false); setEditAddress(null); }, []);

  const handleSaved = useCallback((saved) => {
    setAddresses(prev => {
      const idx = prev.findIndex(a => a.id === saved.id);
      let next = idx >= 0
        ? prev.map(a => a.id === saved.id ? saved : a)
        : [...prev, saved];
      // If newly saved is default, clear default on others
      if (saved.is_default) next = next.map(a => a.id === saved.id ? a : { ...a, is_default: false });
      return next;
    });
  }, []);

  const handleSetDefault = useCallback(async (id) => {
    setSettingDefault(id);
    try {
      const res = await api.patch(`/users/me/addresses/${id}`, { is_default: true });
      const updated = res.data?.data ?? res.data;
      setAddresses(prev => prev.map(a => ({ ...a, is_default: a.id === id })));
      toast.success('Default address updated');
    } catch {
      toast.error('Could not update default address');
    } finally {
      setSettingDefault(null);
    }
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget);
    try {
      await api.delete(`/users/me/addresses/${deleteTarget}`);
      setAddresses(prev => prev.filter(a => a.id !== deleteTarget));
      toast.success('Address deleted');
    } catch {
      toast.error('Could not delete address');
    } finally {
      setDeletingId(null);
      setDeleteTarget(null);
    }
  }, [deleteTarget]);

  /* ── layout values ── */
  const pad      = isMobile ? '16px' : isTablet ? '20px 24px' : '28px 32px';
  const gridCols = isMobile ? '1fr' : isTablet ? '1fr 1fr' : isDesktop ? 'repeat(3, 1fr)' : '1fr 1fr';

  return (
    <PageLayout>
      {/* Modals */}
      {modalOpen && (
        <AddressModal
          address={editAddress}
          onClose={closeModal}
          onSaved={handleSaved}
        />
      )}
      {deleteTarget && (
        <DeleteConfirmModal
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
          loading={!!deletingId}
        />
      )}

      <div style={{ padding: pad, maxWidth: 1100, margin: '0 auto', fontFamily: T.font }}>

        {/* ── Page header ── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: isMobile ? 16 : 24, flexWrap: 'wrap' }}>
          <div>
            {/* Breadcrumb */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Link
                to="/account"
                style={{ fontFamily: T.font, fontSize: '0.72rem', color: T.muted, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onMouseEnter={e => e.currentTarget.style.color = T.brand}
                onMouseLeave={e => e.currentTarget.style.color = T.muted}
              >
                <i className="fa-solid fa-house" style={{ fontSize: '0.62rem' }} />
                My Account
              </Link>
              <i className="fa-solid fa-chevron-right" style={{ fontSize: '0.55rem', color: T.muted }} />
              <span style={{ fontFamily: T.font, fontSize: '0.72rem', color: T.text, fontWeight: 600 }}>Addresses</span>
            </div>
            <p style={{ margin: '0 0 2px', fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.muted }}>My Account</p>
            <h1 style={{ margin: 0, fontSize: isMobile ? '1.25rem' : '1.55rem', fontWeight: 700, color: T.text }}>
              Delivery Addresses
            </h1>
          </div>

          {addresses.length > 0 && (
            <button
              onClick={openAdd}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: isMobile ? '7px 14px' : '9px 20px', borderRadius: 9, border: 'none', background: T.brand, color: '#fff', fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', flexShrink: 0, boxShadow: '0 2px 10px rgba(0,0,0,0.12)' }}
            >
              <i className="fa-solid fa-plus" style={{ fontSize: '0.7rem' }} />
              {isMobile ? 'Add' : 'Add Address'}
            </button>
          )}
        </div>

        {/* ── Info banner ── */}
        {!loading && addresses.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 16px', background: T.yellowBg, border: `1px solid #fde68a`, borderRadius: 10, marginBottom: 20 }}>
            <i className="fa-solid fa-circle-info" style={{ color: T.yellow, marginTop: 1, flexShrink: 0 }} />
            <p style={{ margin: 0, fontFamily: T.font, fontSize: '0.76rem', color: T.yellow, lineHeight: 1.5 }}>
              Your <strong>default address</strong> is pre-selected at checkout. You can change it any time.
            </p>
          </div>
        )}

        {/* ── Content ── */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: gridCols, gap: 16 }}>
            {[1, 2, 3].map(i => <SkeletonCard key={i} />)}
          </div>
        ) : addresses.length === 0 ? (
          <EmptyState onAdd={openAdd} />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: gridCols, gap: 16 }}>
            {addresses.map(addr => (
              <AddressCard
                key={addr.id}
                address={addr}
                onEdit={openEdit}
                onDelete={id => setDeleteTarget(id)}
                onSetDefault={handleSetDefault}
                settingDefault={settingDefault === addr.id}
                deleting={deletingId === addr.id}
              />
            ))}
          </div>
        )}

        {/* ── Footer tip ── */}
        {!loading && addresses.length > 0 && (
          <p style={{ margin: '24px 0 0', fontFamily: T.font, fontSize: '0.72rem', color: T.muted, textAlign: 'center' }}>
            <i className="fa-solid fa-lock" style={{ marginRight: 5 }} />
            Your addresses are stored securely and only used for order delivery.
          </p>
        )}
      </div>
    </PageLayout>
  );
}