const slugify = require('slugify');
const BaseService = require('./base.service');
const { categoryRepository } = require('../repositories');
const validateSeoFields = require('../utils/seo-fields');
const AppError = require('../utils/AppError');

class CategoryService extends BaseService {
  constructor() {
    super(categoryRepository, 'Category');
  }

  async listAll() {
    return this.repository.find({}, { sort: 'order' });
  }

  async create(payload) {
    validateSeoFields(payload);
    const body = { ...payload, slug: slugify(payload.slug || payload.name, { lower: true, strict: true }) };
    if (!body.parentId) body.parentId = null;
    return this.repository.create(body);
  }

  async updateById(id, payload) {
    validateSeoFields(payload);
    const body = { ...payload };
    const existing = await this.repository.findById(id, { select: 'slug previousSlugs' });
    if (!existing) throw new AppError('Category not found', 404);
    if (body.slug) body.slug = slugify(body.slug, { lower: true, strict: true });
    else if (body.name) body.slug = slugify(body.name, { lower: true, strict: true });
    if (body.slug && body.slug !== existing.slug) {
      body.previousSlugs = [...new Set([...(existing.previousSlugs || []), existing.slug])]
        .filter((slug) => slug !== body.slug);
    } else {
      delete body.previousSlugs;
    }
    if (body.parentId === '') body.parentId = null;
    return super.updateById(id, body, { new: true, runValidators: true });
  }
}

module.exports = new CategoryService();
