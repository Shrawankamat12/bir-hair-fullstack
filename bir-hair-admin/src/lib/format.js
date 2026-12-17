// Backend jab Cloudinary configured nahi hota, to image ka path "/uploads/xyz.jpg"
// (relative) return karta hai — yeh backend server ke against resolve hona chahiye,
// admin app ke apne origin ke against nahi. Isi wajah se image broken dikh rahi thi.
const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL ||
  'https://bir-hair-fullstack.onrender.com/api/v1'
).replace(/\/api\/v1\/?$/, '');

const CURRENCY_SETTINGS_KEY = 'bir-hair-currency-settings';

let currencySettings = readCurrencySettings();

function readCurrencySettings() {
  try {
    const stored = localStorage.getItem(CURRENCY_SETTINGS_KEY);
    const settings = stored ? JSON.parse(stored) : {};
    return {
      catalogCurrency: settings.catalogCurrency || 'INR',
      checkoutCurrency: 'USD',
      catalogToCheckoutRate: settings.catalogToCheckoutRate ?? 0.012,
    };
  } catch {
    return { catalogCurrency: 'INR', checkoutCurrency: 'USD', catalogToCheckoutRate: 0.012 };
  }
}

export function configureCurrency(settings = {}) {
  currencySettings = {
    catalogCurrency: String(settings.catalogCurrency || 'INR').toUpperCase(),
    checkoutCurrency: 'USD',
    catalogToCheckoutRate: settings.catalogToCheckoutRate ?? 0.012,
  };
  try {
    localStorage.setItem(CURRENCY_SETTINGS_KEY, JSON.stringify(currencySettings));
  } catch {
    // The backend setting remains authoritative when browser storage is unavailable.
  }
}

export function getCurrencySettings() {
  return currencySettings;
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (/^(https?:)?\/\//i.test(url) || url.startsWith('data:') || url.startsWith('blob:')) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function formatCurrency(value, currency = 'USD') {
  const n = Number(value || 0);
  const sourceCurrency = String(currency || 'USD').toUpperCase();
  const amount = sourceCurrency === 'USD'
    ? n
    : sourceCurrency === currencySettings.catalogCurrency
      ? n * Number(currencySettings.catalogToCheckoutRate)
      : sourceCurrency === 'INR'
        ? n * Number(currencySettings.catalogToCheckoutRate)
        : NaN;
  if (!Number.isFinite(amount) || (sourceCurrency !== 'USD' && !(Number(currencySettings.catalogToCheckoutRate) > 0))) {
    return 'USD pricing unavailable';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(value, opts = {}) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', ...opts });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function stockStatus(stock, minStock = 5) {
  const s = Number(stock || 0);
  if (s <= 0) return 'out';
  if (s <= minStock) return 'low';
  return 'ok';
}