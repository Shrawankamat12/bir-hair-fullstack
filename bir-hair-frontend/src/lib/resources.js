import { api } from './api';

export const authApi = {
  // Current logged-in user
  me: () => api.get('/auth/me'),

  // Normal login
  login: (payload) => api.post('/auth/login', payload),

  // Normal registration
  register: (payload) => api.post('/auth/register', payload),

  // Logout
  logout: () => api.post('/auth/logout'),

  // Forgot password
  forgotPassword: (email) =>
    api.post('/auth/forgot-password', { email }),

  // Reset password
  resetPassword: (payload) =>
    api.post('/auth/reset-password', payload),
};

export const productsApi = {
  list: (query) => api.get('/products', query),
  get: (idOrSlug) => api.get(`/products/${idOrSlug}`),
  byBadge: (badge) =>
    api.get(`/products/badge/${encodeURIComponent(badge)}`),
  byFlag: (flag, limit) =>
    api.get(
      `/products/flag/${flag}`,
      limit ? { limit } : undefined
    ),
};

export const categoriesApi = {
  list: () => api.get('/categories'),
};

export const subcategoriesApi = {
  list: (categoryId) =>
    api.get(
      '/subcategories',
      categoryId ? { categoryId } : undefined
    ),
};

export const brandsApi = {
  list: () => api.get('/brands'),
};

export const collectionsApi = {
  list: () => api.get('/collections'),
};

export const attributesApi = {
  list: (type) =>
    api.get(
      '/attributes',
      type ? { type } : undefined
    ),
};

export const siteContentApi = {
  get: () => api.get('/site-content'),
};

// Public homepage hero carousel config (active slides only) — managed in
// admin → Hero Slider. Slide 1 content still comes from siteContent.hero.
export const heroSliderApi = {
  get: () => api.get('/hero-slider'),
};

export const blogsApi = {
  list: (category) =>
    api.get(
      '/blogs',
      category ? { category } : undefined
    ),

  get: (slug) => api.get(`/blogs/${slug}`),
};

export const faqsApi = {
  list: () => api.get('/faqs'),
};

export const testimonialsApi = {
  list: () => api.get('/testimonials'),
};

export const bannersApi = {
  list: (placement) =>
    api.get(
      '/banners',
      placement ? { placement } : undefined
    ),
};

export const reviewsApi = {
  forProduct: (productId) =>
    api.get(`/reviews/product/${productId}`),

  create: (payload) =>
    api.post('/reviews', payload),
};

export const cartApi = {
  get: () => api.get('/cart'),

  add: (productId, qty = 1, variantId = null) =>
    api.post('/cart', {
      productId,
      qty,
      variantId,
    }),

  update: (
    productId,
    qty,
    variantId = null
  ) =>
    api.put(`/cart/${productId}`, {
      qty,
      variantId,
    }),

  remove: (
    productId,
    variantId = null
  ) =>
    api.del(`/cart/${productId}`, {
      variantId,
    }),

  clear: () => api.del('/cart'),
};

export const wishlistApi = {
  get: () => api.get('/wishlist'),

  toggle: (productId) =>
    api.post('/wishlist/toggle', {
      productId,
    }),
};

export const couponsApi = {
  apply: (code, subtotal) =>
    api.post('/coupons/apply', {
      code,
      subtotal,
    }),
};

export const ordersApi = {
  create: (payload) =>
    api.post('/orders', payload),

  mine: () =>
    api.get('/orders/my'),

  get: (idOrOrderNumber) =>
    api.get(`/orders/${idOrOrderNumber}`),
};

export const paymentsApi = {
  options: () => api.get('/payments/options'),
  orderInfo: (orderNumber) => api.get(`/payments/orders/${encodeURIComponent(orderNumber)}`),
  submitReference: (orderNumber, payload) => api.post(`/payments/orders/${encodeURIComponent(orderNumber)}/reference`, payload),
  status: () =>
    api.get('/payments/status'),
};

// Public, read-only storefront config: shipping thresholds/rates, tax
// rate, COD availability — set by admins in Settings, read dynamically
// instead of ever being hardcoded on the frontend.
export const settingsApi = {
  get: () => api.get('/settings'),
};

export const usersApi = {
  updateProfile: (payload) =>
    api.put('/users/profile', payload),

  addAddress: (payload) =>
    api.post('/users/addresses', payload),

  updateAddress: (addressId, payload) =>
    api.put(
      `/users/addresses/${addressId}`,
      payload
    ),

  deleteAddress: (addressId) =>
    api.del(`/users/addresses/${addressId}`),
};

export const contactApi = {
  submit: (payload) =>
    api.post('/contact', payload),
};

export const wholesaleApi = {
  submit: (payload) =>
    api.post('/wholesale', payload),
};

export const newsletterApi = {
  subscribe: (email) =>
    api.post('/newsletter/subscribe', { email }),
};