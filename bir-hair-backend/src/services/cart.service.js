const BaseService = require('./base.service');
const AppError = require('../utils/AppError');
const { cartRepository, productRepository } = require('../repositories');
const { assertPurchasableProduct, resolveVariant } = require('../utils/product-availability');

class CartService extends BaseService {
  constructor() {
    super(cartRepository, 'Cart');
  }

  // Populates items.product, then resolves each item's `variant` (an id
  // pointing into product.variants) into the actual variant subdocument.
  // Mongoose's populate() only knows how to follow the `product` ref — it
  // has no idea `variant` is an id into product.variants, so that part has
  // to be done by hand.
  //
  // Defensive: handles product.variants as either a Mongoose subdocument
  // array (has .id()) or a plain array (falls back to a manual find), and
  // never throws — worst case a variant just resolves to null instead of
  // crashing the whole add-to-cart request.
  async _populateAndResolve(cart) {
    await cart.populate('items.product');

    const hasOrphans = cart.items.some((item) => !item.product);
    if (hasOrphans) {
      cart.items = cart.items.filter((item) => item.product);
      await cart.save();
    }

    const plain = cart.toObject();
    plain.items = plain.items.map((item, idx) => ({
      ...item,
      variant: resolveVariant(cart.items[idx].product, item.variant),
    }));
    return plain;
  }

  async getOrCreate(userId) {
    let cart = await this.repository.model.findOne({ user: userId });
    if (!cart) cart = await this.repository.model.create({ user: userId, items: [] });
    return this._populateAndResolve(cart);
  }

  async addItem(userId, productId, variantId = null, qty = 1) {
    const quantity = Number(qty);
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw new AppError('Quantity must be a positive whole number.', 400);
    }

    const product = await productRepository.findById(productId);
    const purchasable = assertPurchasableProduct(product, variantId, quantity);
    let cart = await this.repository.model.findOne({ user: userId });
    if (!cart) cart = new this.repository.model({ user: userId, items: [] });

    // Match on product AND variant — otherwise adding "18 inch" and then
    // "24 inch" of the same product would just bump the qty of whichever
    // variant happened to be added first.
    const existing = cart.items.find(
      (i) => i.product.toString() === productId && String(i.variant || '') === String(variantId || '')
    );
    const nextQuantity = (existing?.qty || 0) + quantity;
    assertPurchasableProduct(product, variantId, nextQuantity);
    if (existing) existing.qty = nextQuantity;
    else cart.items.push({ product: productId, variant: purchasable.variant?._id || null, qty: quantity });

    await cart.save();
    return this._populateAndResolve(cart);
  }

  async updateItem(userId, productId, variantId = null, qty) {
    const quantity = Number(qty);
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw new AppError('Quantity must be a positive whole number.', 400);
    }
    const cart = await this.repository.model.findOne({ user: userId });
    if (!cart) throw new AppError('Cart not found', 404);
    const item = cart.items.find(
      (i) => i.product.toString() === productId && String(i.variant || '') === String(variantId || '')
    );
    if (!item) throw new AppError('Item not in cart', 404);
    const product = await productRepository.findById(productId);
    assertPurchasableProduct(product, variantId, quantity);
    item.qty = quantity;
    await cart.save();
    return this._populateAndResolve(cart);
  }

  async clear(userId) {
    const cart = await this.repository.model.findOne({ user: userId });
    if (!cart) return;
    cart.items = [];
    await cart.save();
  }

  async removeItem(userId, productId, variantId = null) {
    const cart = await this.repository.model.findOne({ user: userId });
    if (!cart) throw new AppError('Cart not found', 404);
    cart.items = cart.items.filter(
      (i) => !(i.product.toString() === productId && String(i.variant || '') === String(variantId || ''))
    );
    await cart.save();
    return this._populateAndResolve(cart);
  }
}

module.exports = new CartService();