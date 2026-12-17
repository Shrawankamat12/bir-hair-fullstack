const test = require('node:test');
const assert = require('node:assert/strict');
const paymentService = require('../src/services/payment.service');
const { orderRepository } = require('../src/repositories');

test('payment details are private to the order owner and references never mark an order paid', async (t) => {
  const originalFindOne = orderRepository.model.findOne;
  let order;
  t.after(() => {
    orderRepository.model.findOne = originalFindOne;
  });

  order = {
    orderNumber: 'BIR-PRIVATE-1',
    user: 'customer-a',
    customerEmail: 'a@example.com',
    payment: {
      method: 'paypal',
      status: 'pending',
      currency: 'USD',
      baseAmount: 25,
      feeAmount: 2,
      payableAmount: 27,
      paymentLinkSnapshot: 'https://payments.example/checkout',
    },
    save: async () => {},
  };
  orderRepository.model.findOne = async () => order;

  await assert.rejects(
    () => paymentService.getOrderInfo('BIR-PRIVATE-1', { _id: 'customer-b' }),
    { statusCode: 404 }
  );
  await assert.rejects(
    () => paymentService.submitReference('BIR-PRIVATE-1', { _id: 'customer-b' }, {
      email: 'a@example.com',
      reference: 'PAY-12345',
    }),
    { statusCode: 404 }
  );

  const result = await paymentService.submitReference('BIR-PRIVATE-1', {
    _id: 'customer-a',
    email: 'a@example.com',
  }, {
    email: 'a@example.com',
    reference: 'PAY-12345',
  });

  assert.equal(result.status, 'awaiting_verification');
  assert.equal(order.payment.status, 'awaiting_verification');
  assert.equal(order.payment.paymentReference, 'PAY-12345');
});
