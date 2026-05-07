import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { toast } from 'react-toastify';
import VendorLayout from '../../components/common/VendorLayout';
import { T } from '../../styles/designTokens';

const STEPS = [
  { label: 'Basic Info', icon: 'fa-tag',         short: 'Info'     },
  { label: 'Pricing',    icon: 'fa-dollar-sign',  short: 'Price'    },
  { label: 'Inventory',  icon: 'fa-warehouse',    short: 'Stock'    },
  { label: 'Visibility', icon: 'fa-sliders',      short: 'Settings' },
];

const FALLBACK_CURRENCIES = [
  { code: 'CAD', name: 'Canadian Dollar',      symbol: '$'  },
  { code: 'USD', name: 'US Dollar',            symbol: '$'  },
  { code: 'EUR', name: 'Euro',                 symbol: '€'  },
  { code: 'GBP', name: 'Pound Sterling',       symbol: '£'  },
  { code: 'NGN', name: 'Nigerian Naira',       symbol: '₦'  },
  { code: 'GHS', name: 'Ghanaian Cedi',        symbol: 'GH₵'},
  { code: 'KES', name: 'Kenyan Shilling',      symbol: 'KSh'},
  { code: 'ZAR', name: 'South African Rand',   symbol: 'R'  },
];

const DEFAULT = {
  name: '', category_id: '', sku: '', short_desc: '', description: '',
  base_price: '', sale_price: '', currency: 'CAD', unit: '', weight_grams: '',
  quantity_available: '', low_stock_threshold: 5, tags: '',
  is_active: true, is_featured: false, requires_shipping: true, is_digital: false, image_url: '',
};

/* ─── ImageUploader ─────────────────────────────────────── */
function ImageUploader({ value, onChange }) {
  const [dragging,   setDragging]   = useState(false);
  const [uploading,  setUploading]  = useState(false);
  const [progress,   setProgress]   = useState(0);
  const [urlMode,    setUrlMode]    = useState(false);
  const [urlInput,   setUrlInput]   = useState('');
  const [urlOk,      setUrlOk]      = useState(false);
  const [previewSrc, setPreviewSrc] = useState(value || '');
  const fileRef = useRef();

  useEffect(() => {
    if (value && value !== previewSrc) {
      setPreviewSrc(value);
      setUrlInput(value);
      setUrlOk(true);
    }
  }, [value]); // eslint-disable-line

  const uploadFile = useCallback(async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Only image files are supported'); return; }
    if (file.size > 5 * 1024 * 1024)    { toast.error('Image must be under 5 MB'); return; }
    const localUrl = URL.createObjectURL(file);
    setPreviewSrc(localUrl);
    setUploading(true);
    setProgress(10);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const tick = setInterval(() => setProgress(p => Math.min(p + 15, 85)), 300);
      const res  = await api.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      clearInterval(tick);
      setProgress(100);
      const uploadedUrl = res.data?.url ?? res.data?.data?.url ?? localUrl;
      setPreviewSrc(uploadedUrl);
      onChange(uploadedUrl);
      toast.success('Image uploaded!');
    } catch {
      toast.warn('Upload endpoint unavailable — image preview only. Paste a URL to persist.');
      onChange(localUrl);
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 600);
    }
  }, [onChange]);

  const handleDrop      = useCallback((e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files?.[0]; if (f) uploadFile(f); }, [uploadFile]);
  const handleDragOver  = (e) => { e.preventDefault(); setDragging(true); };
  const handleDragLeave = () => setDragging(false);
  const handleUrlApply  = () => { setPreviewSrc(urlInput); onChange(urlInput); setUrlOk(false); };
  const handleRemove    = () => { setPreviewSrc(''); setUrlInput(''); setUrlOk(false); onChange(''); };

  const overlayBtn = {
    display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 7,
    background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)',
    border: 'none', color: '#fff', fontFamily: T.font, fontSize: '0.7rem', fontWeight: 600, cursor: 'pointer',
  };

  if (previewSrc && !urlMode) return (
    <div style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', border: `2px solid ${T.border}`, background: T.sand }}>
      <img src={previewSrc} alt="Product"
        onLoad={() => setUrlOk(true)}
        onError={() => { setUrlOk(false); setPreviewSrc(''); toast.error('Could not load image'); }}
        style={{ width: '100%', maxHeight: 240, objectFit: 'cover', display: 'block' }}
      />
      {uploading && (
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 4, background: 'rgba(255,255,255,0.3)' }}>
          <div style={{ height: '100%', background: T.brandHex, width: `${progress}%`, transition: 'width 0.25s ease', borderRadius: 2 }} />
        </div>
      )}
      <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        <button onClick={() => fileRef.current?.click()} style={overlayBtn}>
          <i className="fa-solid fa-arrow-up-from-bracket" style={{ fontSize: '0.7rem' }} /> Replace
        </button>
        <button onClick={() => setUrlMode(true)} style={overlayBtn}>
          <i className="fa-solid fa-link" style={{ fontSize: '0.7rem' }} />
        </button>
        <button onClick={handleRemove} style={{ ...overlayBtn, background: 'rgba(185,28,28,0.8)' }}>
          <i className="fa-solid fa-xmark" style={{ fontSize: '0.7rem' }} />
        </button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { uploadFile(e.target.files[0]); e.target.value = ''; }} />
      {urlOk && (
        <div style={{ position: 'absolute', bottom: 10, left: 10, display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 99, background: 'rgba(27,107,69,0.85)', backdropFilter: 'blur(4px)' }}>
          <i className="fa-solid fa-circle-check" style={{ color: '#fff', fontSize: '0.65rem' }} />
          <span style={{ fontFamily: T.font, fontSize: '0.68rem', fontWeight: 600, color: '#fff' }}>Ready</span>
        </div>
      )}
    </div>
  );

  if (urlMode) return (
    <div style={{ borderRadius: 14, border: `2px solid ${T.border}`, background: '#fff', padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <i className="fa-solid fa-link" style={{ color: T.muted, fontSize: '0.8rem' }} />
        <span style={{ fontFamily: T.font, fontWeight: 600, fontSize: '0.82rem', color: T.text }}>Paste image URL</span>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input autoFocus value={urlInput} onChange={e => { setUrlInput(e.target.value); setUrlOk(false); }}
          placeholder="https://cdn.example.com/product.jpg"
          style={{ flex: 1, minWidth: 0, padding: '9px 12px', borderRadius: 9, border: `1.5px solid ${T.border}`, fontFamily: T.font, fontSize: '0.82rem', outline: 'none', color: T.text, boxSizing: 'border-box' }} />
        <button onClick={handleUrlApply} disabled={!urlInput.trim()}
          style={{ padding: '9px 16px', borderRadius: 9, border: 'none', background: T.brandHex, color: '#fff', fontFamily: T.font, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', opacity: urlInput.trim() ? 1 : 0.5, whiteSpace: 'nowrap' }}>
          Apply
        </button>
      </div>
      <button onClick={() => setUrlMode(false)}
        style={{ marginTop: 12, background: 'none', border: 'none', fontFamily: T.font, fontSize: '0.75rem', color: T.muted, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}>
        ← Back to upload
      </button>
    </div>
  );

  return (
    <div onDrop={handleDrop} onDragOver={handleDragOver} onDragLeave={handleDragLeave}
      onClick={() => !uploading && fileRef.current?.click()}
      style={{ borderRadius: 14, border: `2px dashed ${dragging ? T.brandHex : T.border}`, background: dragging ? 'rgba(0,0,0,0.03)' : T.cream, padding: '32px 20px', textAlign: 'center', cursor: uploading ? 'not-allowed' : 'pointer', transition: 'all 0.18s', position: 'relative' }}>
      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { uploadFile(e.target.files[0]); e.target.value = ''; }} />
      {uploading ? (
        <>
          <div style={{ width: 52, height: 52, borderRadius: '50%', background: T.brandHex, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ color: '#fff', fontSize: '1.2rem' }} />
          </div>
          <p style={{ margin: '0 0 12px', fontFamily: T.font, fontWeight: 600, fontSize: '0.85rem', color: T.text }}>Uploading…</p>
          <div style={{ width: '60%', height: 4, borderRadius: 2, background: T.border, margin: '0 auto' }}>
            <div style={{ height: '100%', borderRadius: 2, background: T.brandHex, width: `${progress}%`, transition: 'width 0.25s ease' }} />
          </div>
          <p style={{ margin: '8px 0 0', fontFamily: T.font, fontSize: '0.72rem', color: T.muted }}>{progress}%</p>
        </>
      ) : (
        <>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: dragging ? T.brandHex : T.sand, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', transition: 'background 0.18s' }}>
            <i className="fa-solid fa-cloud-arrow-up" style={{ fontSize: '1.3rem', color: dragging ? '#fff' : T.muted, transition: 'color 0.18s' }} />
          </div>
          <p style={{ margin: '0 0 4px', fontFamily: T.font, fontWeight: 700, fontSize: '0.85rem', color: T.text }}>
            {dragging ? 'Drop to upload' : 'Drag & drop or click to upload'}
          </p>
          <p style={{ margin: '0 0 14px', fontFamily: T.font, fontSize: '0.7rem', color: T.muted }}>JPG, PNG, WEBP — max 5 MB</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center' }}>
            <span style={{ fontFamily: T.font, fontSize: '0.7rem', color: T.muted }}>or</span>
            <button onClick={e => { e.stopPropagation(); setUrlMode(true); }}
              style={{ padding: '5px 12px', borderRadius: 99, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.7rem', fontWeight: 600, color: T.muted, cursor: 'pointer' }}>
              <i className="fa-solid fa-link" style={{ marginRight: 5, fontSize: '0.63rem' }} />Paste URL
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ─── atoms ─────────────────────────────────────────────── */
function Label({ children, required }) {
  return (
    <label style={{ display: 'block', fontFamily: T.font, fontSize: '0.75rem', fontWeight: 600, color: T.text, marginBottom: 6, letterSpacing: '0.01em' }}>
      {children}{required && <span style={{ color: '#e53935', marginLeft: 3 }}>*</span>}
    </label>
  );
}

function Input({ error, style, ...rest }) {
  const [focused, setFocused] = useState(false);
  return (
    <input {...rest}
      onFocus={e => { setFocused(true); rest.onFocus?.(e); }}
      onBlur={e => { setFocused(false); rest.onBlur?.(e); }}
      style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 9, fontFamily: T.font, fontSize: '0.83rem', color: T.text, border: `1.5px solid ${error ? '#fca5a5' : focused ? T.brandHex : T.border}`, background: error ? '#FFF5F5' : '#fff', outline: 'none', transition: 'border-color 0.15s', ...style }}
    />
  );
}

function Textarea({ error, ...rest }) {
  const [focused, setFocused] = useState(false);
  return (
    <textarea {...rest}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 9, fontFamily: T.font, fontSize: '0.83rem', color: T.text, border: `1.5px solid ${error ? '#fca5a5' : focused ? T.brandHex : T.border}`, background: error ? '#FFF5F5' : '#fff', outline: 'none', resize: 'vertical', transition: 'border-color 0.15s', lineHeight: 1.6 }}
    />
  );
}

function Sel({ children, error, ...rest }) {
  const [focused, setFocused] = useState(false);
  return (
    <select {...rest}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 9, fontFamily: T.font, fontSize: '0.83rem', color: T.text, border: `1.5px solid ${error ? '#fca5a5' : focused ? T.brandHex : T.border}`, background: '#fff', outline: 'none', appearance: 'none', cursor: 'pointer', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23A89A8A' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', paddingRight: 32, transition: 'border-color 0.15s' }}>
      {children}
    </select>
  );
}

function Field({ label, required, error, children, hint }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <Label required={required}>{label}</Label>
      {children}
      {hint  && !error && <p style={{ margin: '5px 0 0', fontFamily: T.font, fontSize: '0.7rem', color: T.muted }}>{hint}</p>}
      {error &&           <p style={{ margin: '5px 0 0', fontFamily: T.font, fontSize: '0.7rem', color: '#e53935' }}><i className="fa-solid fa-circle-exclamation" style={{ marginRight: 4 }} />{error}</p>}
    </div>
  );
}

function PrefixInput({ prefix, error, ...rest }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontFamily: T.font, fontSize: '0.83rem', color: T.muted, userSelect: 'none', pointerEvents: 'none' }}>{prefix}</span>
      <input {...rest}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px 10px 24px', borderRadius: 9, fontFamily: T.font, fontSize: '0.83rem', color: T.text, border: `1.5px solid ${error ? '#fca5a5' : focused ? T.brandHex : T.border}`, background: error ? '#FFF5F5' : '#fff', outline: 'none', transition: 'border-color 0.15s' }}
      />
    </div>
  );
}

function Toggle({ checked, onChange, label, sub, icon }) {
  return (
    <div onClick={onChange}
      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 11, border: `1.5px solid ${checked ? T.brandHex : T.border}`, background: checked ? 'rgba(0,0,0,0.02)' : '#fff', cursor: 'pointer', transition: 'all 0.15s', userSelect: 'none', marginBottom: 10 }}>
      <div style={{ width: 34, height: 34, borderRadius: 9, background: checked ? T.brandHex : T.sand, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'background 0.15s' }}>
        <i className={`fa-solid ${icon}`} style={{ fontSize: '0.78rem', color: checked ? '#fff' : T.muted, transition: 'color 0.15s' }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: T.font, fontWeight: 600, fontSize: '0.84rem', color: T.text }}>{label}</div>
        <div style={{ fontFamily: T.font, fontSize: '0.7rem', color: T.muted, marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</div>
      </div>
      <div style={{ width: 38, height: 21, borderRadius: 11, background: checked ? T.brandHex : T.border, position: 'relative', flexShrink: 0, transition: 'background 0.2s' }}>
        <div style={{ position: 'absolute', top: 3, left: checked ? 18 : 3, width: 15, height: 15, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.2)', transition: 'left 0.2s' }} />
      </div>
    </div>
  );
}

function SectionHeader({ icon, title, sub }) {
  return (
    <div style={{ padding: '14px 20px', borderBottom: `1px solid ${T.border}`, background: T.cream, display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 30, height: 30, borderRadius: 8, background: T.brandHex, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <i className={`fa-solid ${icon}`} style={{ color: '#fff', fontSize: '0.73rem' }} />
      </div>
      <div>
        <div style={{ fontFamily: T.font, fontWeight: 700, fontSize: '0.86rem', color: T.text }}>{title}</div>
        <div style={{ fontFamily: T.font, fontSize: '0.69rem', color: T.muted }}>{sub}</div>
      </div>
    </div>
  );
}

/* ─── useCurrencies hook ─────────────────────────────────── */
function useCurrencies() {
  const [currencies,     setCurrencies]     = useState([]);
  const [currenciesLoading, setCurrenciesLoading] = useState(true);

  useEffect(() => {
    fetch('https://restcountries.com/v3.1/all?fields=currencies')
      .then(r => {
        if (!r.ok) throw new Error('Network response was not ok');
        return r.json();
      })
      .then(countries => {
        const seen = new Set();
        const list = [];
        countries.forEach(country => {
          Object.entries(country.currencies ?? {}).forEach(([code, meta]) => {
            if (code && !seen.has(code)) {
              seen.add(code);
              list.push({
                code,
                name:   meta.name   ?? code,
                symbol: meta.symbol ?? '',
              });
            }
          });
        });
        list.sort((a, b) => a.code.localeCompare(b.code));
        setCurrencies(list);
      })
      .catch(() => {
        setCurrencies(FALLBACK_CURRENCIES);
      })
      .finally(() => setCurrenciesLoading(false));
  }, []);

  return { currencies, currenciesLoading };
}

/* ─── main component ─────────────────────────────────────── */
export default function VendorProductForm() {
  const { id }   = useParams();
  const isEdit   = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [step,        setStep]        = useState(0);
  const [form,        setForm]        = useState(DEFAULT);
  const [categories,  setCategories]  = useState([]);
  const [saving,      setSaving]      = useState(false);
  const [loading,     setLoading]     = useState(isEdit);
  const [errors,      setErrors]      = useState({});
  const [showNewCat,  setShowNewCat]  = useState(false);
  const [newCatName,  setNewCatName]  = useState('');
  const [creatingCat, setCreatingCat] = useState(false);

  const { currencies, currenciesLoading } = useCurrencies();

  useEffect(() => {
    api.get('/categories?limit=100').then(r => setCategories(r.data?.data ?? [])).catch(() => {});
    if (isEdit) {
      api.get(`/products/${id}`)
        .then(r => {
          const p = r.data?.data ?? r.data;
          setForm({
            name:                p.name ?? '',
            category_id:         p.category_id ?? '',
            sku:                 p.sku ?? '',
            short_desc:          p.short_desc ?? '',
            description:         p.description ?? '',
            base_price:          p.base_price ?? '',
            sale_price:          p.sale_price ?? '',
            currency:            p.currency ?? 'CAD',
            unit:                p.unit ?? '',
            weight_grams:        p.weight_grams ?? '',
            quantity_available:  p.quantity_available ?? p.inventory?.quantity_available ?? '',
            low_stock_threshold: p.low_stock_threshold ?? p.inventory?.low_stock_threshold ?? 5,
            tags:                Array.isArray(p.tags) ? p.tags.join(', ') : (p.tags ?? ''),
            is_active:           p.is_active ?? true,
            is_featured:         p.is_featured ?? false,
            requires_shipping:   p.requires_shipping ?? true,
            is_digital:          p.is_digital ?? false,
            image_url:           p.image_url ?? '',
          });
        })
        .catch(() => toast.error('Failed to load product'))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    if (errors[k]) setErrors(e => ({ ...e, [k]: null }));
  };

  const createCategory = async () => {
    const name = newCatName.trim();
    if (!name) return;
    setCreatingCat(true);
    try {
      const r   = await api.post('/categories', { name });
      const cat = r.data?.data ?? r.data;
      setCategories(cs => [...cs, cat].sort((a, b) => a.name.localeCompare(b.name)));
      set('category_id', cat.id);
      setNewCatName('');
      setShowNewCat(false);
      toast.success(`"${cat.name}" added`);
    } catch (err) {
      if (err?.response?.status === 409 && err.response.data?.id) {
        set('category_id', err.response.data.id);
        setShowNewCat(false);
        setNewCatName('');
        toast.info('That category already exists — selected it for you');
      } else {
        toast.error(err?.response?.data?.error ?? 'Failed to add category');
      }
    } finally {
      setCreatingCat(false);
    }
  };

  const validateStep = (s) => {
    const e = {};
    if (s === 0) {
      if (!form.name.trim()) e.name = 'Product name is required';
      if (!form.category_id) e.category_id = 'Please select a category';
    }
    if (s === 1) {
      if (!form.base_price || isNaN(+form.base_price) || +form.base_price < 0)
        e.base_price = 'Enter a valid price';
      if (form.sale_price && +form.sale_price >= +form.base_price)
        e.sale_price = 'Sale price must be lower than base price';
    }
    return e;
  };

  const goNext = () => {
    const e = validateStep(step);
    if (Object.keys(e).length) { setErrors(e); return; }
    setStep(s => Math.min(s + 1, STEPS.length - 1));
  };

  const handleSubmit = async () => {
    const allErrs = { ...validateStep(0), ...validateStep(1) };
    if (Object.keys(allErrs).length) {
      setErrors(allErrs);
      setStep(allErrs.name || allErrs.category_id ? 0 : 1);
      toast.error('Please fix the highlighted fields');
      return;
    }
    const payload = {
      name:                form.name.trim(),
      category_id:         Number(form.category_id),
      sku:                 form.sku.trim() || undefined,
      short_desc:          form.short_desc.trim() || undefined,
      description:         form.description.trim() || undefined,
      base_price:          parseFloat(form.base_price),
      sale_price:          form.sale_price ? parseFloat(form.sale_price) : null,
      currency:            form.currency,
      unit:                form.unit.trim() || undefined,
      weight_grams:        form.weight_grams ? parseInt(form.weight_grams) : undefined,
      tags:                form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      is_active:           form.is_active,
      is_featured:         form.is_featured,
      requires_shipping:   form.requires_shipping,
      is_digital:          form.is_digital,
      image_url:           form.image_url || undefined,
      quantity_available:  form.quantity_available !== '' ? parseInt(form.quantity_available) : 0,
      low_stock_threshold: parseInt(form.low_stock_threshold) || 5,
    };
    setSaving(true);
    try {
      if (isEdit) {
        await api.patch(`/products/${id}`, payload);
        toast.success('Product updated!');
      } else {
        await api.post('/products', { ...payload, vendor_id: user?.id });
        toast.success('Product added!');
      }
      navigate('/vendor/products');
    } catch (err) {
      toast.error(err?.response?.data?.message ?? 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <VendorLayout>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 300, gap: 14, color: T.muted, fontFamily: T.font }}>
        <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '1.8rem' }} />
        <span style={{ fontSize: '0.82rem' }}>Loading product…</span>
      </div>
    </VendorLayout>
  );

  const discount  = form.sale_price && form.base_price && +form.sale_price < +form.base_price
    ? Math.round((1 - +form.sale_price / +form.base_price) * 100) : null;
  const qty       = parseInt(form.quantity_available) || 0;
  const hasErrors = Object.keys(errors).some(k => errors[k]);

  /* derive a display symbol for the price preview from loaded currencies */
  const selectedCurrency = currencies.find(c => c.code === form.currency);
  const currencySymbol   = selectedCurrency?.symbol || form.currency;

  return (
    <VendorLayout>
      <style>{`
        .vpf-back, .vpf-next, .vpf-save { transition: all 0.15s; }
        .vpf-back:hover  { background: ${T.sand} !important; }
        .vpf-next:hover  { opacity: 0.88; }
        .vpf-save:hover  { opacity: 0.88; transform: translateY(-1px); }
        .vpf-step:hover .vpf-dot { box-shadow: 0 0 0 4px rgba(0,0,0,0.06); }
        .vpf-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .vpf-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; }
        .vpf-step-label { display: inline; }
        .vpf-cat-row { display: flex; gap: 8px; }
        .vpf-nav { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; gap: 12px; }
        .vpf-price-preview { display: flex; align-items: center; justify-content: space-between; }
        @media (max-width: 540px) {
          .vpf-grid-2 { grid-template-columns: 1fr; gap: 0; }
          .vpf-grid-3 { grid-template-columns: 1fr; gap: 0; }
          .vpf-step-label { display: none; }
          .vpf-cat-row { flex-wrap: wrap; }
          .vpf-cat-row > *:first-child { flex: 1 1 100%; }
          .vpf-nav { flex-wrap: wrap; }
          .vpf-nav > button { flex: 1; justify-content: center; }
          .vpf-price-preview { flex-direction: column; align-items: flex-start; gap: 8px; }
        }
      `}</style>

      <div style={{ fontFamily: T.font, maxWidth: 700, margin: '0 auto', padding: '24px 16px' }}>

        {/* ── Page title ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <button className="vpf-back" onClick={() => navigate('/vendor/products')}
            style={{ width: 36, height: 36, borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', color: T.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', flexShrink: 0 }}>
            <i className="fa-solid fa-arrow-left" />
          </button>
          <div>
            <p style={{ margin: 0, fontSize: '0.65rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.muted }}>Vendor Portal</p>
            <h1 style={{ margin: '2px 0 0', fontSize: 'clamp(1.1rem, 4vw, 1.35rem)', fontWeight: 700, color: T.text, lineHeight: 1.2 }}>
              {isEdit ? 'Edit Product' : 'Add New Product'}
            </h1>
          </div>
        </div>

        {/* ── Step indicator ── */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 22 }}>
          {STEPS.map((s, i) => {
            const done    = i < step;
            const current = i === step;
            return (
              <React.Fragment key={i}>
                <button className="vpf-step" onClick={() => setStep(i)}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: 'pointer', padding: '0 2px', minWidth: 0 }}>
                  <div className="vpf-dot" style={{ width: 34, height: 34, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? T.green : current ? T.brandHex : '#fff', border: done || current ? 'none' : `2px solid ${T.border}`, color: done || current ? '#fff' : T.muted, fontSize: '0.73rem', transition: 'all 0.2s', flexShrink: 0, boxShadow: current ? '0 3px 12px rgba(0,0,0,0.18)' : 'none' }}>
                    {done ? <i className="fa-solid fa-check" /> : <i className={`fa-solid ${s.icon}`} />}
                  </div>
                  <span className="vpf-step-label" style={{ fontFamily: T.font, fontSize: '0.62rem', fontWeight: current ? 700 : 500, color: current ? T.brandHex : done ? T.green : T.muted, whiteSpace: 'nowrap' }}>
                    {s.short}
                  </span>
                </button>
                {i < STEPS.length - 1 && (
                  <div style={{ flex: 1, height: 2, borderRadius: 1, background: i < step ? T.green : T.border, margin: '0 4px', marginBottom: 20, transition: 'background 0.3s' }} />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* ── STEP 0: Basic Info ── */}
        {step === 0 && (
          <div style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}`, overflow: 'hidden' }}>
            <SectionHeader icon="fa-tag" title="Basic Info" sub="Name, category, description and image" />
            <div style={{ padding: '20px 18px' }}>

              <Field label="Product Image" hint="Upload a photo or paste a URL">
                <ImageUploader value={form.image_url} onChange={url => set('image_url', url)} />
              </Field>

              <Field label="Product Name" required error={errors.name}>
                <Input placeholder="e.g. Jollof Rice Seasoning Mix 500g" value={form.name} onChange={e => set('name', e.target.value)} error={errors.name} />
              </Field>

              <Field label="Category" required error={errors.category_id}>
                {!showNewCat ? (
                  <div className="vpf-cat-row">
                    <div style={{ flex: 1 }}>
                      <Sel value={form.category_id} onChange={e => set('category_id', e.target.value)} error={errors.category_id}>
                        <option value="">— Choose a category —</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </Sel>
                    </div>
                    <button type="button" onClick={() => setShowNewCat(true)}
                      style={{ padding: '0 14px', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', color: T.text, fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', height: 42 }}>
                      <i className="fa-solid fa-plus" style={{ fontSize: '0.7rem' }} /> New
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 160px' }}>
                      <Input autoFocus placeholder="e.g. Spices & Seasonings" value={newCatName}
                        onChange={e => setNewCatName(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); createCategory(); } if (e.key === 'Escape') { setShowNewCat(false); setNewCatName(''); } }}
                        maxLength={100} />
                    </div>
                    <button type="button" onClick={createCategory} disabled={creatingCat || !newCatName.trim()}
                      style={{ padding: '0 14px', borderRadius: 9, border: 'none', background: T.brandHex, color: '#fff', fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, cursor: creatingCat || !newCatName.trim() ? 'not-allowed' : 'pointer', opacity: creatingCat || !newCatName.trim() ? 0.6 : 1, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', height: 42 }}>
                      {creatingCat ? <i className="fa-solid fa-spinner fa-spin" /> : <i className="fa-solid fa-check" />} Add
                    </button>
                    <button type="button" onClick={() => { setShowNewCat(false); setNewCatName(''); }}
                      style={{ padding: '0 14px', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', color: T.muted, fontFamily: T.font, fontSize: '0.78rem', cursor: 'pointer', height: 42, display: 'inline-flex', alignItems: 'center' }}>
                      <i className="fa-solid fa-xmark" />
                    </button>
                  </div>
                )}
              </Field>

              <div className="vpf-grid-2">
                <Field label="SKU / Product Code">
                  <Input placeholder="e.g. JRM-500-001" value={form.sku} onChange={e => set('sku', e.target.value)} />
                </Field>
                <Field label="Tags" hint="Comma-separated">
                  <Input placeholder="organic, spicy, vegan" value={form.tags} onChange={e => set('tags', e.target.value)} />
                </Field>
              </div>

              <Field label="Short Description" hint={`${form.short_desc.length}/500`}>
                <Input placeholder="One-line summary shown in search results…" value={form.short_desc} onChange={e => set('short_desc', e.target.value)} maxLength={500} />
              </Field>

              <Field label="Full Description">
                <Textarea placeholder="Ingredients, usage instructions, storage tips, allergen info…" value={form.description} onChange={e => set('description', e.target.value)} rows={4} />
              </Field>
            </div>
          </div>
        )}

        {/* ── STEP 1: Pricing ── */}
        {step === 1 && (
          <div style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}`, overflow: 'hidden' }}>
            <SectionHeader icon="fa-dollar-sign" title="Pricing" sub="Set your base price, sale price, and currency" />
            <div style={{ padding: '20px 18px' }}>

              <div className="vpf-grid-2">
                <Field label="Base Price" required error={errors.base_price}>
                  <PrefixInput prefix={currencySymbol} type="number" min="0" step="0.01" placeholder="0.00" value={form.base_price} onChange={e => set('base_price', e.target.value)} error={errors.base_price} />
                </Field>
                <Field label="Sale Price" error={errors.sale_price} hint="Leave blank if not on sale">
                  <PrefixInput prefix={currencySymbol} type="number" min="0" step="0.01" placeholder="0.00" value={form.sale_price} onChange={e => set('sale_price', e.target.value)} error={errors.sale_price} />
                </Field>
              </div>

              {discount && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 10, background: T.greenBg, border: '1px solid #bbf7d0', marginTop: -8, marginBottom: 18 }}>
                  <i className="fa-solid fa-tag" style={{ color: T.green, fontSize: '0.8rem' }} />
                  <span style={{ fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.green }}>
                    {discount}% off — customers save {currencySymbol}{(+form.base_price - +form.sale_price).toFixed(2)}
                  </span>
                </div>
              )}

              <div className="vpf-grid-2">
                <Field label="Currency">
                  <Sel value={form.currency} onChange={e => set('currency', e.target.value)}>
                    {currenciesLoading ? (
                      <option value="">Loading currencies…</option>
                    ) : (
                      currencies.map(({ code, name, symbol }) => (
                        <option key={code} value={code}>
                          {code} — {name}{symbol ? ` (${symbol})` : ''}
                        </option>
                      ))
                    )}
                  </Sel>
                </Field>
                <Field label="Unit" hint="e.g. per kg, per pack, each">
                  <Input placeholder="per pack" value={form.unit} onChange={e => set('unit', e.target.value)} />
                </Field>
              </div>

              {form.base_price && (
                <div className="vpf-price-preview" style={{ padding: '14px 16px', borderRadius: 12, background: T.cream, border: `1px solid ${T.border}`, gap: 12 }}>
                  <div>
                    <div style={{ fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.muted, marginBottom: 4 }}>Customer sees</div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontFamily: T.font, fontSize: '1.2rem', fontWeight: 700, color: T.brandHex }}>
                        {currencySymbol}{parseFloat(form.sale_price || form.base_price).toFixed(2)}
                      </span>
                      {form.sale_price && (
                        <span style={{ fontFamily: T.font, fontSize: '0.83rem', color: T.muted, textDecoration: 'line-through' }}>
                          {currencySymbol}{parseFloat(form.base_price).toFixed(2)}
                        </span>
                      )}
                      <span style={{ fontFamily: T.font, fontSize: '0.72rem', color: T.muted }}>{form.currency}</span>
                    </div>
                  </div>
                  {form.unit && (
                    <span style={{ fontFamily: T.font, fontSize: '0.73rem', color: T.muted, padding: '4px 10px', borderRadius: 99, border: `1px solid ${T.border}`, background: '#fff', flexShrink: 0 }}>
                      {form.unit}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── STEP 2: Inventory ── */}
        {step === 2 && (
          <div style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}`, overflow: 'hidden' }}>
            <SectionHeader icon="fa-warehouse" title="Inventory" sub="Track your stock levels and set low-stock alerts" />
            <div style={{ padding: '20px 18px' }}>
              <div className="vpf-grid-3">
                <Field label="Stock Available">
                  <Input type="number" min="0" placeholder="0" value={form.quantity_available} onChange={e => set('quantity_available', e.target.value)} />
                </Field>
                <Field label="Alert When Below" hint="Units to trigger alert">
                  <Input type="number" min="0" placeholder="5" value={form.low_stock_threshold} onChange={e => set('low_stock_threshold', e.target.value)} />
                </Field>
                <Field label="Weight (grams)">
                  <Input type="number" min="0" placeholder="500" value={form.weight_grams} onChange={e => set('weight_grams', e.target.value)} />
                </Field>
              </div>

              {form.quantity_available !== '' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 12, marginTop: 4, background: qty > 5 ? T.greenBg : qty > 0 ? T.yellowBg : T.redBg, border: `1px solid ${qty > 5 ? '#bbf7d0' : qty > 0 ? '#fde68a' : '#fca5a5'}` }}>
                  <i className={`fa-solid fa-${qty > 5 ? 'circle-check' : qty > 0 ? 'triangle-exclamation' : 'circle-xmark'}`}
                    style={{ fontSize: '1rem', color: qty > 5 ? T.green : qty > 0 ? T.yellow : T.red, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontFamily: T.font, fontWeight: 600, fontSize: '0.82rem', color: qty > 5 ? T.green : qty > 0 ? T.yellow : T.red }}>
                      {qty > 5 ? 'In stock' : qty > 0 ? 'Low stock' : 'Out of stock'}
                    </div>
                    <div style={{ fontFamily: T.font, fontSize: '0.7rem', color: T.muted }}>
                      {qty > 0 ? `${qty} unit${qty !== 1 ? 's' : ''} available` : 'Product will be hidden from customers'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── STEP 3: Visibility ── */}
        {step === 3 && (
          <div style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}`, overflow: 'hidden' }}>
            <SectionHeader icon="fa-sliders" title="Visibility & Settings" sub="Control how your product appears on the platform" />
            <div style={{ padding: '20px 18px' }}>
              <Toggle checked={form.is_active}         onChange={() => set('is_active',         !form.is_active)}         icon="fa-eye"      label="Active"            sub="Visible to customers in your store" />
              <Toggle checked={form.is_featured}       onChange={() => set('is_featured',       !form.is_featured)}       icon="fa-star"     label="Featured"          sub="Highlighted in featured sections and the homepage" />
              <Toggle checked={form.requires_shipping} onChange={() => set('requires_shipping', !form.requires_shipping)} icon="fa-truck"    label="Requires Shipping" sub="Physical item that needs to be delivered" />
              <Toggle checked={form.is_digital}        onChange={() => set('is_digital',        !form.is_digital)}        icon="fa-download" label="Digital Product"   sub="Downloadable file — no physical shipping needed" />

              {(form.name || form.image_url) && (
                <div style={{ marginTop: 18, padding: 14, borderRadius: 12, border: `1.5px solid ${T.border}`, background: T.cream }}>
                  <p style={{ margin: '0 0 10px', fontFamily: T.font, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.muted }}>Preview</p>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ width: 48, height: 48, borderRadius: 10, background: T.sand, overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {form.image_url
                        ? <img src={form.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <i className="fa-solid fa-image" style={{ color: T.muted, opacity: 0.4 }} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: T.font, fontWeight: 700, fontSize: '0.86rem', color: T.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{form.name || '—'}</div>
                      <div style={{ fontFamily: T.font, fontSize: '0.78rem', color: T.brandHex, fontWeight: 700, marginTop: 2 }}>
                        {form.base_price ? `${currencySymbol}${parseFloat(form.sale_price || form.base_price).toFixed(2)} ${form.currency}` : '—'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end', flexShrink: 0 }}>
                      <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: '0.63rem', fontFamily: T.font, fontWeight: 600, background: form.is_active ? T.greenBg : T.greyBg, color: form.is_active ? T.green : T.grey }}>
                        {form.is_active ? 'Active' : 'Inactive'}
                      </span>
                      {form.is_featured && (
                        <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: '0.63rem', fontFamily: T.font, fontWeight: 600, background: T.yellowBg, color: T.yellow }}>★ Featured</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Navigation bar ── */}
        <div className="vpf-nav">
          <button className="vpf-back"
            onClick={() => step === 0 ? navigate('/vendor/products') : setStep(s => s - 1)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 18px', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', color: T.text, fontFamily: T.font, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
            <i className={`fa-solid fa-${step === 0 ? 'xmark' : 'arrow-left'}`} style={{ fontSize: '0.72rem' }} />
            {step === 0 ? 'Cancel' : 'Back'}
          </button>

          {step < STEPS.length - 1 ? (
            <button className="vpf-next" onClick={goNext}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 22px', borderRadius: 9, border: 'none', background: T.brandHex, color: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer', boxShadow: '0 2px 10px rgba(0,0,0,0.14)' }}>
              Continue <i className="fa-solid fa-arrow-right" style={{ fontSize: '0.72rem' }} />
            </button>
          ) : (
            <button className="vpf-save" onClick={handleSubmit} disabled={saving}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 24px', borderRadius: 9, border: 'none', background: saving ? T.muted : T.brandHex, color: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 2px 12px rgba(0,0,0,0.16)', minWidth: 130, justifyContent: 'center' }}>
              {saving
                ? <><i className="fa-solid fa-spinner fa-spin" /> Saving…</>
                : <><i className={`fa-solid ${isEdit ? 'fa-floppy-disk' : 'fa-plus'}`} /> {isEdit ? 'Save Changes' : 'Add Product'}</>}
            </button>
          )}
        </div>

        {hasErrors && (
          <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 9, background: T.redBg, border: '1px solid #fca5a5', display: 'flex', alignItems: 'center', gap: 8, fontFamily: T.font, fontSize: '0.78rem', color: T.red }}>
            <i className="fa-solid fa-circle-exclamation" style={{ flexShrink: 0 }} />
            {Object.values(errors).filter(Boolean)[0]}
          </div>
        )}
      </div>
    </VendorLayout>
  );
}