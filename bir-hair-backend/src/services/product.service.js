const slugify = require('slugify');
const BaseService = require('./base.service');
const AppError = require('../utils/AppError');
const { productRepository } = require('../repositories');
const validateSeoFields = require('../utils/seo-fields');

class ProductService extends BaseService {
  constructor() {
    super(productRepository, 'Product');
  }

  async listPublic(queryString) {
    // visibility is additive: products created before this field existed have no value
    // set, so `$ne: 'hidden'` keeps them visible while still honouring an explicit "hidden".
    return this.repository.list({ isActive: true, visibility: { $ne: 'hidden' } }, queryString, {
      populate: { path: 'category', select: 'name slug' },
      searchFields: ['name', 'sku', 'tags'],
    });
  }

  /** Admin panel sees every product (active + inactive), unpaginated by default so the
   *  reusable EntityListPage table can do client-side search/sort/pagination. */
  async listAdmin(queryString = {}) {
    return this.repository.find({}, { sort: '-createdAt', populate: { path: 'category', select: 'name slug' } });
  }

  async getByIdOrSlug(idOrSlug) {
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrSlug);
    const product = isObjectId
      ? await this.repository.findOne({ _id: idOrSlug }, {
          populate: { path: 'category', select: 'name slug' },
        })
      : await this.repository.findOne({ slug: idOrSlug }, {
          populate: { path: 'category', select: 'name slug' },
        }) || await this.repository.findOne({ previousSlugs: idOrSlug }, {
          populate: { path: 'category', select: 'name slug' },
        });
    /*
     * Current slugs take precedence over aliases so a historical slug cannot
     * shadow a newly created canonical product URL.
     */
    if (!product) throw new AppError('Product not found', 404);
    return product;
  }

  async getPublicByIdOrSlug(idOrSlug) {
    const product = await this.getByIdOrSlug(idOrSlug);
    if (product.isActive === false || product.visibility === 'hidden') {
      throw new AppError('Product not found', 404);
    }
    return product;
  }

  /**
   * The admin panel (see bir-hair-admin) posts a slightly different field
   * shape than the original storefront schema — this reconciles the two
   * without touching any existing storefront field or behavior.
   */
  normalize(payload) {
    const body = { ...payload };
    if (body.categoryId) { body.category = body.categoryId; delete body.categoryId; }
    if (body.subcategoryId) { body.subcategory = body.subcategoryId; delete body.subcategoryId; }
    if (body.collectionId) { body.collectionRef = body.collectionId; delete body.collectionId; }
    if (body.brandId) { body.brand = body.brandId; delete body.brandId; }
    ['subcategory', 'collectionRef', 'brand'].forEach((k) => { if (body[k] === '') delete body[k]; });
    if (typeof body.status === 'boolean') { body.isActive = body.status; delete body.status; }
    if (Array.isArray(body.gallery)) {
      body.images = body.gallery.map((g) => (typeof g === 'string' ? g : g.url)).filter(Boolean);
    }
    // Admin "Price" = MRP, admin "Discount Price" = actual selling price.
    // Guarded so this is a no-op if normalizeProductBody middleware already ran (mrp already set).
    if (body.mrp === undefined && body.price !== undefined && body.price !== '') {
      const mrp = Number(body.price);
      const sell = body.discountPrice !== undefined && body.discountPrice !== '' ? Number(body.discountPrice) : mrp;
      body.mrp = mrp;
      body.price = sell;
      body.discountPct = mrp > 0 ? Math.round(((mrp - sell) / mrp) * 100) : 0;
    } else if (body.mrp !== undefined && body.discountPct === undefined) {
      const mrp = Number(body.mrp);
      const sell = Number(body.price ?? mrp);
      body.discountPct = mrp > 0 ? Math.round(((mrp - sell) / mrp) * 100) : 0;
    }
    return body;
  }

  async create(payload) {
    validateSeoFields(payload);
    const body = {
      ...this.normalize(payload),
      slug: slugify(payload.slug || payload.name, { lower: true, strict: true }),
    };
    return this.repository.create(body);
  }

  async updateById(id, payload) {
    validateSeoFields(payload);
    const body = this.normalize(payload);
    const existing = await this.repository.findById(id, { select: 'slug previousSlugs' });
    if (!existing) throw new AppError('Product not found', 404);
    if (body.slug) body.slug = slugify(body.slug, { lower: true, strict: true });
    else if (body.name) body.slug = slugify(body.name, { lower: true, strict: true });
    if (body.slug && body.slug !== existing.slug) {
      body.previousSlugs = [...new Set([...(existing.previousSlugs || []), existing.slug])]
        .filter((slug) => slug !== body.slug);
    } else {
      delete body.previousSlugs;
    }
    return super.updateById(id, body, { new: true, runValidators: true });
  }

  async getByBadge(badge) {
    return this.repository.find({ badge, isActive: true, visibility: { $ne: 'hidden' } });
  }

  /** Homepage shelves: /products?flag=trending etc. also work generically via ApiFeatures,
   *  this is a small convenience wrapper used by the byFlag route for a clean public URL. */
  async getByFlag(flag, limit = 12) {
    const allowed = ['featured', 'newArrival', 'trending', 'premium', 'bestSeller', 'flashSale', 'recommended'];
    if (!allowed.includes(flag)) throw new AppError('Unknown product flag', 400);
    return this.repository.find(
      { [flag]: true, isActive: true, visibility: { $ne: 'hidden' } },
      { sort: '-createdAt', limit, populate: { path: 'category', select: 'name slug' } }
    );
  }
}

module.exports = new ProductService();
