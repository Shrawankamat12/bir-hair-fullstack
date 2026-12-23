import { resolveImageUrl } from './api';

// Slide types — must match bir-hair-backend/src/constants/heroSlider.js
export const SLIDE = Object.freeze({
  IMAGE: 'image',
  EXISTING: 'existing-hero',
  IMAGE_VIDEO_IMAGE: 'image-video-image',
  CONTENT_GALLERY: 'content-gallery',
  INSTAGRAM_SINGLE: 'instagram-single',
  INSTAGRAM_MULTI: 'instagram-multi',
});

const KNOWN = new Set(Object.values(SLIDE));
const INSTAGRAM_HOSTS = new Set(['instagram.com', 'www.instagram.com']);
const INSTAGRAM_PATH = /^\/(?:[A-Za-z0-9_.]{1,30}\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]{5,40})\/?$/;

// Only relative paths or http(s) URLs ever reach an <img>/<video>/<a>.
export function safeUrl(value) {
  if (typeof value !== 'string') return '';
  const v = value.trim();
  if (!v || /[\s\\]/.test(v)) return '';
  if (v.startsWith('/')) return v.startsWith('//') ? '' : v;
  return /^https?:\/\//i.test(v) ? v : '';
}

// Builds the (constructed, never user-supplied) embed URL from a validated
// instagram.com link. Returns null for anything that is not a public post/reel URL.
export function parseInstagramUrl(url) {
  if (typeof url !== 'string') return null;
  const href = url.trim();
  let u;
  try {
    u = new URL(href);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  if (!INSTAGRAM_HOSTS.has(u.hostname.toLowerCase())) return null;
  const m = u.pathname.match(INSTAGRAM_PATH);
  if (!m) return null;
  const kind = m[1] === 'reels' ? 'reel' : m[1];
  return {
    kind,
    shortcode: m[2],
    href, // exactly as supplied (query string preserved)
    embedUrl: `https://www.instagram.com/${kind}/${m[2]}/embed/`,
  };
}

export function isExternalUrl(url) {
  return /^https?:\/\//i.test(url || '');
}

/**
 * Turns the public /hero-slider response into what the carousel renders.
 *  - 'legacy'   : not configured / request failed → only the original hero (no carousel UI)
 *  - 'hidden'   : admin switched the hero section off
 *  - 'carousel' : ordered, sanitised slides
 */
export function buildHeroModel(data, error) {
  if (error || !data || !data.configured) return { mode: 'fallback' };
  if (data.enabled === false) return { mode: 'hidden' };

  const source = (Array.isArray(data.slides) ? data.slides : [])
    .filter((s) => s && (KNOWN.has(s.slideType) || s.slideType === SLIDE.IMAGE));

  const imageUrls = [];
  source.forEach((s) => {
    (Array.isArray(s.media) ? s.media : []).forEach((m) => {
      if (m?.mediaType === 'image' && safeUrl(m.url) && imageUrls.length < 3) {
        imageUrls.push(resolveImageUrl(safeUrl(m.url)) || '');
      }
    });
  });

  // Every render shape is exactly three enabled image slides. Legacy text is
  // retained for useful conversion in the first three positions.
  const slides = Array.from({ length: 3 }, (_, i) => {
    const s = source[i] || {};
    return {
      key: `image-${i}`,
      type: SLIDE.IMAGE,
      title: s.title || '',
      description: s.description || '',
      ctaLabel: s.ctaLabel || '',
      ctaUrl: safeUrl(s.ctaUrl),
      media: [{
        mediaType: 'image',
        url: imageUrls[i] || '',
        thumbnail: '',
        alt: s.title || s.description || 'Natural human hair',
        title: s.title || `Hair slide ${i + 1}`,
      }],
    };
  });
  const interval = Number(data.autoplayInterval);
  return {
    mode: 'carousel',
    slides,
    autoplay: data.autoplay !== false,
    interval: Number.isFinite(interval) && interval >= 3000 ? interval : 6000,
  };
}