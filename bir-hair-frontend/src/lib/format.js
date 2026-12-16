export const rupee = (n) => '₹' + (n || 0).toLocaleString('en-IN');

export function moneyExact(value, currency = 'USD') {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCatalogAmount(value, settings = {}) {
  const catalogCurrency = String(settings.catalogCurrency || 'INR').toUpperCase();
  const checkoutCurrency = String(settings.checkoutCurrency || 'USD').toUpperCase();
  const rate = catalogCurrency === checkoutCurrency
    ? 1
    : Number(settings.catalogToCheckoutRate);

  if (Number.isFinite(rate) && rate > 0) {
    return moneyExact(Number(value) * rate, checkoutCurrency);
  }
  return moneyExact(value, catalogCurrency);
}
