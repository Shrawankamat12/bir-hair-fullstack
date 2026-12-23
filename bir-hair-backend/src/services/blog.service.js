const slugify = require('slugify');
const BaseService = require('./base.service');
const AppError = require('../utils/AppError');
const { blogRepository } = require('../repositories');
const validateSeoFields = require('../utils/seo-fields');

class BlogService extends BaseService {
  constructor() {
    super(blogRepository, 'Blog');
  }

  async listPublic(category) {
    const filter = category ? { category, isPublished: true } : { isPublished: true };
    return this.repository.find(filter, { sort: '-publishedAt' });
  }

  async listAll() {
    return this.repository.find({}, { sort: '-createdAt' });
  }

  async getBySlug(slug) {
    const blog = await this.repository.findOne({ slug, isPublished: true })
      || await this.repository.findOne({ previousSlugs: slug, isPublished: true });
    if (!blog) throw new AppError('Blog not found', 404);
    return blog;
  }

  async create(payload) {
    validateSeoFields(payload);
    const body = { ...payload, slug: slugify(payload.slug || payload.title, { lower: true, strict: true }) };
    return this.repository.create(body);
  }

  async updateById(id, payload) {
    validateSeoFields(payload);
    const body = { ...payload };
    const existing = await this.repository.findById(id, { select: 'slug previousSlugs' });
    if (!existing) throw new AppError('Blog not found', 404);
    if (body.slug) body.slug = slugify(body.slug, { lower: true, strict: true });
    else if (body.title) body.slug = slugify(body.title, { lower: true, strict: true });
    if (body.slug && body.slug !== existing.slug) {
      body.previousSlugs = [...new Set([...(existing.previousSlugs || []), existing.slug])]
        .filter((slug) => slug !== body.slug);
    } else {
      delete body.previousSlugs;
    }
    return super.updateById(id, body);
  }
}

module.exports = new BlogService();
