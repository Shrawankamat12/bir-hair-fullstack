const router = require('express').Router();
const {
  getOptions,
  getOrderInfo,
  getStatus,
  submitReference,
} = require('../controllers/payment.controller');

router.get('/options', getOptions);
router.get('/orders/:orderNumber', getOrderInfo);
router.post('/orders/:orderNumber/reference', submitReference);
// GET /api/v1/payments/status — { configured, paymentLink }
router.get('/status', getStatus);

module.exports = router;