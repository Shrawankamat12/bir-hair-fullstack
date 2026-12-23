export default function robots(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD');
    res.status(405).send('Method not allowed.');
    return;
  }

  const configuredOrigin = process.env.PUBLIC_SITE_URL || 'https://birhairfactory.com';
  let siteOrigin;
  try {
    const url = new URL(configuredOrigin);
    if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
      throw new Error('Public site URL must be an HTTPS origin.');
    }
    siteOrigin = url.origin;
  } catch (error) {
    console.error('Invalid PUBLIC_SITE_URL:', error.message);
    res.status(503).type('text/plain').send('Robots policy is not configured correctly.');
    return;
  }

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
  res.status(200).send([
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
    `Sitemap: ${siteOrigin}/sitemap.xml`,
    '',
  ].join('\n'));
}
