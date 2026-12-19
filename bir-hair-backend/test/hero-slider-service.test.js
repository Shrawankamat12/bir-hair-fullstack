const test = require('node:test');
const assert = require('node:assert/strict');
const { toPublicView } = require('../src/services/heroSlider.service');

test('public hero response preserves enabled configured slides with empty media', () => {
  const result = toPublicView({
    configured: true,
    enabled: true,
    autoplay: true,
    autoplayInterval: 6000,
    slides: [
      { slideType: 'existing-hero', enabled: true, order: 0, media: [] },
      {
        slideType: 'content-gallery',
        enabled: true,
        order: 1,
        title: 'Admin-managed gallery',
        description: 'Configured slide text',
        ctaLabel: 'Shop now',
        ctaUrl: '/shop',
        media: [{ mediaType: 'image', enabled: false, url: '' }],
      },
      { slideType: 'instagram-single', enabled: false, order: 2, media: [] },
    ],
  });

  assert.deepEqual(
    result.slides.map(({ slideType, title, description, ctaLabel, ctaUrl, media }) => ({
      slideType,
      title,
      description,
      ctaLabel,
      ctaUrl,
      mediaCount: media.length,
    })),
    [
      { slideType: 'existing-hero', title: '', description: '', ctaLabel: '', ctaUrl: '', mediaCount: 0 },
      {
        slideType: 'content-gallery',
        title: 'Admin-managed gallery',
        description: 'Configured slide text',
        ctaLabel: 'Shop now',
        ctaUrl: '/shop',
        mediaCount: 0,
      },
    ]
  );
});
