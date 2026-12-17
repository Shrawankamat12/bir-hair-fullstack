const test = require('node:test');
const assert = require('node:assert/strict');
const orderService = require('../src/services/order.service');
const settingService = require('../src/services/setting.service');
const paymentService = require('../src/services/payment.service');
const cartService = require('../src/services/cart.service');
const {
  orderRepository,
  productRepository,
  inventoryLogRepository,
} = require('../src/repositories');

test('creates an authenticated order using catalog prices and reserves stock', async (t) => {
  const originals = {
    settingGet: settingService.get,
    paymentOptions: paymentService.getOptions,
    paymentLink: paymentService.getPaymentLink,
    productFind: productRepository.findById,
    stockUpdate: productRepository.model.findOneAndUpdate,
    orderCreate: orderRepository.create,
    inventoryCreate: inventoryLogRepository.create,
    cartClear: cartService.clear,
  };
  const orderPayloads = [];
  const stockUpdates = [];
  let clearedCartUser;

  t.after(() => {
    settingService.get = originals.settingGet;
    paymentService.getOptions = originals.paymentOptions;
    paymentService.getPaymentLink = originals.paymentLink;
    productRepository.findById = originals.productFind;
    productRepository.model.findOneAndUpdate = originals.stockUpdate;
    orderRepository.create = originals.orderCreate;
    inventoryLogRepository.create = originals.inventoryCreate;
    cartService.clear = originals.cartClear;
  });

  settingService.get = async () => ({
    taxRate: 0,
    freeShippingThreshold: 15000,
    flatShippingRate: 15,
    expressShippingRate: 999,
  });
  paymentService.getOptions = async () => ({
    currency: 'USD',
    conversionRate: 0.012,
    currencyConfigured: true,
    codEnabled: true,
  });
  paymentService.getPaymentLink = async () => 'https://payments.example/checkout';
  productRepository.findById = async () => ({
    _id: 'product-10',
    name: 'Virgin Hair',
    price: 4800,
    mrp: 6000,
    stock: 5,
    isActive: true,
    visibility: 'visible',
  });
  productRepository.model.findOneAndUpdate = async (filter, update) => {
    stockUpdates.push({ filter, update });
    return { stock: 4 };
  };
  orderRepository.create = async (payload) => {
    orderPayloads.push(payload);
    return { ...payload, _id: 'order-10', orderNumber: 'BIR-ORDER-10' };
  };
  inventoryLogRepository.create = async () => ({});
  cartService.clear = async (userId) => {
    clearedCartUser = userId;
  };

  const payload = {
    items: [{
      productId: 'product-10',
      quantity: 1,
      unitPrice: 1,
      total: 1,
      discount: 0,
    }],
    shippingAddress: {
      fullName: 'Customer One',
      phone: '+911234567890',
      line1: '10 Main Street',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
    },
    paymentMethod: 'online',
    orderSource: 'Admin',
  };

  await assert.rejects(() => orderService.createOrder(null, payload), { statusCode: 401 });
  const order = await orderService.createOrder(
    { _id: 'customer-10', name: 'Customer One', email: 'one@example.com' },
    payload
  );

  assert.equal(order.items[0].unitPrice, 72);
  assert.equal(order.items[0].finalPrice, 57.6);
  assert.equal(order.pricing.grandTotal, 57.78);
  assert.equal(order.orderSource, 'Website');
  assert.equal(order.payment.status, 'pending');
  assert.equal(orderPayloads.length, 1);
  assert.equal(stockUpdates.length, 1);
  assert.equal(stockUpdates[0].update.$inc.stock, -1);
  assert.equal(clearedCartUser, 'customer-10');
});
