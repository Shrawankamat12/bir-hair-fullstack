const asyncHandler = require('express-async-handler');
const paymentService = require('../services/payment.service');

exports.getOptions = asyncHandler(async (_req, res) => {
  const data = await paymentService.getOptions();
  res.json({ success: true, data });
});

exports.getOrderInfo = asyncHandler(async (req, res) => {
  const data = await paymentService.getOrderInfo(req.params.orderNumber, req.user);
  res.json({ success: true, data });
});

exports.submitReference = asyncHandler(async (req, res) => {
  const data = await paymentService.submitReference(req.params.orderNumber, req.user, req.body);
  res.json({ success: true, data });
});

// GET /api/v1/payments/status
// Tells the frontend whether the Bluevine Payment Link is configured, and
// gives it the link itself so the checkout / order-confirmation page can
// send the customer there after they place an order.
exports.getStatus = asyncHandler(async (req, res) => {
  const [configured, paymentLink] = await Promise.all([
    paymentService.isConfigured(),
    paymentService.getPaymentLink(),
  ]);

  res.json({
    success: true,
    data: { configured, paymentLink },
  });
});