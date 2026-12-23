const { settingRepository } = require('../repositories');
const AppError = require('../utils/AppError');
const validateSeoFields = require('../utils/seo-fields');

const DEFAULT_INR_TO_USD_RATE = 0.012;

class SettingService {
  async get() {
    let settings = await settingRepository.model.findOne();
    if (!settings) {
      settings = await settingRepository.create({
        // Seed from .env on first run so the admin panel shows something
        // sensible before anyone has saved Settings manually.
        bluevinePaymentLink: process.env.BLUEVINE_PAYMENT_LINK || '',
        catalogToCheckoutRate: DEFAULT_INR_TO_USD_RATE,
      });
    } else if (
      String(settings.catalogCurrency || 'INR').toUpperCase() === 'INR'
      && !(Number(settings.catalogToCheckoutRate) > 0)
    ) {
      settings.catalogToCheckoutRate = DEFAULT_INR_TO_USD_RATE;
      await settings.save();
    }
    return settings;
  }

  async update(payload) {
    validateSeoFields(payload);
    if (payload.catalogCurrency !== undefined && !['INR', 'USD'].includes(String(payload.catalogCurrency).toUpperCase())) {
      throw new AppError('catalogCurrency must be INR or USD.', 400);
    }
    if (payload.checkoutCurrency !== undefined && String(payload.checkoutCurrency).toUpperCase() !== 'USD') {
      throw new AppError('Customer checkout currency must be USD.', 400);
    }

    if (payload.seoCanonicalBase) {
      try {
        const canonical = new URL(payload.seoCanonicalBase);
        if (canonical.protocol !== 'https:' || canonical.pathname !== '/' || canonical.search || canonical.hash) {
          throw new Error('Invalid canonical origin');
        }
      } catch {
        throw new AppError('seoCanonicalBase must be an HTTPS site origin without a path.', 400);
      }
    }

    if (payload.catalogToCheckoutRate !== undefined && payload.catalogToCheckoutRate !== '') {
      const rate = Number(payload.catalogToCheckoutRate);
      if (!Number.isFinite(rate) || rate <= 0) {
        throw new AppError('Currency conversion rate must be a positive number.', 400);
      }
    }

    if (payload.paypalFeePercent !== undefined) {
      const fee = Number(payload.paypalFeePercent);
      if (!Number.isFinite(fee) || fee < 0 || fee > 100) {
        throw new AppError('PayPal fee percentage must be between 0 and 100.', 400);
      }
    }

    for (const field of ['paypalPaymentLink', 'holdLlcPaymentLink']) {
      if (!payload[field]) continue;
      try {
        if (new URL(payload[field]).protocol !== 'https:') throw new Error('Invalid protocol');
      } catch {
        throw new AppError(`${field} must be a valid HTTPS URL.`, 400);
      }
    }

    let settings = await settingRepository.model.findOne();
    if (!settings) settings = await settingRepository.create(payload);
    else settings = await settingRepository.updateById(settings._id, payload);
    return settings;
  }

  /**
   * Storefront-safe subset of Settings — used by the public /settings
   * endpoint so the frontend can read shipping/tax/payment-link config
   * without exposing SMTP/SMS credentials or other admin-only fields.
   */
  async getPublic() {
    const settings = await this.get();

    return {
      storeName: settings.storeName,
      storeEmail: settings.storeEmail,
      storePhone: settings.storePhone,
      storeAddress: settings.storeAddress,
      logo: settings.logo,
      favicon: settings.favicon,
      seoTitle: settings.seoTitle,
      seoDescription: settings.seoDescription,
      seoKeywords: settings.seoKeywords,
      seoShareImage: settings.seoShareImage,
      seoCanonicalBase: settings.seoCanonicalBase,
      seoNoIndex: settings.seoNoIndex === true,

      freeShippingThreshold: settings.freeShippingThreshold ?? 15000,
      flatShippingRate: settings.flatShippingRate ?? 15,
      expressShippingRate: settings.expressShippingRate ?? 999,

      taxRate: settings.taxRate ?? 0,
      taxLabel: settings.taxLabel || 'GST',

      codEnabled: settings.codEnabled !== false,
      catalogCurrency: settings.catalogCurrency || 'INR',
      checkoutCurrency: 'USD',
      catalogToCheckoutRate: settings.catalogToCheckoutRate ?? DEFAULT_INR_TO_USD_RATE,

      facebook: settings.facebook, instagram: settings.instagram,
      twitter: settings.twitter, youtube: settings.youtube, whatsapp: settings.whatsapp,
    };
  }
}

module.exports = new SettingService();