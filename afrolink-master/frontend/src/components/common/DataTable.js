import React, { useState, useMemo } from 'react';
import { T } from '../../styles/designTokens';

/**
 * DataTable — responsive, sortable, paginated table
 *
 * Props:
 *   columns           Array<{ key, label, render?, sortable?, width?, align?, mobileHide? }>
 *   data              Array of row objects
 *   rowKey            string  – field used as React key (default: 'id')
 *   loading           boolean
 *   emptyIcon         FontAwesome class suffix, e.g. 'fa-bag-shopping'
 *   emptyText         string
 *   pageSize          number  (default 10)
 *   showPagination    boolean (default true)
 *   searchable        boolean (default false)
 *   searchKeys        string[]
 *   searchPlaceholder string
 *   externalSearch    string  – controlled search; disables internal bar when provided
 *   onRowClick        (row) => void  – optional row click handler
 */
export default function DataTable({
  columns = [],
  data = [],
  rowKey = 'id',
  loading = false,
  emptyIcon = 'fa-table',
  emptyText = 'No data found',
  pageSize = 10,
  showPagination = true,
  searchable = false,
  searchKeys = [],
  searchPlaceholder = 'Search…',
  externalSearch,
  onRowClick,
}) {
  const [sort,           setSort]           = useState({ key: null, dir: 'asc' });
  const [page,           setPage]           = useState(1);
  const [internalSearch, setInternalSearch] = useState('');
  const [hovRow,         setHovRow]         = useState(null);

  const activeSearch = externalSearch !== undefined ? externalSearch : internalSearch;

  const filtered = useMemo(() => {
    let d = [...data];
    if (activeSearch && searchKeys.length) {
      const q = activeSearch.toLowerCase();
      d = d.filter(row => searchKeys.some(k => String(row[k] ?? '').toLowerCase().includes(q)));
    }
    if (sort.key) {
      d.sort((a, b) => {
        const va = a[sort.key] ?? '';
        const vb = b[sort.key] ?? '';
        const cmp = String(va).localeCompare(String(vb), undefined, { numeric: true });
        return sort.dir === 'asc' ? cmp : -cmp;
      });
    }
    return d;
  }, [data, activeSearch, sort, searchKeys]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage   = Math.min(page, totalPages);
  const paginated  = showPagination
    ? filtered.slice((safePage - 1) * pageSize, safePage * pageSize)
    : filtered;

  const toggleSort = key => {
    setSort(s => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' });
    setPage(1);
  };

  /* Page-window: up to 5 numbered buttons centred on current page */
  const pageWindow = (() => {
    const start = Math.max(1, Math.min(safePage - 2, totalPages - 4));
    return Array.from({ length: Math.min(5, totalPages) }, (_, i) => start + i);
  })();

  /* Columns visible on mobile (those not marked mobileHide) */
  const mobileCols = columns.filter(c => !c.mobileHide);

  const rowClickable = typeof onRowClick === 'function';

  return (
    <div style={{ fontFamily: T.font }}>
      <style>{`
        /* ── responsive breakpoints ── */
        @media (max-width: 640px) {
          .dt-desktop-wrap { display: none   !important; }
          .dt-mobile-list  { display: flex   !important; }
        }
        @media (min-width: 641px) {
          .dt-desktop-wrap { display: block  !important; }
          .dt-mobile-list  { display: none   !important; }
        }

        /* ── row hover ── */
        .dt-tr { transition: background 0.1s; }
        ${rowClickable ? '.dt-tr { cursor: pointer; }' : ''}
        .dt-tr:hover td { background: ${T.cream} !important; }

        /* ── sort button ── */
        .dt-sort-btn { transition: color 0.15s; }
        .dt-sort-btn:hover { color: ${T.text} !important; }

        /* ── pagination buttons ── */
        .dt-pg-btn {
          width: 32px; height: 32px; border-radius: 8px;
          border: 1.5px solid ${T.border};
          background: #fff; color: ${T.text};
          font-family: ${T.font}; font-size: 0.75rem; font-weight: 600;
          cursor: pointer; display: flex; align-items: center; justify-content: center;
          transition: all 0.13s; flex-shrink: 0;
        }
        .dt-pg-btn:hover:not(:disabled) { border-color: ${T.brand}; color: ${T.brand}; }
        .dt-pg-btn.active { background: ${T.brand}; border-color: ${T.brand}; color: #fff; }
        .dt-pg-btn:disabled { opacity: 0.38; cursor: not-allowed; }

        /* ── mobile card ── */
        .dt-card {
          background: #fff;
          border-radius: 12px;
          border: 1.5px solid ${T.border};
          padding: 14px 16px;
          margin-bottom: 10px;
          ${rowClickable ? 'cursor: pointer;' : ''}
          transition: background 0.1s;
        }
        .dt-card:hover { background: ${T.cream}; }
        .dt-card-row {
          display: flex; justify-content: space-between;
          align-items: center; padding: 7px 0;
        }
        .dt-card-row + .dt-card-row { border-top: 1px solid ${T.border}; }
        .dt-card-key {
          font-family: ${T.font}; font-size: 0.67rem; font-weight: 700;
          letter-spacing: 0.09em; text-transform: uppercase;
          color: ${T.muted}; flex-shrink: 0; margin-right: 12px;
        }
        .dt-card-val {
          font-family: ${T.font}; font-size: 0.82rem;
          color: ${T.text}; text-align: right; min-width: 0;
        }

        /* ── search input focus ── */
        .dt-search:focus { border-color: ${T.brand} !important; outline: none; }
      `}</style>

      {/* ── Internal search bar ── */}
      {searchable && externalSearch === undefined && (
        <div style={{ marginBottom: 14, position: 'relative', maxWidth: 260 }}>
          <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: T.muted, fontSize: '0.75rem', pointerEvents: 'none' }} />
          <input
            className="dt-search"
            value={internalSearch}
            onChange={e => { setInternalSearch(e.target.value); setPage(1); }}
            placeholder={searchPlaceholder}
            style={{ paddingLeft: 32, paddingRight: 12, paddingTop: 8, paddingBottom: 8, width: '100%', boxSizing: 'border-box', borderRadius: 9, border: `1.5px solid ${T.border}`, background: '#fff', fontFamily: T.font, fontSize: '0.8rem', color: T.text, transition: 'border-color 0.15s' }}
          />
        </div>
      )}

      {/* ── Loading ── */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 64, color: T.muted }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '1.5rem' }} />
          <p style={{ marginTop: 12, fontFamily: T.font, fontSize: '0.82rem', margin: '12px 0 0' }}>Loading…</p>
        </div>

      /* ── Empty ── */
      ) : data.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '56px 24px', background: '#fff', borderRadius: 16, border: `1.5px solid ${T.border}` }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: T.sand, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <i className={`fa-solid ${emptyIcon}`} style={{ fontSize: '1.4rem', color: T.muted }} />
          </div>
          <p style={{ fontFamily: T.font, fontSize: '0.84rem', color: T.muted, margin: 0 }}>{emptyText}</p>
        </div>

      ) : (
        <>
          {/* ══ DESKTOP TABLE ══════════════════════════════════════ */}
          <div className="dt-desktop-wrap" style={{ background: '#fff', borderRadius: 16, border: `1.5px solid ${T.border}`, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: T.font }}>
              <thead>
                <tr style={{ background: T.cream, borderBottom: `1.5px solid ${T.border}` }}>
                  {columns.map(col => (
                    <th
                      key={col.key}
                      style={{ padding: '12px 18px', textAlign: col.align || 'left', fontSize: '0.67rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: sort.key === col.key ? T.brand : T.muted, whiteSpace: 'nowrap', width: col.width }}
                    >
                      {col.sortable ? (
                        <button
                          className="dt-sort-btn"
                          onClick={() => toggleSort(col.key)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: T.font, fontSize: '0.67rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: sort.key === col.key ? T.brand : T.muted, display: 'inline-flex', alignItems: 'center', gap: 5, padding: 0 }}
                        >
                          {col.label}
                          <i
                            className={`fa-solid ${sort.key === col.key ? (sort.dir === 'asc' ? 'fa-sort-up' : 'fa-sort-down') : 'fa-sort'}`}
                            style={{ fontSize: '0.58rem', opacity: sort.key === col.key ? 1 : 0.45 }}
                          />
                        </button>
                      ) : col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map((row, idx) => {
                  const key = row[rowKey] ?? idx;
                  return (
                    <tr
                      key={key}
                      className="dt-tr"
                      onClick={rowClickable ? () => onRowClick(row) : undefined}
                      onMouseEnter={() => setHovRow(key)}
                      onMouseLeave={() => setHovRow(null)}
                      style={{ borderBottom: idx === paginated.length - 1 ? 'none' : `1px solid ${T.border}` }}
                    >
                      {columns.map(col => (
                        <td
                          key={col.key}
                          style={{ padding: '13px 18px', fontSize: '0.84rem', color: T.text, textAlign: col.align || 'left', background: hovRow === key ? T.cream : 'transparent', transition: 'background 0.1s', whiteSpace: col.noWrap ? 'nowrap' : undefined }}
                        >
                          {col.render ? col.render(row) : (row[col.key] ?? '—')}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ══ MOBILE CARDS ═══════════════════════════════════════ */}
          <div className="dt-mobile-list" style={{ flexDirection: 'column' }}>
            {paginated.map((row, idx) => {
              const key = row[rowKey] ?? idx;
              return (
                <div
                  key={key}
                  className="dt-card"
                  onClick={rowClickable ? () => onRowClick(row) : undefined}
                  style={{ flexDirection: 'column' }}
                >
                  {mobileCols.map(col => (
                    <div key={col.key} className="dt-card-row">
                      <span className="dt-card-key">{col.label || '·'}</span>
                      <span className="dt-card-val">
                        {col.render ? col.render(row) : (row[col.key] ?? '—')}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          {/* ══ PAGINATION ═════════════════════════════════════════ */}
          {showPagination && totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, flexWrap: 'wrap', gap: 10 }}>
              <span style={{ fontFamily: T.font, fontSize: '0.74rem', color: T.muted }}>
                {filtered.length} result{filtered.length !== 1 ? 's' : ''}
                {totalPages > 1 && ` · Page ${safePage} of ${totalPages}`}
              </span>
              <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                <button className="dt-pg-btn" onClick={() => setPage(1)} disabled={safePage === 1}>
                  <i className="fa-solid fa-angles-left" style={{ fontSize: '0.65rem' }} />
                </button>
                <button className="dt-pg-btn" onClick={() => setPage(p => p - 1)} disabled={safePage === 1}>
                  <i className="fa-solid fa-angle-left" style={{ fontSize: '0.65rem' }} />
                </button>
                {pageWindow.map(p => (
                  <button key={p} className={`dt-pg-btn${safePage === p ? ' active' : ''}`} onClick={() => setPage(p)}>
                    {p}
                  </button>
                ))}
                <button className="dt-pg-btn" onClick={() => setPage(p => p + 1)} disabled={safePage === totalPages}>
                  <i className="fa-solid fa-angle-right" style={{ fontSize: '0.65rem' }} />
                </button>
                <button className="dt-pg-btn" onClick={() => setPage(totalPages)} disabled={safePage === totalPages}>
                  <i className="fa-solid fa-angles-right" style={{ fontSize: '0.65rem' }} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}