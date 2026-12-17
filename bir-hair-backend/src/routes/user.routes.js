const router = require('express').Router();
const { updateProfile, addAddress, updateAddress, deleteAddress } = require('../controllers/user.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  updateProfileRules,
  addAddressRules,
  updateAddressRules,
  deleteAddressRules,
} = require('../validators/user.validator');

router.use(protect);
router.put('/profile', updateProfileRules, validate, updateProfile);
router.post('/addresses', addAddressRules, validate, addAddress);
router.put('/addresses/:addressId', updateAddressRules, validate, updateAddress);
router.delete('/addresses/:addressId', deleteAddressRules, validate, deleteAddress);

module.exports = router;
