const VIDEO_EXTENSIONS = /\.(?:mp4|m4v|webm|ogv)$/i;
const INSTAGRAM_HOSTS = new Set(['instagram.com', 'www.instagram.com']);
const FACEBOOK_HOSTS = new Set(['facebook.com', 'www.facebook.com', 'm.facebook.com', 'fb.watch']);

function parseUrl(value) {
  try {
    const url = new URL(value, typeof window === 'undefined' ? 'https://birhairfactory.com' : window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    if (value.startsWith('//')) return null;
    return url;
  } catch {
    return null;
  }
}

function instagramEmbedUrl(url) {
  const match = url.pathname.match(/^\/(?:[A-Za-z0-9_.]{1,30}\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]{5,40})\/?$/);
  if (!INSTAGRAM_HOSTS.has(url.hostname.toLowerCase()) || !match || url.protocol !== 'https:') return null;
  const type = match[1] === 'reels' ? 'reel' : match[1];
  return `https://www.instagram.com/${type}/${match[2]}/embed/`;
}

function facebookEmbedUrl(url) {
  if (!FACEBOOK_HOSTS.has(url.hostname.toLowerCase()) || url.protocol !== 'https:') return null;
  const isVideo = /\/(?:watch|videos?|reel|reels|share\/v)\b/i.test(url.pathname) ||
    (url.hostname.toLowerCase() === 'fb.watch' && url.pathname.length > 1);
  if (!isVideo) return null;
  return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url.href)}&show_text=false`;
}

export function getVideoEmbed(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const sourceUrl = value.trim();
  const url = parseUrl(sourceUrl);
  if (!url) return null;
  const host = url.hostname.toLowerCase();

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const id = url.pathname.slice(1).split('/')[0];
    if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
      return { type: 'youtube', embedUrl: `https://www.youtube-nocookie.com/embed/${id}`, sourceUrl };
    }
  }

  if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)) {
    const id = url.searchParams.get('v') ||
      url.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})\/?$/)?.[1];
    if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
      return { type: 'youtube', embedUrl: `https://www.youtube-nocookie.com/embed/${id}`, sourceUrl };
    }
  }

  if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
    const id = url.pathname.match(/\/(?:video\/)?(\d+)\/?$/)?.[1];
    if (id) return { type: 'vimeo', embedUrl: `https://player.vimeo.com/video/${id}`, sourceUrl };
  }

  const instagramUrl = instagramEmbedUrl(url);
  if (instagramUrl) return { type: 'instagram', embedUrl: instagramUrl, sourceUrl };

  const facebookUrl = facebookEmbedUrl(url);
  if (facebookUrl) return { type: 'facebook', embedUrl: facebookUrl, sourceUrl };

  if (VIDEO_EXTENSIONS.test(url.pathname)) {
    const embedUrl = /^[a-z][a-z0-9+.-]*:/i.test(sourceUrl) ? url.href : sourceUrl;
    return { type: 'file', embedUrl, sourceUrl };
  }
  return null;
}
