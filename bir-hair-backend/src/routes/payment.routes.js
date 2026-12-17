const router = require('express').Router();
const { protect } = require('../middleware/auth.middleware');
const {
  getOptions,
  getOrderInfo,
  getStatus,
  submitReference,
} = require('../controllers/payment.controller');

router.get('/options', getOptions);
router.get('/orders/:orderNumber', protect, getOrderInfo);
router.post('/orders/:orderNumber/reference', protect, submitReference);
// GET /api/v1/payments/status — { configured, paymentLink }
router.get('/status', getStatus);

module.exports = router;