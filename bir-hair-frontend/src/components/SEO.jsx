import { useEffect } from 'react';

const DEFAULT_SITE_URL = 'https://birhairfactory.com';
const SITE_URL = (import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
const DEFAULT_TITLE = 'B.I.R Hair India Factory | Premium Indian Remy Hair';
const DEFAULT_DESCRIPTION = 'Factory-direct 100% human hair extensions, wigs, closures and raw hair bundles from Delhi, India.';

function absoluteUrl(value, fallback) {
  if (!value) return fallback;
  try {
    const url = new URL(value, SITE_URL);
    return url.protocol === 'https:' ? url.href : fallback;
  } catch {
    return fallback;
  }
}

function setMeta(attribute, key, content) {
  let node = document.head.querySelector(`meta[${attribute}="${CSS.escape(key)}"]`);
  if (!content) {
    node?.remove();
    return;
  }
  if (!node) {
    node = document.createElement('meta');
    node.setAttribute(attribute, key);
    document.head.appendChild(node);
  }
  node.setAttribute('content', content);
}

function siteGraph(siteUrl) {
  const organizationId = `${siteUrl}/#organization`;
  return [
    {
      '@type': 'Organization',
      '@id': organizationId,
      name: 'B.I.R Hair India Factory',
      url: siteUrl,
    },
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      url: siteUrl,
      name: 'B.I.R Hair India Factory',
      publisher: { '@id': organizationId },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteUrl}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

export default function SEO({
  title,
  description,
  image,
  imageAlt,
  canonical,
  keywords,
  noindex = false,
  ogType = 'website',
  structuredData = [],
  suppress = false,
  siteUrl,
}) {
  useEffect(() => {
    if (suppress) return;
    const canonicalBase = absoluteUrl(siteUrl, SITE_URL).replace(/\/+$/, '');
    const pageTitle = title?.trim() || DEFAULT_TITLE;
    const pageDescription = description?.trim() || DEFAULT_DESCRIPTION;
    const canonicalUrl = absoluteUrl(canonical, `${canonicalBase}${window.location.pathname}`);
    const imageUrl = absoluteUrl(image, '');
    const robots = noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';

    document.title = pageTitle;
    setMeta('name', 'description', pageDescription);
    setMeta('name', 'robots', robots);
    if (keywords) setMeta('name', 'keywords', keywords);
    setMeta('property', 'og:type', ogType);
    setMeta('property', 'og:site_name', 'B.I.R Hair India Factory');
    setMeta('property', 'og:title', pageTitle);
    setMeta('property', 'og:description', pageDescription);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:image', imageUrl);
    setMeta('property', 'og:image:alt', imageAlt || pageTitle);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', pageTitle);
    setMeta('name', 'twitter:description', pageDescription);
    setMeta('name', 'twitter:image', imageUrl);

    let canonicalNode = document.head.querySelector('link[rel="canonical"]');
    if (!canonicalNode) {
      canonicalNode = document.createElement('link');
      canonicalNode.rel = 'canonical';
      document.head.appendChild(canonicalNode);
    }
    canonicalNode.href = canonicalUrl;

    let schema = document.getElementById('birhair-jsonld');
    if (!schema) {
      schema = document.createElement('script');
      schema.id = 'birhair-jsonld';
      schema.type = 'application/ld+json';
      document.head.appendChild(schema);
    }
    const pageSchemas = Array.isArray(structuredData) ? structuredData : [structuredData];
    schema.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': [...siteGraph(canonicalBase), ...pageSchemas.filter(Boolean)] });
  }, [title, description, image, imageAlt, canonical, keywords, noindex, ogType, structuredData, suppress, siteUrl]);

  return null;
}

export { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_URL };
