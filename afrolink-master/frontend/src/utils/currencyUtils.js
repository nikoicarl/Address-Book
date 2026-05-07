/**
 * currencyUtils.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Shared helpers for currency formatting across all vendor pages.
 *
 * The schema stores currency as a CHAR(3) ISO code in three places:
 *   • profiles.currency          → vendor's preferred / payout currency
 *   • orders.currency            → currency the buyer was charged in
 *   • products.currency          → currency the product is priced in
 *
 * Always prefer the record-level code (o.currency / p.currency) over the
 * vendor profile currency so multi-currency storefronts work correctly.
 * Fall back to the vendor profile currency, then to 'CAD'.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/**
 * Format a numeric amount as a localised currency string.
 *
 * @param {number|string} amount
 * @param {string}        currency  ISO 4217 code, e.g. 'CAD', 'NGN'
 * @returns {string}  e.g. "CA$1,234.56"  |  "₦45,000.00"
 *
 * Uses Intl.NumberFormat so symbols, grouping separators and decimal
 * conventions are all handled automatically for every supported currency.
 */
export function formatPrice(amount, currency = 'CAD') {
  const value = parseFloat(amount) || 0;
  try {
    return new Intl.NumberFormat('en-CA', {
      style:                 'currency',
      currency:              currency || 'CAD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    // Graceful fallback if an unrecognised currency code slips through
    return `${currency} ${value.toFixed(2)}`;
  }
}

/**
 * Format a price compactly for stat cards (no cents when the value is large).
 *
 * @param {number|string} amount
 * @param {string}        currency
 * @returns {string}  e.g. "CA$1,234"  |  "₦45,000"
 */
export function formatPriceCompact(amount, currency = 'CAD') {
  const value = parseFloat(amount) || 0;
  try {
    return new Intl.NumberFormat('en-CA', {
      style:                 'currency',
      currency:              currency || 'CAD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency} ${Math.round(value).toLocaleString()}`;
  }
}