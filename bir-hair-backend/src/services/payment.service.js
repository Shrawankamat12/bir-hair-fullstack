const AppError = require('../utils/AppError');
const { orderRepository } = require('../repositories');
const settingService = require('./setting.service');

const roundMoney = (amount) => Math.round((Number(amount) + Number.EPSILON) * 100) / 100;

function paymentUrl(method, link, amount, currency) {
  if (!link || method !== 'paypal') return link || '';

  try {
    const url = new URL(link);
    if (url.hostname.toLowerCase() !== 'paypal.me') return link;
    return `${url.origin}${url.pathname.replace(/\/+$/, '')}/${roundMoney(amount).toFixed(2)}${currency}`;
  } catch {
    return link;
  }
}

class PaymentService {
  async getOptions() {
    const settings = await settingService.get();
    const catalogCurrency = String(settings.catalogCurrency || 'INR').toUpperCase();
    const currency = 'USD';
    const conversionRate = catalogCurrency === currency
      ? 1
      : Number(settings.catalogToCheckoutRate);
    const currencyConfigured = Number.isFinite(conversionRate) && conversionRate > 0;

    return {
      currency,
      catalogCurrency,
      conversionRate: currencyConfigured ? conversionRate : null,
      currencyConfigured,
      configurationMessage: currencyConfigured
        ? ''
        : `Set the conversion rate from ${catalogCurrency} to ${currency} in Admin Settings before accepting checkout orders.`,
      codEnabled: settings.codEnabled !== false,
      methods: [
        {
          id: 'paypal',
          enabled: settings.paypalEnabled !== false && Boolean(settings.paypalPaymentLink) && currencyConfigured && currency === 'USD',
          link: settings.paypalPaymentLink || '',
          feePercent: Number(settings.paypalFeePercent ?? 8.5),
        },
        {
          id: 'hold_llc',
          enabled: settings.holdLlcEnabled !== false && Boolean(settings.holdLlcPaymentLink) && currencyConfigured && currency === 'USD',
          link: settings.holdLlcPaymentLink || '',
          feePercent: 0,
        },
      ],
    };
  }

  async getConfiguredMethod(method) {
    const options = await this.getOptions();
    const configured = options.methods.find((item) => item.id === method);
    if (!configured?.enabled) {
      throw new AppError('This payment method is not currently available.', 400);
    }
    return { ...configured, currency: options.currency, conversionRate: options.conversionRate };
  }

  async getOrderInfo(orderNumber, user) {
    const order = await orderRepository.model.findOne({ orderNumber });
    if (!order || !user?._id || String(order.user) !== String(user._id)) {
      throw new AppError('Order not found', 404);
    }
    if (!['paypal', 'hold_llc'].includes(order.payment?.method)) {
      throw new AppError('This order does not use a supported external payment method.', 400);
    }

    const payment = order.payment;
    const currency = payment.currency || order.pricing?.currency || 'USD';
    const baseAmount = Number(payment.baseAmount ?? order.pricing?.grandTotal ?? 0);
    const feeAmount = Number(payment.feeAmount || 0);
    const payableAmount = Number(payment.payableAmount ?? roundMoney(baseAmount + feeAmount));
    const methodLabel = payment.method === 'paypal' ? 'PayPal' : 'Hold LLC';
    const link = payment.paymentLinkSnapshot || '';

    return {
      method: payment.method,
      methodLabel,
      currency,
      baseAmount,
      feePercent: Number(payment.feePercent || 0),
      feeAmount,
      payableAmount,
      link,
      payUrl: paymentUrl(payment.method, link, payableAmount, currency),
      status: payment.status,
      reference: payment.paymentReference || '',
    };
  }

  async submitReference(orderNumber, user, { email, reference } = {}) {
    const order = await orderRepository.model.findOne({ orderNumber });
    if (!order || !user?._id || String(order.user) !== String(user._id)) {
      throw new AppError('Order not found', 404);
    }
    if (!['paypal', 'hold_llc'].includes(order.payment?.method)) {
      throw new AppError('This order does not accept an external payment reference.', 400);
    }
    if (
      String(order.customerEmail || '').toLowerCase() !== String(user.email || '').toLowerCase()
      || String(email || '').trim().toLowerCase() !== String(user.email || '').toLowerCase()
    ) {
      throw new AppError('The email does not match this order.', 403);
    }
    if (order.payment.status === 'paid') {
      throw new AppError('This order is already marked as paid.', 409);
    }

    const cleanReference = String(reference || '').trim();
    if (cleanReference.length < 3 || cleanReference.length > 120) {
      throw new AppError('Payment reference must be between 3 and 120 characters.', 400);
    }

    order.payment.paymentReference = cleanReference;
    order.payment.status = 'awaiting_verification';
    await order.save();

    return { status: order.payment.status };
  }

  async _getLegacyLink() {
    const settings = await settingService.get();
    return settings.bluevinePaymentLink || process.env.BLUEVINE_PAYMENT_LINK || '';
  }

  async isConfigured() {
    return Boolean(await this._getLegacyLink());
  }

  async getPaymentLink() {
    return this._getLegacyLink();
  }
}

module.exports = new PaymentService();
