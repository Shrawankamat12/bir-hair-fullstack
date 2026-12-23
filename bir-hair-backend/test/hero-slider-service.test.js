const test = require('node:test');
const assert = require('node:assert/strict');
const { toPublicView } = require('../src/services/heroSlider.service');
const { validateHeroSlider } = require('../src/validators/heroSlider.validator');

test('public hero response converts legacy mixed media to exactly three image slides without changing read shape', () => {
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
      mediaType: media[0]?.mediaType,
      mediaUrl: media[0]?.url || '',
    })),
    [
      { slideType: 'image', title: '', description: '', ctaLabel: '', ctaUrl: '', mediaCount: 1, mediaType: 'image', mediaUrl: '' },
      {
        slideType: 'image',
        title: 'Admin-managed gallery',
        description: 'Configured slide text',
        ctaLabel: 'Shop now',
        ctaUrl: '/shop',
        mediaCount: 1,
        mediaType: 'image',
        mediaUrl: '',
      },
      { slideType: 'image', title: '', description: '', ctaLabel: '', ctaUrl: '', mediaCount: 1, mediaType: 'image', mediaUrl: '' },
    ]
  );
});

test('backend rejects writes unless exactly three image-only slides are sent', () => {
  const base = (i) => ({
    slideType: 'image',
    title: `Slide ${i}`,
    description: '',
    ctaLabel: '',
    ctaUrl: '',
    enabled: true,
    order: i,
    media: [{ mediaType: 'image', url: '', alt: '', title: '', enabled: true, order: 0 }],
  });

  assert.equal(validateHeroSlider({ enabled: true, autoplay: true, autoplayInterval: 6000, slides: [base(0), base(1)] }).errors[0].field, 'slides');

  const legacy = base(0);
  legacy.slideType = 'content-gallery';
  const legacyResult = validateHeroSlider({ enabled: true, autoplay: true, autoplayInterval: 6000, slides: [legacy, base(1), base(2)] });
  assert.ok(legacyResult.errors.some((error) => error.field === 'slides[0].slideType'));

  const valid = validateHeroSlider({ enabled: true, autoplay: true, autoplayInterval: 6000, slides: [base(0), base(1), base(2)] });
  assert.equal(valid.errors.length, 0);
  assert.equal(valid.value.slides.length, 3);
  assert.ok(valid.value.slides.every((slide) => slide.slideType === 'image'));
});
