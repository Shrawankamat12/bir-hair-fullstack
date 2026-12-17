const AppError = require('./AppError');

function resolveVariant(product, variantId) {
  if (!variantId) return null;
  const variants = product?.variants;
  if (typeof variants?.id === 'function') return variants.id(variantId) || null;
  if (Array.isArray(variants)) {
    return variants.find((variant) => String(variant._id) === String(variantId)) || null;
  }
  return null;
}

function assertPurchasableProduct(product, variantId, quantity) {
  if (!product || product.isActive === false || product.visibility === 'hidden') {
    throw new AppError('This product is no longer available.', 404);
  }
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new AppError('Quantity must be a positive whole number.', 400);
  }

  const variant = resolveVariant(product, variantId);
  if (product.hasVariants && !variant) {
    throw new AppError('Select a valid available product option.', 400);
  }
  if (variantId && !variant) {
    throw new AppError('The selected product option is no longer available.', 400);
  }

  const stock = Number(variant ? variant.stock : product.stock) || 0;
  if (stock < quantity) {
    throw new AppError(`"${product.name}" has only ${stock} available.`, 400);
  }

  const sellingPrice = Number(variant?.price ?? product.price);
  const listedPrice = Number(
    variant
      ? variant.mrp ?? sellingPrice
      : product.mrp ?? sellingPrice
  );
  if (!Number.isFinite(sellingPrice) || sellingPrice < 0 || !Number.isFinite(listedPrice) || listedPrice < 0) {
    throw new AppError(`"${product.name}" has invalid pricing. Please contact the store.`, 400);
  }

  const unitPrice = Math.max(sellingPrice, listedPrice);
  return {
    product,
    variant,
    quantity,
    stock,
    unitPrice,
    sellingPrice,
  };
}

function getBulkDiscountPerUnit(price, quantity) {
  const discountPct = quantity >= 11 ? 15 : quantity >= 6 ? 10 : quantity >= 3 ? 5 : 0;
  return price - Math.round(price * (1 - discountPct / 100));
}

function buildPricedOrderItem(product, variant, quantity, variantId) {
  const { unitPrice, sellingPrice } = assertPurchasableProduct(product, variantId, quantity);
  const bulkDiscount = getBulkDiscountPerUnit(sellingPrice, quantity);
  const discount = unitPrice - sellingPrice + bulkDiscount;
  const finalPrice = sellingPrice - bulkDiscount;

  return {
    productId: product._id,
    variantId: variant?._id,
    productName: product.name,
    sku: variant?.sku || product.sku,
    image: variant?.image || product.images?.[0],
    variant: variant
      ? {
          length: variant.length,
          colour: variant.colour || variant.color,
          texture: variant.texture,
          weight: variant.weight,
          density: variant.density,
          sku: variant.sku,
        }
      : undefined,
    quantity,
    unitPrice,
    discount,
    finalPrice,
    total: finalPrice * quantity,
  };
}

module.exports = {
  assertPurchasableProduct,
  buildPricedOrderItem,
  getBulkDiscountPerUnit,
  resolveVariant,
};
