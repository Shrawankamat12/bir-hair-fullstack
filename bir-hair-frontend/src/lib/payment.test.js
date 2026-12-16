import test from 'node:test';
import assert from 'node:assert/strict';
import { calcPaymentBreakdown } from './payment.js';

test('PayPal fee is calculated from the actual order total', () => {
  assert.deepEqual(calcPaymentBreakdown(100, 8.5), {
    baseAmount: 100,
    feePercent: 8.5,
    feeAmount: 8.5,
    payableAmount: 108.5,
  });
});

test('non-PayPal payment methods do not add a fee', () => {
  assert.deepEqual(calcPaymentBreakdown(83.45, 0), {
    baseAmount: 83.45,
    feePercent: 0,
    feeAmount: 0,
    payableAmount: 83.45,
  });
});
