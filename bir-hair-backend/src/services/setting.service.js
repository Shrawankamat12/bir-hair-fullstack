const { settingRepository } = require('../repositories');
const AppError = require('../utils/AppError');

class SettingService {
  async get() {
    let settings = await settingRepository.model.findOne();
    if (!settings) {
      settings = await settingRepository.create({
        // Seed from .env on first run so the admin panel shows something
        // sensible before anyone has saved Settings manually.
        bluevinePaymentLink: process.env.BLUEVINE_PAYMENT_LINK || '',
      });
    }
    return settings;
  }

  async update(payload) {
    const allowedCurrencies = ['INR', 'USD'];
    for (const field of ['catalogCurrency', 'checkoutCurrency']) {
      if (payload[field] !== undefined && !allowedCurrencies.includes(String(payload[field]).toUpperCase())) {
        throw new AppError(`${field} must be INR or USD.`, 400);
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

      freeShippingThreshold: settings.freeShippingThreshold ?? 15000,
      flatShippingRate: settings.flatShippingRate ?? 15,
      expressShippingRate: settings.expressShippingRate ?? 999,

      taxRate: settings.taxRate ?? 0,
      taxLabel: settings.taxLabel || 'GST',

      codEnabled: settings.codEnabled !== false,
      catalogCurrency: settings.catalogCurrency || 'INR',
      checkoutCurrency: settings.checkoutCurrency || 'USD',
      catalogToCheckoutRate: settings.catalogToCheckoutRate ?? null,

      facebook: settings.facebook, instagram: settings.instagram,
      twitter: settings.twitter, youtube: settings.youtube, whatsapp: settings.whatsapp,
    };
  }
}

module.exports = new SettingService();