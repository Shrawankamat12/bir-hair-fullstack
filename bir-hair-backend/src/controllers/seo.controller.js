const asyncHandler = require('express-async-handler');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Blog = require('../models/Blog');
const Setting = require('../models/Setting');

const escapeXml = (value) => String(value).replace(/[<>&'"]/g, (char) => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;',
})[char]);

async function getSiteSettings() {
  return Setting.findOne().select('seoCanonicalBase seoNoIndex').lean();
}

function getSiteUrl(settings) {
  const configured = settings?.seoCanonicalBase || process.env.PUBLIC_SITE_URL || process.env.CLIENT_URL?.split(',')[0];
  try {
    const url = new URL(configured || 'https://birhairfactory.com');
    if (url.protocol === 'https:' && url.pathname === '/') return url.origin;
  } catch {
    // Fall through to the known public production origin.
  }
  return 'https://birhairfactory.com';
}

function publicUrl(siteUrl, path, customCanonical) {
  try {
    const url = new URL(customCanonical || path, siteUrl);
    if (url.protocol !== 'https:' || url.origin !== siteUrl) return null;
    return url.href;
  } catch {
    return null;
  }
}

exports.sitemap = asyncHandler(async (req, res) => {
  const settings = await getSiteSettings();
  const siteUrl = getSiteUrl(settings);
  const [products, categories, blogs] = settings?.seoNoIndex === true ? [[], [], []] : await Promise.all([
    Product.find({ isActive: true, visibility: { $ne: 'hidden' }, seoNoIndex: { $ne: true } })
      .select('slug updatedAt seoCanonicalUrl').lean(),
    Category.find({ status: { $ne: false }, seoNoIndex: { $ne: true } })
      .select('slug updatedAt seoCanonicalUrl').lean(),
    Blog.find({ isPublished: true, seoNoIndex: { $ne: true } })
      .select('slug updatedAt publishedAt seoCanonicalUrl').lean(),
  ]);
  const pages = settings?.seoNoIndex === true ? [] : [
    { path: '/' },
    { path: '/shop' },
    { path: '/about' },
    { path: '/contact' },
    { path: '/wholesale' },
    { path: '/journal' },
    ...categories.map((item) => ({ path: `/category/${encodeURIComponent(item.slug)}`, item })),
    ...products.map((item) => ({ path: `/product/${encodeURIComponent(item.slug)}`, item })),
    ...blogs.map((item) => ({ path: `/journal/${encodeURIComponent(item.slug)}`, item })),
  ];
  const entries = pages.map(({ path, item, lastmod }) => {
    const loc = publicUrl(siteUrl, path, item?.seoCanonicalUrl) || publicUrl(siteUrl, path);
    if (!loc) return '';
    const updated = item?.updatedAt || item?.publishedAt || lastmod;
    return `<url><loc>${escapeXml(loc)}</loc>${updated ? `<lastmod>${new Date(updated).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`;
  }).filter(Boolean);

  res.type('application/xml');
  res.set('Cache-Control', 'public, max-age=300');
  res.send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join('')}</urlset>`);
});

exports.robots = asyncHandler(async (req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.set('Allow', 'GET, HEAD');
    res.status(405).send('Method not allowed.');
    return;
  }
  const siteUrl = getSiteUrl(await getSiteSettings());
  res.type('text/plain');
  res.set('Cache-Control', 'public, max-age=3600');
  res.send([
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /login',
    'Disallow: /reset-password',
    'Disallow: /account',
    'Disallow: /cart',
    'Disallow: /checkout',
    'Disallow: /wishlist',
    'Disallow: /search',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n'));
});
