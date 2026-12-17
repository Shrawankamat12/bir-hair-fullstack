const { body } = require('express-validator');

exports.addToCartRules = [
  body('productId').isMongoId().withMessage('Valid product id is required'),
  body('qty').optional().isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('variantId').optional({ nullable: true }).isMongoId().withMessage('Valid product option is required'),
];

exports.updateCartItemRules = [
  body('qty').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('variantId').optional({ nullable: true }).isMongoId().withMessage('Valid product option is required'),
];
