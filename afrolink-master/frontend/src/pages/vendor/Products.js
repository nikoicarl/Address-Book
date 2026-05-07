import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { toast } from 'react-toastify';
import VendorLayout from '../../components/common/VendorLayout';
import { T } from '../../styles/designTokens';

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const FILTERS = [
  { key: 'all',      label: 'All',          icon: 'fa-border-all'           },
  { key: 'active',   label: 'Active',       icon: 'fa-circle-check'         },
  { key: 'inactive', label: 'Inactive',     icon: 'fa-circle-xmark'         },
  { key: 'low',      label: 'Low Stock',    icon: 'fa-triangle-exclamation' },
  { key: 'out',      label: 'Out of Stock', icon: 'fa-ban'                  },
];

const COLUMNS = [
  { key: 'name',               label: 'Product', sortable: true  },
  { key: 'base_price',         label: 'Price',   sortable: true  },
  { key: 'quantity_available', label: 'Stock',   sortable: true  },
  { key: 'is_active',          label: 'Status',  sortable: true  },
  { key: '_action',            label: '',        sortable: false },
];

/* ─── useCurrencySymbol hook ─────────────────────────────── */
function useCurrencySymbol() {
  const [symbolMap, setSymbolMap] = useState({});

  useEffect(() => {
    fetch('https://restcountries.com/v3.1/all?fields=currencies')
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(countries => {
        const map = {};
        countries.forEach(c => {
          Object.entries(c.currencies ?? {}).forEach(([code, meta]) => {
            if (code && !map[code]) map[code] = meta.symbol ?? code;
          });
        });
        setSymbolMap(map);
      })
      .catch(() => {
        /* fallback for common currencies */
        setSymbolMap({
          CAD: '$', USD: '$', EUR: '€', GBP: '£',
          NGN: '₦', GHS: 'GH₵', KES: 'KSh', ZAR: 'R',
        });
      });
  }, []);

  /* returns symbol for a given ISO code, falls back to the code itself */
  const getSymbol = useCallback(
    (code) => (code && symbolMap[code]) ? symbolMap[code] : (code ?? '$'),
    [symbolMap],
  );

  return getSymbol;
}

/* ─── atoms ──────────────────────────────────────────────── */

function Badge({ type, children }) {
  const map = {
    green:  { bg: T.greenBg,  color: T.green,  dot: '#22c55e' },
    yellow: { bg: T.yellowBg, color: T.yellow, dot: '#f59e0b' },
    red:    { bg: T.redBg,    color: T.red,    dot: '#ef4444' },
    grey:   { bg: T.greyBg,   color: T.grey,   dot: '#9ca3af' },
  };
  const s = map[type] ?? map.grey;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 99,
      background: s.bg, color: s.color,
      fontFamily: T.font, fontSize: '0.7rem', fontWeight: 600,
      whiteSpace: 'nowrap',
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {children}
    </span>
  );
}

function IconBtn({ icon, title, variant = 'outline', onClick, disabled }) {
  const [hov, setHov] = useState(false);
  const styles = {
    outline: { bg: hov ? T.sand   : '#fff', border: `1.5px solid ${T.border}`,                        color: T.text },
    danger:  { bg: hov ? T.redBg  : '#fff', border: `1.5px solid ${hov ? '#fca5a5' : T.border}`,      color: hov ? T.red : T.grey },
    primary: { bg: hov ? '#c25a1a' : T.brandHex, border: 'none',                                       color: '#fff' },
  };
  const s = styles[variant] ?? styles.outline;
  return (
    <button
      title={title}
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: 32, height: 32, borderRadius: 8, border: s.border,
        background: s.bg, color: s.color,
        cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '0.75rem', transition: 'all 0.15s',
        fontFamily: T.font, opacity: disabled ? 0.5 : 1,
        flexShrink: 0,
      }}
    >
      <i className={`fa-solid ${icon}`} />
    </button>
  );
}

function ProductThumb({ src, name }) {
  const [err, setErr] = useState(false);
  return (
    <div style={{
      width: 46, height: 46, borderRadius: 10,
      background: T.sand, flexShrink: 0, overflow: 'hidden',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      {src && !err
        ? <img src={src} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={() => setErr(true)} />
        : <i className="fa-solid fa-image" style={{ color: T.muted, fontSize: '1rem', opacity: 0.5 }} />}
    </div>
  );
}

function SortIcon({ col, sortKey, sortDir }) {
  if (col !== sortKey) return <i className="fa-solid fa-sort" style={{ opacity: 0.3, fontSize: '0.6rem', marginLeft: 4 }} />;
  return <i className={`fa-solid fa-sort-${sortDir === 'asc' ? 'up' : 'down'}`} style={{ fontSize: '0.6rem', marginLeft: 4, color: T.brandHex }} />;
}

function PriceDisplay({ product, getSymbol }) {
  const symbol      = getSymbol(product.currency);
  const displayPrice = parseFloat(product.sale_price ?? product.base_price).toFixed(2);
  const basePrice    = parseFloat(product.base_price).toFixed(2);
  return (
    <>
      <span style={{ fontWeight: 700, fontSize: '0.88rem', color: T.brandHex }}>
        {symbol}{displayPrice}
      </span>
      {product.sale_price && (
        <div style={{ fontSize: '0.7rem', color: T.muted, textDecoration: 'line-through', marginTop: 1 }}>
          {symbol}{basePrice}
        </div>
      )}
    </>
  );
}

function ProductCard({ p, onToggle, onDelete, onEdit, deleting, getSymbol }) {
  const qty        = p.quantity_available ?? 0;
  const stockType  = qty > 5 ? 'green' : qty > 0 ? 'yellow' : 'red';
  const stockLabel = qty > 0 ? `${qty} left` : 'Out of stock';
  const symbol     = getSymbol(p.currency);

  return (
    <div style={{
      background: '#fff', borderRadius: 12, border: `1.5px solid ${T.border}`,
      padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12,
    }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <ProductThumb src={p.image_url} name={p.name} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '0.88rem', color: T.text, fontFamily: T.font, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {p.name}
          </div>
          <div style={{ fontSize: '0.7rem', color: T.muted, fontFamily: T.font, marginTop: 2, display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {p.category && <span>{p.category}</span>}
            {p.sku && <><span style={{ opacity: 0.4 }}>·</span><span>SKU {p.sku}</span></>}
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontWeight: 800, fontSize: '0.95rem', color: T.brandHex, fontFamily: T.font }}>
            {symbol}{parseFloat(p.sale_price ?? p.base_price).toFixed(2)}
          </div>
          {p.sale_price && (
            <div style={{ fontSize: '0.7rem', color: T.muted, textDecoration: 'line-through', fontFamily: T.font }}>
              {symbol}{parseFloat(p.base_price).toFixed(2)}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Badge type={stockType}>{stockLabel}</Badge>
          <Badge type={p.is_active ? 'green' : 'grey'}>{p.is_active ? 'Active' : 'Inactive'}</Badge>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <IconBtn icon="fa-pen" title="Edit" onClick={() => onEdit(p.id)} />
          <IconBtn icon={p.is_active ? 'fa-eye-slash' : 'fa-eye'} title={p.is_active ? 'Deactivate' : 'Activate'} onClick={() => onToggle(p)} />
          <IconBtn
            icon={deleting === p.id ? 'fa-spinner fa-spin' : 'fa-trash-can'}
            title="Delete" variant="danger"
            onClick={() => onDelete(p.id)}
            disabled={deleting === p.id}
          />
        </div>
      </div>
    </div>
  );
}

/* ─── main component ─────────────────────────────────────── */

export default function VendorProducts() {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const [products,  setProducts]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [filter,    setFilter]    = useState('all');
  const [hovRow,    setHovRow]    = useState(null);
  const [deleting,  setDeleting]  = useState(null);
  const [sortKey,   setSortKey]   = useState('name');
  const [sortDir,   setSortDir]   = useState('asc');
  const [page,      setPage]      = useState(1);
  const [pageSize,  setPageSize]  = useState(10);

  const getSymbol = useCurrencySymbol();

  useEffect(() => {
    api.get(`/products?vendorId=${user?.id}&limit=200`)
      .then(r => setProducts(r.data?.data ?? []))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => { setPage(1); }, [filter, search, sortKey, sortDir, pageSize]);

  const toggleActive = async (p) => {
    try {
      await api.patch(`/products/${p.id}`, { isActive: !p.is_active });
      setProducts(ps => ps.map(x => x.id === p.id ? { ...x, is_active: !x.is_active } : x));
      toast.success(`Product ${p.is_active ? 'deactivated' : 'activated'}`);
    } catch {
      toast.error('Failed to update');
    }
  };

  const deleteProduct = async (id) => {
    if (!window.confirm('Delete this product? This cannot be undone.')) return;
    setDeleting(id);
    try {
      await api.delete(`/products/${id}`);
      setProducts(ps => ps.filter(p => p.id !== id));
      toast.success('Product deleted');
    } catch {
      toast.error('Failed to delete');
    } finally {
      setDeleting(null);
    }
  };

  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const counts = {
    all:      products.length,
    active:   products.filter(p => p.is_active).length,
    inactive: products.filter(p => !p.is_active).length,
    low:      products.filter(p => { const q = p.quantity_available ?? 0; return q > 0 && q <= 5; }).length,
    out:      products.filter(p => (p.quantity_available ?? 0) === 0).length,
  };

  const filtered = products.filter(p => {
    const q = p.quantity_available ?? 0;
    const matchSearch = !search.trim() ||
      [p.name, p.sku, p.category].some(v => v?.toLowerCase().includes(search.toLowerCase()));
    const matchFilter =
      filter === 'all'      ? true :
      filter === 'active'   ? p.is_active :
      filter === 'inactive' ? !p.is_active :
      filter === 'low'      ? (q > 0 && q <= 5) :
      filter === 'out'      ? q === 0 : true;
    return matchSearch && matchFilter;
  });

  const sorted = [...filtered].sort((a, b) => {
    let av = a[sortKey], bv = b[sortKey];
    if (sortKey === 'base_price')         { av = parseFloat(av); bv = parseFloat(bv); }
    if (sortKey === 'quantity_available') { av = av ?? 0; bv = bv ?? 0; }
    if (sortKey === 'is_active')          { av = av ? 1 : 0; bv = bv ? 1 : 0; }
    if (typeof av === 'string') av = av.toLowerCase();
    if (typeof bv === 'string') bv = bv.toLowerCase();
    if (av < bv) return sortDir === 'asc' ? -1 :  1;
    if (av > bv) return sortDir === 'asc' ?  1 : -1;
    return 0;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const displayed  = sorted.slice((page - 1) * pageSize, page * pageSize);

  const pageNumbers = useCallback(() => {
    const pages = [];
    const delta = 2;
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || Math.abs(i - page) <= delta) pages.push(i);
      else if (pages[pages.length - 1] !== '…') pages.push('…');
    }
    return pages;
  }, [page, totalPages]);

  return (
    <VendorLayout>
      <style>{`
        .vp-filter-bar { display:flex; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:18px; }
        .vp-filter-pills { display:flex; gap:6px; flex:1; overflow-x:auto; padding-bottom:4px; scrollbar-width:none; }
        .vp-filter-pills::-webkit-scrollbar { display:none; }
        .vp-filter-pill { flex-shrink:0; }
        .vp-search-wrap { flex-shrink:0; }
        .vp-th { cursor:pointer; user-select:none; }
        .vp-th:hover { color:${T.text} !important; }
        .vp-page-btn { display:inline-flex; align-items:center; justify-content:center; min-width:32px; height:32px; padding:0 6px; border-radius:7px; border:1.5px solid ${T.border}; background:#fff; color:${T.text}; font-family:${T.font}; font-size:0.78rem; font-weight:600; cursor:pointer; transition:all 0.13s; }
        .vp-page-btn:hover:not(:disabled) { border-color:${T.brandHex}; color:${T.brandHex}; }
        .vp-page-btn.active { background:${T.brandHex}; border-color:${T.brandHex}; color:#fff; }
        .vp-page-btn:disabled { opacity:0.35; cursor:not-allowed; }
        .vp-header { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:24px; gap:16px; flex-wrap:wrap; }
        .vp-add-btn { text-decoration:none; display:inline-flex; align-items:center; gap:8px; padding:10px 20px; border-radius:10px; background:${T.brandHex}; color:#fff; font-family:${T.font}; font-size:0.82rem; font-weight:600; white-space:nowrap; transition:opacity 0.15s; }
        .vp-add-btn:hover { opacity:0.88; }
        @media (max-width: 640px) {
          .vp-desktop-table { display:none !important; }
          .vp-mobile-cards  { display:flex !important; }
          .vp-search-wrap input { width:100% !important; }
          .vp-filter-bar { flex-direction:column; align-items:stretch; }
          .vp-filter-pills { flex:unset; }
          .vp-search-wrap { width:100%; }
          .vp-pagination { flex-wrap:wrap; justify-content:center; }
          .vp-header { flex-direction:column; }
        }
        @media (min-width: 641px) {
          .vp-desktop-table { display:block !important; }
          .vp-mobile-cards  { display:none !important; }
        }
      `}</style>

      <div style={{ padding: '28px 20px', maxWidth: 1100, margin: '0 auto', fontFamily: T.font }}>

        {/* ── Page header ── */}
        <div className="vp-header">
          <div>
            <p style={{ margin: '0 0 4px', fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.muted }}>
              Vendor Portal
            </p>
            <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 700, color: T.text, lineHeight: 1.2 }}>
              My Products
            </h1>
            <p style={{ margin: '6px 0 0', fontSize: '0.8rem', color: T.muted }}>
              {products.length} product{products.length !== 1 ? 's' : ''} in your catalogue
            </p>
          </div>
          <Link to="/vendor/products/new" className="vp-add-btn">
            <i className="fa-solid fa-plus" style={{ fontSize: '0.75rem' }} />
            Add Product
          </Link>
        </div>

        {/* ── Toolbar ── */}
        <div className="vp-filter-bar">
          <div className="vp-filter-pills">
            {FILTERS.map(f => {
              const active = filter === f.key;
              return (
                <button key={f.key} className="vp-filter-pill" onClick={() => setFilter(f.key)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 13px', borderRadius: 99, border: `1.5px solid ${active ? T.brandHex : T.border}`, background: active ? T.brandHex : '#fff', color: active ? '#fff' : T.muted, fontFamily: T.font, fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                  <i className={`fa-solid ${f.icon}`} style={{ fontSize: '0.65rem' }} />
                  {f.label}
                  <span style={{ padding: '1px 7px', borderRadius: 99, background: active ? 'rgba(255,255,255,0.22)' : T.sand, color: active ? '#fff' : T.text, fontSize: '0.68rem', fontWeight: 700 }}>
                    {counts[f.key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="vp-search-wrap" style={{ position: 'relative' }}>
            <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: T.muted, fontSize: '0.75rem', pointerEvents: 'none' }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name, SKU…"
              style={{ paddingLeft: 32, paddingRight: 12, paddingTop: 8, paddingBottom: 8, borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.8rem', color: T.text, width: 200, outline: 'none', boxSizing: 'border-box' }}
            />
          </div>
        </div>

        {/* ── States ── */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 80, color: T.muted }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '1.6rem' }} />
            <p style={{ marginTop: 12, fontFamily: T.font, fontSize: '0.82rem' }}>Loading products…</p>
          </div>

        ) : products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '72px 24px', background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}` }}>
            <div style={{ width: 64, height: 64, borderRadius: 16, background: T.sand, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
              <i className="fa-solid fa-box-open" style={{ fontSize: '1.6rem', color: T.muted }} />
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: '1rem', fontWeight: 700, fontFamily: T.font, color: T.text }}>No products yet</h3>
            <p style={{ margin: '0 0 22px', fontSize: '0.82rem', color: T.muted, fontFamily: T.font }}>Add your first product to start selling.</p>
            <Link to="/vendor/products/new" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 20px', borderRadius: 9, background: T.brandHex, color: '#fff', fontFamily: T.font, fontSize: '0.82rem', fontWeight: 600 }}>
              <i className="fa-solid fa-plus" /> Add Your First Product
            </Link>
          </div>

        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 48, background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}` }}>
            <i className="fa-solid fa-filter-circle-xmark" style={{ fontSize: '1.5rem', color: T.muted }} />
            <p style={{ marginTop: 10, fontFamily: T.font, fontSize: '0.82rem', color: T.muted }}>Nothing matches your filter or search.</p>
            <button
              onClick={() => { setSearch(''); setFilter('all'); }}
              style={{ marginTop: 10, padding: '7px 16px', borderRadius: 8, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.78rem', fontWeight: 600, color: T.text, cursor: 'pointer' }}
            >
              Clear filters
            </button>
          </div>

        ) : (
          <>
            {/* ── Desktop table ── */}
            <div className="vp-desktop-table" style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${T.border}`, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: T.font }}>
                <thead>
                  <tr style={{ background: T.cream, borderBottom: `1.5px solid ${T.border}` }}>
                    {COLUMNS.map(col => (
                      <th
                        key={col.key}
                        className={col.sortable ? 'vp-th' : ''}
                        onClick={col.sortable ? () => handleSort(col.key) : undefined}
                        style={{ padding: '12px 18px', textAlign: 'left', fontSize: '0.67rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: sortKey === col.key ? T.brandHex : T.muted, whiteSpace: 'nowrap' }}
                      >
                        {col.label}
                        {col.sortable && <SortIcon col={col.key} sortKey={sortKey} sortDir={sortDir} />}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {displayed.map((p, idx) => {
                    const qty        = p.quantity_available ?? 0;
                    const stockType  = qty > 5 ? 'green' : qty > 0 ? 'yellow' : 'red';
                    const stockLabel = qty > 0 ? `${qty} left` : 'Out of stock';
                    const hovered    = hovRow === p.id;
                    const isLast     = idx === displayed.length - 1;
                    return (
                      <tr
                        key={p.id}
                        onMouseEnter={() => setHovRow(p.id)}
                        onMouseLeave={() => setHovRow(null)}
                        style={{ borderBottom: isLast ? 'none' : `1px solid ${T.border}`, transition: 'background 0.1s' }}
                      >
                        <td style={{ padding: '13px 18px', background: hovered ? T.cream : 'transparent' }}>
                          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                            <ProductThumb src={p.image_url} name={p.name} />
                            <div>
                              <div style={{ fontWeight: 600, fontSize: '0.85rem', color: T.text, marginBottom: 2 }}>{p.name}</div>
                              <div style={{ fontSize: '0.7rem', color: T.muted, display: 'flex', gap: 6 }}>
                                {p.category && <span>{p.category}</span>}
                                {p.sku && <><span style={{ opacity: 0.4 }}>·</span><span>SKU {p.sku}</span></>}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '13px 18px', background: hovered ? T.cream : 'transparent', whiteSpace: 'nowrap' }}>
                          <PriceDisplay product={p} getSymbol={getSymbol} />
                        </td>

                        <td style={{ padding: '13px 18px', background: hovered ? T.cream : 'transparent' }}>
                          <Badge type={stockType}>{stockLabel}</Badge>
                        </td>

                        <td style={{ padding: '13px 18px', background: hovered ? T.cream : 'transparent' }}>
                          <Badge type={p.is_active ? 'green' : 'grey'}>{p.is_active ? 'Active' : 'Inactive'}</Badge>
                        </td>

                        <td style={{ padding: '13px 18px', background: hovered ? T.cream : 'transparent' }}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <IconBtn icon="fa-pen" title="Edit" onClick={() => navigate(`/vendor/products/${p.id}/edit`)} />
                            <IconBtn
                              icon={p.is_active ? 'fa-eye-slash' : 'fa-eye'}
                              title={p.is_active ? 'Deactivate' : 'Activate'}
                              onClick={() => toggleActive(p)}
                            />
                            <IconBtn
                              icon={deleting === p.id ? 'fa-spinner fa-spin' : 'fa-trash-can'}
                              title="Delete" variant="danger"
                              onClick={() => deleteProduct(p.id)}
                              disabled={deleting === p.id}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* ── Mobile cards ── */}
            <div className="vp-mobile-cards" style={{ flexDirection: 'column', gap: 10 }}>
              {displayed.map(p => (
                <ProductCard
                  key={p.id}
                  p={p}
                  onToggle={toggleActive}
                  onDelete={deleteProduct}
                  onEdit={id => navigate(`/vendor/products/${id}/edit`)}
                  deleting={deleting}
                  getSymbol={getSymbol}
                />
              ))}
            </div>

            {/* ── Pagination bar ── */}
            <div className="vp-pagination" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                <span style={{ fontFamily: T.font, fontSize: '0.78rem', color: T.muted }}>
                  {filtered.length === 0 ? '0 results' : `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, filtered.length)} of ${filtered.length}`}
                </span>
                <select
                  value={pageSize}
                  onChange={e => setPageSize(Number(e.target.value))}
                  style={{ padding: '4px 8px', borderRadius: 7, border: `1.5px solid ${T.border}`, fontFamily: T.font, fontSize: '0.78rem', color: T.text, background: '#fff', cursor: 'pointer', outline: 'none' }}
                >
                  {PAGE_SIZE_OPTIONS.map(n => (
                    <option key={n} value={n}>Show {n}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <button className="vp-page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                  <i className="fa-solid fa-chevron-left" style={{ fontSize: '0.65rem' }} />
                </button>

                {pageNumbers().map((p, i) =>
                  p === '…'
                    ? <span key={`ellipsis-${i}`} style={{ padding: '0 4px', color: T.muted, fontFamily: T.font, fontSize: '0.78rem' }}>…</span>
                    : (
                      <button
                        key={p}
                        className={`vp-page-btn${page === p ? ' active' : ''}`}
                        onClick={() => setPage(p)}
                      >
                        {p}
                      </button>
                    )
                )}

                <button className="vp-page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
                  <i className="fa-solid fa-chevron-right" style={{ fontSize: '0.65rem' }} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </VendorLayout>
  );
}