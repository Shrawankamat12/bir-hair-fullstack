const test = require('node:test');
const assert = require('node:assert/strict');
const {
  assertPurchasableProduct,
  buildPricedOrderItem,
} = require('../src/utils/product-availability');

test('prices an order line from catalog data and discounts by server quantity tiers', () => {
  const product = {
    _id: 'product-1',
    name: 'Virgin Hair',
    price: 4800,
    mrp: 6000,
    stock: 5,
    isActive: true,
    visibility: 'visible',
  };

  const item = buildPricedOrderItem(product, null, 3, null);

  assert.equal(item.unitPrice, 6000);
  assert.equal(item.discount, 1440);
  assert.equal(item.finalPrice, 4560);
  assert.equal(item.total, 13680);
});

test('rejects inactive products, invalid variants, and quantities beyond stock', () => {
  const product = {
    _id: 'product-2',
    name: 'Wavy Hair',
    price: 100,
    mrp: 120,
    stock: 2,
    isActive: true,
    variants: [{ _id: 'variant-1', price: 150, stock: 1 }],
  };

  assert.throws(() => assertPurchasableProduct({ ...product, isActive: false }, null, 1), /no longer available/i);
  assert.throws(() => assertPurchasableProduct(product, 'missing-variant', 1), /selected product option/i);
  assert.throws(() => assertPurchasableProduct(product, 'variant-1', 2), /only 1 available/i);
});

test('uses the selected variant price rather than the parent product MRP', () => {
  const product = {
    _id: 'product-3',
    name: 'Curly Hair',
    price: 100,
    mrp: 200,
    stock: 0,
    hasVariants: true,
    variants: [{ _id: 'variant-3', price: 150, stock: 2 }],
  };

  const item = buildPricedOrderItem(product, product.variants[0], 1, 'variant-3');

  assert.equal(item.unitPrice, 150);
  assert.equal(item.finalPrice, 150);
});
