export default async function sitemap(req, res) {
  const backendOrigin = process.env.BIR_HAIR_BACKEND_URL;
  if (!backendOrigin) {
    res.status(503).send('Sitemap service is not configured.');
    return;
  }

  let upstreamUrl;
  try {
    const backend = new URL(backendOrigin);
    const isLocal = ['localhost', '127.0.0.1'].includes(backend.hostname);
    if ((!isLocal && backend.protocol !== 'https:') || backend.username || backend.password) {
      throw new Error('Backend URL must use HTTPS and cannot include credentials.');
    }
    upstreamUrl = new URL('/sitemap.xml', backend);
  } catch (error) {
    console.error('Invalid BIR_HAIR_BACKEND_URL:', error.message);
    res.status(503).send('Sitemap service is not configured correctly.');
    return;
  }

  try {
    const upstream = await fetch(upstreamUrl, { headers: { Accept: 'application/xml' } });
    if (!upstream.ok) {
      console.error(`Backend sitemap request failed with status ${upstream.status}.`);
      res.status(502).send('Sitemap is temporarily unavailable.');
      return;
    }
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
    res.status(200).send(await upstream.text());
  } catch (error) {
    console.error('Backend sitemap request failed:', error.message);
    res.status(502).send('Sitemap is temporarily unavailable.');
  }
}
