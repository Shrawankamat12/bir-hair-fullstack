const mongoose = require('mongoose');

const blogSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  previousSlugs: { type: [String], default: [] },
  category: { type: String },       // Hair Care, Education, Wholesale, Company
  excerpt: { type: String },
  content: { type: String },
  externalUrl: { type: String, trim: true, default: '' },
  image: { type: String },
  author: { type: String, default: 'B.I.R Hair Team' },
  isPublished: { type: Boolean, default: true },
  publishedAt: { type: Date, default: Date.now },

  // --- Admin panel fields (additive) ---
  tags: [{ type: String }],
  seoTitle: { type: String },
  seoDescription: { type: String },
  seoKeywords: { type: String },
  seoShareImage: { type: String },
  seoCanonicalUrl: { type: String },
  seoNoIndex: { type: Boolean, default: false },
}, { timestamps: true });

blogSchema.index({ previousSlugs: 1 });

module.exports = mongoose.model('Blog', blogSchema);
