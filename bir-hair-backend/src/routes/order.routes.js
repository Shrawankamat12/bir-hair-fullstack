const router = require('express').Router();
const { createOrder, getMyOrders, getOrder } = require('../controllers/order.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { createOrderRules } = require('../validators/order.validator');

router.post('/', protect, createOrderRules, validate, createOrder);
router.get('/my', protect, getMyOrders);
router.get('/:id', optionalAuth, getOrder); // legacy guest tracking; account orders still require owner auth

module.exports = router;