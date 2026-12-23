const SLIDE_TYPES = Object.freeze({
  IMAGE: 'image',
  EXISTING: 'existing-hero',
  IMAGE_VIDEO_IMAGE: 'image-video-image',
  CONTENT_GALLERY: 'content-gallery',
  INSTAGRAM_SINGLE: 'instagram-single',
  INSTAGRAM_MULTI: 'instagram-multi',
});

// New writes accept exactly this image-only shape. Legacy types remain in
// SLIDE_TYPES only so existing documents can still be returned as reads.
const HERO_SLIDE_TYPES = Object.freeze([SLIDE_TYPES.IMAGE]);
const MEDIA_TYPES = Object.freeze(['image']);

const SLIDE_RULES = Object.freeze({
  [SLIDE_TYPES.IMAGE]: { maxByType: { image: 1 }, maxTotal: 1 },
  [SLIDE_TYPES.EXISTING]: { maxByType: {}, maxTotal: 0 },
  [SLIDE_TYPES.IMAGE_VIDEO_IMAGE]: { maxByType: { image: 2, video: 1 }, maxTotal: 3 },
  [SLIDE_TYPES.CONTENT_GALLERY]: { maxByType: { image: 6 }, maxTotal: 6 },
  [SLIDE_TYPES.INSTAGRAM_SINGLE]: { maxByType: { instagram: 1 }, maxTotal: 1 },
  [SLIDE_TYPES.INSTAGRAM_MULTI]: { maxByType: { instagram: 8 }, maxTotal: 8 },
});

const LIMITS = Object.freeze({
  title: 160,
  description: 600,
  ctaLabel: 40,
  mediaText: 160,
  url: 2048,
  autoplayMin: 3000,
  autoplayMax: 30000,
  autoplayDefault: 6000,
});

const INSTAGRAM_URLS = Object.freeze({
  reel: 'https://www.instagram.com/reel/DXWPbUcAXIt/?exln=ZHpmeG5nZ25vZXUw',
  video1: 'https://www.instagram.com/reel/De16wrGBLB5/?rpxt=MWEzaTh2YXRtazU2bw==',
  video2: 'https://www.instagram.com/p/DeWDCm_AQv0/?mdxt=MWp3eDByamduZ3lsaQ==',
  video3: 'https://www.instagram.com/reel/DeEM1eIBdI2/?dlrf=MTdyc3d1Nm42b3VxZQ==',
});

const DEFAULT_HERO_SLIDER = Object.freeze({
  enabled: true,
  autoplay: true,
  autoplayInterval: LIMITS.autoplayDefault,
  slides: [
    {
      slideType: SLIDE_TYPES.IMAGE,
      title: 'Luxury Hair That Defines',
      description: 'Premium quality hair extensions, wigs and more.',
      ctaLabel: 'Shop Now',
      ctaUrl: '/shop',
      media: [
        { mediaType: 'image', url: '', thumbnail: '', alt: 'Natural human hair', title: 'Luxury hair', order: 0, enabled: true },
      ],
      order: 0,
      enabled: true,
    },
    {
      slideType: SLIDE_TYPES.IMAGE,
      title: 'Natural Human Hair',
      description: 'Extensions and bundles in straight, wavy and curly textures.',
      ctaLabel: 'Shop the Collection',
      ctaUrl: '/shop',
      media: [
        { mediaType: 'image', url: '', thumbnail: '', alt: 'Natural human hair bundles', title: 'Hair collection', order: 0, enabled: true },
      ],
      order: 1,
      enabled: true,
    },
    {
      slideType: SLIDE_TYPES.IMAGE,
      title: 'Beautifully Made in India',
      description: 'Closures, frontals and wigs crafted for a flawless finish.',
      ctaLabel: 'Explore Wigs',
      ctaUrl: '/shop/wigs',
      media: [
        { mediaType: 'image', url: '', thumbnail: '', alt: 'Premium human hair wigs', title: 'Wigs', order: 0, enabled: true },
      ],
      order: 2,
      enabled: true,
    },
  ],
});

module.exports = {
  SLIDE_TYPES,
  HERO_SLIDE_TYPES,
  MEDIA_TYPES,
  SLIDE_RULES,
  LIMITS,
  INSTAGRAM_URLS,
  DEFAULT_HERO_SLIDER,
};