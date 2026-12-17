const BaseService = require('./base.service');
const AppError = require('../utils/AppError');
const { orderRepository, productRepository, inventoryLogRepository } = require('../repositories');
const generateOrderNumber = require('../utils/generateOrderNumber');
const settingService = require('./setting.service');
const paymentService = require('./payment.service');
const couponService = require('./coupon.service');
const cartService = require('./cart.service');
const { buildPricedOrderItem } = require('../utils/product-availability');

// Order statuses that mean "the stock is really gone" vs statuses that
// mean "give it back". Used to decide whether a status change should
// restock inventory, and to make that restock idempotent.
const RESTOCK_STATUSES = ['cancelled', 'returned'];

class OrderService extends BaseService {
  constructor() {
    super(orderRepository, 'Order');
  }

  /** Reads the live Settings document and turns it into the shipping charge for this order. */
  async _computeShipping(shippingMethod, subtotal, settings) {
    if (shippingMethod === 'express') {
      return settings.expressShippingRate ?? 999;
    }
    const threshold = settings.freeShippingThreshold ?? 15000;
    const flatRate = settings.flatShippingRate ?? 15;
    return subtotal > threshold ? 0 : flatRate;
  }

  async _buildCatalogItems(items) {
    const seen = new Set();
    const catalogItems = [];

    for (const item of items) {
      const quantity = Number(item.quantity ?? item.qty);
      const productId = String(item.productId || '');
      const variantId = item.variantId || null;
      const key = `${productId}:${variantId || ''}`;
      if (seen.has(key)) {
        throw new AppError('Order contains duplicate product options. Please refresh your cart.', 400);
      }
      seen.add(key);

      const product = await productRepository.findById(productId);
      const variant = variantId
        ? product?.variants?.id?.(variantId) || product?.variants?.find?.((entry) => String(entry._id) === String(variantId))
        : null;
      catalogItems.push(buildPricedOrderItem(product, variant, quantity, variantId));
    }

    return catalogItems;
  }

  async _restoreReservedStock(items) {
    for (const item of items) {
      const filter = item.variantId
        ? { _id: item.productId, 'variants._id': item.variantId }
        : { _id: item.productId };
      const path = item.variantId ? 'variants.$.stock' : 'stock';
      try {
        const restored = await productRepository.model.findOneAndUpdate(
          filter,
          { $inc: { [path]: item.quantity } },
          { new: true }
        );
        if (!restored) {
          console.error(`Could not restore reserved stock for product ${item.productId}`);
        }
      } catch (error) {
        console.error(`Could not restore reserved stock for product ${item.productId}:`, error.message);
      }
    }
  }

  async _decrementStock(items) {
    const reserved = [];
    for (const item of items) {
      const filter = {
        _id: item.productId,
        isActive: { $ne: false },
        visibility: { $ne: 'hidden' },
      };
      const stockPath = item.variantId ? 'variants.$.stock' : 'stock';
      if (item.variantId) {
        filter.variants = { $elemMatch: { _id: item.variantId, stock: { $gte: item.quantity } } };
      } else {
        filter.stock = { $gte: item.quantity };
      }
      let updated;
      try {
        updated = await productRepository.model.findOneAndUpdate(
          filter,
          { $inc: { [stockPath]: -item.quantity } },
          { new: true }
        );
      } catch (error) {
        await this._restoreReservedStock(reserved);
        throw error;
      }

      if (!updated) {
        await this._restoreReservedStock(reserved);
        throw new AppError(`"${item.productName}" just became unavailable. Please refresh your cart and try again.`, 409);
      }

      const variant = item.variantId ? updated.variants.id(item.variantId) : null;
      reserved.push({ ...item, stockAfter: variant ? variant.stock : updated.stock });
    }
    return reserved;
  }

  async _recordStockChanges(items, orderId, userId) {
    for (const item of items) {
      try {
        await inventoryLogRepository.create({
          product: item.productId,
          delta: -item.quantity,
          reason: 'order',
          stockAfter: item.stockAfter,
          adjustedBy: userId,
          order: orderId,
        });
      } catch (error) {
        console.error('Could not write inventory log:', error.message);
      }
    }
  }

  /** Adds back stock for every item on an order — used when an order is cancelled/returned. */
  async _restockItems(order, userId) {
    for (const item of order.items || []) {
      const filter = item.variantId
        ? { _id: item.productId, 'variants._id': item.variantId }
        : { _id: item.productId };
      const stockPath = item.variantId ? 'variants.$.stock' : 'stock';
      const updated = await productRepository.model.findOneAndUpdate(
        filter,
        { $inc: { [stockPath]: item.quantity } },
        { new: true }
      );
      if (!updated) continue;

      const variant = item.variantId ? updated.variants.id(item.variantId) : null;
      await inventoryLogRepository.create({
        product: item.productId,
        delta: item.quantity,
        reason: 'return',
        stockAfter: variant ? variant.stock : updated.stock,
        adjustedBy: userId || undefined,
      }).catch((error) => console.error('Could not write inventory log:', error.message));
    }
  }

  async createOrder(user, payload) {
    const {
      items,
      billingAddress,
      shippingAddress,
      shippingMethod,
      paymentMethod,
      couponCode,
    } = payload;

    if (!user?._id) throw new AppError('Sign in before placing an order.', 401);
    if (!items?.length) throw new AppError('Order must contain at least one item', 400);
    const settings = await settingService.get();
    const paymentOptions = await paymentService.getOptions();
    if (!paymentOptions.currencyConfigured) {
      throw new AppError(paymentOptions.configurationMessage, 400);
    }

    const method = paymentMethod || payload.payment?.method || 'online';
    let paymentConfig = null;
    if (method === 'cod') {
      if (!paymentOptions.codEnabled) throw new AppError('Cash on Delivery is not currently available.', 400);
    } else if (method === 'online') {
      const link = await paymentService.getPaymentLink();
      if (!link) throw new AppError('Online payment is not currently configured.', 400);
      paymentConfig = { link, feePercent: 0 };
    } else {
      paymentConfig = await paymentService.getConfiguredMethod(method);
    }
    const currency = paymentOptions.currency;
    const conversionRate = paymentOptions.conversionRate;
    const convert = (amount) => Math.round((Number(amount) * conversionRate + Number.EPSILON) * 100) / 100;

    const catalogItems = await this._buildCatalogItems(items);

    const catalogSubtotal = catalogItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const catalogProductDiscount = catalogItems.reduce((sum, i) => sum + i.discount * i.quantity, 0);
    const catalogNetSubtotal = catalogSubtotal - catalogProductDiscount;

    let couponDiscount = 0;
    let couponPreview = null;
    if (couponCode) {
      couponPreview = await couponService.apply(couponCode, catalogNetSubtotal, user);
      couponDiscount = couponPreview.discount;
    }

    // Shipping + tax: read live from admin-configured Settings, not hardcoded numbers.
    const catalogTaxableAmount = Math.max(0, catalogNetSubtotal - couponDiscount);
    const subtotal = convert(catalogSubtotal);
    const productDiscount = convert(catalogProductDiscount);
    const convertedCouponDiscount = convert(couponDiscount);
    const taxableAmount = Math.max(0, convert(catalogTaxableAmount));
    const shippingCharge = convert(await this._computeShipping(shippingMethod, catalogTaxableAmount, settings));
    const tax = Math.round((taxableAmount * (settings.taxRate || 0) / 100 + Number.EPSILON) * 100) / 100;
    const grandTotal = Math.round((taxableAmount + shippingCharge + tax + Number.EPSILON) * 100) / 100;
    const feePercent = method === 'paypal' ? Number(paymentConfig.feePercent || 0) : 0;
    const feeAmount = Math.round((grandTotal * feePercent / 100 + Number.EPSILON) * 100) / 100;
    const payableAmount = Math.round((grandTotal + feeAmount + Number.EPSILON) * 100) / 100;
    const processedItems = catalogItems.map((item) => {
      const unitPrice = convert(item.unitPrice);
      const discount = convert(item.discount);
      const finalPrice = convert(item.finalPrice);
      return {
        ...item,
        unitPrice,
        discount,
        finalPrice,
        total: Math.round((finalPrice * item.quantity + Number.EPSILON) * 100) / 100,
      };
    });

    let order;
    let couponReservation = null;
    const reservedStock = await this._decrementStock(catalogItems);
    try {
      if (couponCode) {
        couponReservation = await couponService.redeem(couponCode, catalogNetSubtotal, user);
        if (couponReservation.discount !== couponPreview.discount) {
          await this._releaseCoupon(couponCode, couponReservation);
          couponReservation = null;
          throw new AppError('Coupon terms changed. Please reapply the coupon and try again.', 409);
        }
      }

      order = await this.repository.create({
        user: user._id,
        isGuest: false,
        customerName: user.name || shippingAddress?.fullName,
        customerEmail: user.email,
        customerPhone: user.phone || shippingAddress?.phone,

        orderNumber: generateOrderNumber(),
        orderSource: 'Website',
        orderStatus: 'pending',

        items: processedItems,

        billingAddress: billingAddress || shippingAddress,
        shippingAddress,

        pricing: {
          subtotal,
          productDiscount,
          couponCode: couponCode || undefined,
          couponDiscount: convertedCouponDiscount,
          shippingCharge,
          tax,
          taxRate: settings.taxRate || 0,
          currency,
          grandTotal,
        },

        payment: {
          method,
          status: 'pending',
          currency,
          baseAmount: grandTotal,
          feePercent,
          feeAmount,
          payableAmount,
          paymentLinkSnapshot: paymentConfig?.link || '',
        },

        shipping: {
          method: shippingMethod || 'standard',
        },

        isCOD: method === 'cod',
      });
    } catch (error) {
      await this._restoreReservedStock(reservedStock);
      if (couponReservation?.usageId) await this._releaseCoupon(couponCode, couponReservation);
      throw error;
    }

    await this._recordStockChanges(reservedStock, order._id, user._id);
    await cartService.clear(user._id).catch((error) => {
      console.error(`Order ${order.orderNumber} was placed but the cart could not be cleared:`, error.message);
    });

    return order;
  }

  async _releaseCoupon(code, reservation) {
    if (!reservation?.usageId) return;
    try {
      await couponService.release(code, reservation.usageId);
    } catch (error) {
      console.error(`Could not release coupon usage for ${code}:`, error.message);
    }
  }

  async getMyOrders(userId) {
    return this.repository.find({ user: userId }, { sort: '-createdAt' });
  }

  /**
   * Looks up an order by its Mongo _id or human orderNumber.
   *
   * `requestingUser` (optional) is the logged-in user making the request, if any —
   * passed in from `optionalAuth` for legacy guest tracking and logged-in customers.
   *
   * Ownership rule: if the order belongs to a registered account, only that
   * same account may view it. Legacy guest orders remain reachable by order
   * id/number. Mismatches return "Order not found" to avoid confirming that
   * another customer's order exists.
   *
   * Pass `{ bypassOwnership: true }` for internal/admin call sites (e.g. the
   * admin "ship order" action) where the caller has already been authorized
   * by admin middleware and isn't a storefront customer.
   */
  async getByIdOrOrderNumber(idOrNumber, requestingUser = null, { bypassOwnership = false } = {}) {
    const order = await this.repository.findOne({ $or: [{ _id: idOrNumber }, { orderNumber: idOrNumber }] });
    if (!order) throw new AppError('Order not found', 404);

    if (!bypassOwnership && order.user && (!requestingUser || String(order.user) !== String(requestingUser._id))) {
      throw new AppError('Order not found', 404);
    }

    return order;
  }

  /** Adds the fields the admin panel's Order Details/Invoice/Packing Slip/Shipping
   *  Label pages read directly (customerName/email/phone/timeline/shippingFee/discount)
   *  without renaming anything on the stored document. */
  decorate(orderDoc) {
    const order = orderDoc.toObject ? orderDoc.toObject() : orderDoc;
    const addr = order.shippingAddress || {};
    const pricing = order.pricing || {};
    return {
      ...order,
      customerName: order.user?.name || order.customerName || addr.fullName || 'Guest',
      email: order.user?.email || order.customerEmail || addr.email || '',
      phone: order.user?.phone || order.customerPhone || addr.phone || '',
      itemsCount: order.items?.length || 0,
      shippingFee: pricing.shippingCharge || 0,
      discount: (pricing.productDiscount || 0) + (pricing.couponDiscount || 0),
      timeline: order.statusHistory?.length
        ? order.statusHistory
        : [{ status: order.orderStatus, at: order.createdAt }],
    };
  }

  async listAll(status) {
    const filter = status ? { orderStatus: status } : {};
    const orders = await this.repository.find(filter, { sort: '-createdAt', populate: { path: 'user', select: 'name email phone' } });
    return orders.map((o) => this.decorate(o));
  }

  async getByIdAdmin(id) {
    const order = await this.repository.findById(id, { populate: { path: 'user', select: 'name email phone' } });
    if (!order) throw new AppError('Order not found', 404);
    return this.decorate(order);
  }

  async updateStatus(id, { status, orderStatus, trackingNumber, trackingId, paymentStatus }, userId) {
    const order = await this.repository.model.findById(id);
    if (!order) throw new AppError('Order not found', 404);

    const previousStatus = order.orderStatus;
    const nextStatus = orderStatus || status;

    if (nextStatus) order.orderStatus = nextStatus;
    if (trackingNumber || trackingId) {
      order.shipping = order.shipping || {};
      order.shipping.trackingNumber = trackingNumber || trackingId;
    }
    if (paymentStatus) {
      order.payment = order.payment || {};
      order.payment.status = paymentStatus;
      order.isPaid = paymentStatus === 'paid';
    }

    await order.save(); // triggers the pre('save') hook that appends to statusHistory

    // Auto-restock: only fires on the transition INTO cancelled/returned,
    // and only once — re-saving an already-cancelled order (e.g. adding a
    // tracking number) must not add the stock back a second time.
    const enteringRestockState = RESTOCK_STATUSES.includes(nextStatus) && previousStatus !== nextStatus;
    if (enteringRestockState) {
      await this._restockItems(order, userId);
    }

    return this.decorate(order);
  }

  /** Generic partial update used by shipOrder — shallow-merges nested
   *  objects (e.g. shipping, payment) instead of overwriting them. */
  async updateById(id, data) {
    const order = await this.repository.model.findById(id);
    if (!order) throw new AppError('Order not found', 404);

    Object.entries(data).forEach(([key, value]) => {
      if (
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        order[key] &&
        typeof order[key] === 'object'
      ) {
        order[key] = { ...(order[key].toObject?.() ?? order[key]), ...value };
      } else {
        order[key] = value;
      }
    });

    await order.save();
    return this.decorate(order);
  }
}

module.exports = new OrderService();