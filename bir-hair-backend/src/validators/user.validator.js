const { body, param } = require('express-validator');

const phone = /^[0-9+\-\s()]{7,15}$/;

exports.updateProfileRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('phone').optional({ checkFalsy: true }).matches(phone).withMessage('Enter a valid phone number'),
];

exports.addAddressRules = [
  body('fullName').trim().notEmpty().withMessage('Full name is required'),
  body('phone').trim().matches(phone).withMessage('Enter a valid phone number'),
  body('email').optional({ checkFalsy: true }).isEmail().withMessage('Enter a valid email address'),
  body('line1').trim().notEmpty().withMessage('Address is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State is required'),
  body('pincode').trim().notEmpty().withMessage('Postal code is required'),
  body('country').optional().trim().notEmpty().withMessage('Country cannot be empty'),
];

exports.updateAddressRules = [
  param('addressId').isMongoId().withMessage('Valid address id is required'),
  body('fullName').optional().trim().notEmpty().withMessage('Full name cannot be empty'),
  body('phone').optional().matches(phone).withMessage('Enter a valid phone number'),
  body('email').optional({ checkFalsy: true }).isEmail().withMessage('Enter a valid email address'),
  body('line1').optional().trim().notEmpty().withMessage('Address cannot be empty'),
  body('city').optional().trim().notEmpty().withMessage('City cannot be empty'),
  body('state').optional().trim().notEmpty().withMessage('State cannot be empty'),
  body('pincode').optional().trim().notEmpty().withMessage('Postal code cannot be empty'),
  body('country').optional().trim().notEmpty().withMessage('Country cannot be empty'),
];

exports.deleteAddressRules = [
  param('addressId').isMongoId().withMessage('Valid address id is required'),
];
