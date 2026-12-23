const mongoose = require('mongoose');

// Singleton document — one Settings row for the whole store. Flat field
// names deliberately mirror the admin panel's Settings.jsx form exactly,
// so no field-mapping layer is needed between frontend and backend.
const settingSchema = new mongoose.Schema({
  // General
  storeName: String, storeEmail: String, storePhone: String, storeAddress: String,
  logo: String, favicon: String,
  // SEO
  seoTitle: String, seoDescription: String, seoKeywords: String,
  seoShareImage: String, seoCanonicalBase: String,
  seoNoIndex: { type: Boolean, default: false },
  // Shipping
  freeShippingThreshold: { type: Number, default: 15000 },
  flatShippingRate: { type: Number, default: 15 },
  expressShippingRate: { type: Number, default: 999 },
  shippingZones: String,
  // Payment
  paymentGateway: { type: String, default: 'Bluevine Payment Link' },
  bluevinePaymentLink: String,
  paypalPaymentLink: { type: String, default: 'https://paypal.me/Blessinghairexports' },
  paypalFeePercent: { type: Number, min: 0, max: 100, default: 8.5 },
  paypalEnabled: { type: Boolean, default: true },
  holdLlcPaymentLink: { type: String, default: 'https://pay.airwallex.com/ushho1iz3key' },
  holdLlcEnabled: { type: Boolean, default: true },
  catalogCurrency: { type: String, enum: ['INR', 'USD'], default: 'INR', trim: true, uppercase: true },
  checkoutCurrency: { type: String, enum: ['INR', 'USD'], default: 'USD', trim: true, uppercase: true },
  catalogToCheckoutRate: { type: Number, min: 0, default: 0.012 },
  codEnabled: { type: Boolean, default: true },
  // Tax
  taxRate: { type: Number, default: 0 }, taxLabel: { type: String, default: 'GST' },
  // Email
  smtpHost: String, smtpPort: String, smtpUser: String, smtpFrom: String,
  // SMS
  smsProvider: String, smsApiKey: String,
  // Social
  facebook: String, instagram: String, twitter: String, youtube: String, whatsapp: String,
}, { timestamps: true });

module.exports = mongoose.model('Setting', settingSchema);