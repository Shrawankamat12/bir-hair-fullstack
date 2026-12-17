const { body } = require('express-validator');

const phone = /^[0-9+\-\s()]{7,15}$/;

exports.createOrderRules = [
  body('items').isArray({ min: 1, max: 50 }).withMessage('Order must contain between 1 and 50 items'),
  body('items.*.productId').isMongoId().withMessage('Each item needs a valid product id'),
  body('items.*.variantId').optional({ nullable: true }).isMongoId().withMessage('Each selected option needs a valid id'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Each item needs a quantity of at least 1'),

  body('shippingAddress.fullName').trim().notEmpty().withMessage('Shipping full name is required'),
  body('shippingAddress.phone').trim().matches(phone).withMessage('Enter a valid shipping phone number'),
  body('shippingAddress.line1').trim().notEmpty().withMessage('Shipping address is required'),
  body('shippingAddress.city').trim().notEmpty().withMessage('Shipping city is required'),
  body('shippingAddress.state').trim().notEmpty().withMessage('Shipping state is required'),
  body('shippingAddress.pincode').trim().notEmpty().withMessage('Shipping pincode is required'),
  body('shippingAddress.email').optional({ checkFalsy: true }).isEmail().withMessage('Shipping email must be valid'),

  body('billingAddress').optional(),
  body('billingAddress.fullName').if(body('billingAddress').exists()).trim().notEmpty().withMessage('Billing full name is required'),
  body('billingAddress.phone').if(body('billingAddress').exists()).trim().matches(phone).withMessage('Enter a valid billing phone number'),
  body('billingAddress.line1').if(body('billingAddress').exists()).trim().notEmpty().withMessage('Billing address is required'),
  body('billingAddress.city').if(body('billingAddress').exists()).trim().notEmpty().withMessage('Billing city is required'),
  body('billingAddress.state').if(body('billingAddress').exists()).trim().notEmpty().withMessage('Billing state is required'),
  body('billingAddress.pincode').if(body('billingAddress').exists()).trim().notEmpty().withMessage('Billing pincode is required'),

  body('shippingMethod').optional().isIn(['standard', 'express']).withMessage('Invalid shipping method'),
  body('paymentMethod').optional().isIn(['online', 'paypal', 'hold_llc', 'cod']).withMessage('Invalid payment method'),
  body('couponCode').optional().trim(),
];

exports.updateOrderStatusRules = [
  body('orderStatus')
    .optional()
    .isIn([
      'pending',
      'placed',
      'confirmed',
      'packed',
      'shipped',
      'out_for_delivery',
      'delivered',
      'cancelled',
      'returned',
      'refunded',
    ])
    .withMessage('Invalid order status'),
  body('paymentStatus')
    .optional()
    .isIn(['pending', 'awaiting_verification', 'paid', 'failed', 'refunded', 'partially_refunded'])
    .withMessage('Invalid payment status'),
  body('trackingNumber').optional().trim(),
  body('note').optional().trim(),
];