/* ═══════════════════════════════════════════════════════════
   Afro Link — Shared Design Tokens
   src/styles/designTokens.js

   Usage:
     // pages/vendor/*
     import { T, formatPrice, STATUS_BADGE } from '../../styles/designTokens';

     // pages/*
     import { T, formatPrice, STATUS_BADGE } from '../styles/designTokens';
   ═══════════════════════════════════════════════════════════ */

/* ─── Colour + typography tokens ───────────────────────────
   All CSS variable references stay as-is so the runtime theme
   (--brand, --brand-dark, etc.) can be overridden per-env.
   ───────────────────────────────────────────────────────── */
export const T = {
  brand:   '#7B3A10',
  brandHex: '#7B3A10',
  cream:   '#FDFAF6',
  sand:    '#F5EFE6',
  border:  '#EAE2D8',
  muted:   '#A89A8A',
  text:    '#1C1410',
  green:   '#1B6B45',
  greenBg: '#EAF5EE',
  yellow:  '#B45309',
  yellowBg:'#FEF3C7',
  red:     '#B91C1C',
  redBg:   '#FEE2E2',
  grey:    '#6B7280',
  greyBg:  '#F3F4F6',
  blue:    '#1565C0',
  blueBg:  '#E3F2FD',
  font:    "'Poppins', sans-serif",
  serif:   "'Playfair Display', serif",
  radius:  12,
};

/* ─── Currency formatter ────────────────────────────────────
   Uses Intl.NumberFormat with narrowSymbol so each currency
   renders its native glyph:
     CAD → CA$   USD → $    GBP → £    EUR → €
     NGN → ₦     GHS → GH₵  KES → KSh  ZAR → R

   Falls back to "CODE amount" if the runtime doesn't know
   the code (e.g. very old Safari).
   ─────────────────────────────────────────────────────────── */
export function formatPrice(amount, currency = 'CAD') {
  try {
    return new Intl.NumberFormat('en', {
      style:                 'currency',
      currency,
      currencyDisplay:       'narrowSymbol',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${Number(amount).toFixed(2)}`;
  }
}

/* ─── Order / item status → badge colour key ────────────────
   Maps every status string to an al-badge colour class.
   ─────────────────────────────────────────────────────────── */
export const STATUS_BADGE = {
  // order statuses
  pending:   'yellow',
  confirmed: 'blue',
  preparing: 'yellow',
  ready:     'blue',
  shipped:   'blue',
  delivered: 'green',
  cancelled: 'red',
  // payment statuses
  paid:      'green',
  unpaid:    'yellow',
  refunded:  'grey',
  // product / generic
  active:    'green',
  inactive:  'grey',
};

/* ─── Badge colour map (for pages that build badges inline) ──
   Mirrors the al-badge classes so inline-styled components
   can look up bg + text colours without duplicating values.
   ─────────────────────────────────────────────────────────── */
export const BADGE_STYLE = {
  green:  { bg: T.greenBg,  color: T.green,  dot: '#22c55e' },
  yellow: { bg: T.yellowBg, color: T.yellow, dot: '#f59e0b' },
  red:    { bg: T.redBg,    color: T.red,    dot: '#ef4444' },
  blue:   { bg: T.blueBg,   color: T.blue,   dot: '#3b82f6' },
  grey:   { bg: T.greyBg,   color: T.grey,   dot: '#9ca3af' },
};