export const DISPLAY_CURRENCY = 'USD';
export const CURRENCY_SETTINGS_KEY = 'bir-hair-currency-settings';

export function readCurrencySettings() {
  if (typeof window === 'undefined') return {};
  try {
    const stored = window.localStorage.getItem(CURRENCY_SETTINGS_KEY);
    const settings = stored ? JSON.parse(stored) : {};
    return {
      ...settings,
      catalogToCheckoutRate: settings.catalogToCheckoutRate ?? 0.012,
    };
  } catch {
    return {};
  }
}

export function persistCurrencySettings(settings = {}) {
  if (typeof window === 'undefined') return;
  const safeSettings = {
    catalogCurrency: String(settings.catalogCurrency || 'INR').toUpperCase(),
    checkoutCurrency: DISPLAY_CURRENCY,
    catalogToCheckoutRate: settings.catalogToCheckoutRate ?? 0.012,
  };
  try {
    window.localStorage.setItem(CURRENCY_SETTINGS_KEY, JSON.stringify(safeSettings));
  } catch {
    // Currency correctness does not depend on browser storage; API settings remain authoritative.
  }
}

export function moneyExact(value, currency = DISPLAY_CURRENCY) {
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
  const rate = catalogCurrency === DISPLAY_CURRENCY
    ? 1
    : Number(settings.catalogToCheckoutRate);

  if (Number.isFinite(rate) && rate > 0) {
    return moneyExact(Number(value) * rate, DISPLAY_CURRENCY);
  }
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '—';
  if (catalogCurrency === 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  }
  return 'USD pricing unavailable';
}

export function formatOrderAmount(value, sourceCurrency = DISPLAY_CURRENCY, settings = {}) {
  const currency = String(sourceCurrency || settings.catalogCurrency || 'INR').toUpperCase();
  if (currency === DISPLAY_CURRENCY) return moneyExact(value, DISPLAY_CURRENCY);
  if (currency === String(settings.catalogCurrency || 'INR').toUpperCase()) {
    return formatCatalogAmount(value, settings);
  }
  if (currency === 'INR' && Number.isFinite(Number(settings.catalogToCheckoutRate)) && Number(settings.catalogToCheckoutRate) > 0) {
    return moneyExact(Number(value) * Number(settings.catalogToCheckoutRate), DISPLAY_CURRENCY);
  }
  return 'USD pricing unavailable';
}
