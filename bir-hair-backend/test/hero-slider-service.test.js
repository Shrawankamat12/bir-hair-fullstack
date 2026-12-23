const test = require('node:test');
const assert = require('node:assert/strict');
const { toPublicView } = require('../src/services/heroSlider.service');
const { validateHeroSlider } = require('../src/validators/heroSlider.validator');
const { DEFAULT_HERO_SLIDER } = require('../src/constants/heroSlider');

const slide = (slideType, order, media = []) => ({
  slideType,
  title: '',
  description: '',
  ctaLabel: '',
  ctaUrl: '',
  enabled: true,
  order,
  media,
});

test('default configuration preserves the original five-slide experience with three gallery images', () => {
  assert.equal(DEFAULT_HERO_SLIDER.slides.length, 5);
  assert.deepEqual(DEFAULT_HERO_SLIDER.slides.map((entry) => entry.slideType), [
    'existing-hero',
    'image-video-image',
    'content-gallery',
    'instagram-single',
    'instagram-multi',
  ]);
  assert.equal(DEFAULT_HERO_SLIDER.slides[2].media.length, 3);
  assert.ok(DEFAULT_HERO_SLIDER.slides[2].media.every((entry) => entry.mediaType === 'image'));
});

test('public hero response retains all five slide types and their media', () => {
  const slides = [
    slide('existing-hero', 0),
    slide('image-video-image', 1, [
      { mediaType: 'image', enabled: true, order: 0, url: '/uploads/left.jpg' },
      { mediaType: 'video', enabled: true, order: 1, url: 'https://youtu.be/AbCdEf12345' },
      { mediaType: 'image', enabled: true, order: 2, url: '/uploads/right.jpg' },
    ]),
    slide('content-gallery', 2, Array.from({ length: 3 }, (_, order) => ({
      mediaType: 'image',
      enabled: true,
      order,
      url: `/uploads/gallery-${order}.jpg`,
    }))),
    slide('instagram-single', 3, [
      { mediaType: 'instagram', enabled: true, order: 0, url: 'https://www.instagram.com/reel/ABCDE12345/' },
    ]),
    slide('instagram-multi', 4, Array.from({ length: 3 }, (_, order) => ({
      mediaType: 'instagram',
      enabled: true,
      order,
      url: `https://www.instagram.com/reel/ABCDE1234${order}/`,
    }))),
  ];
  const result = toPublicView({
    configured: true,
    enabled: true,
    autoplay: true,
    autoplayInterval: 6000,
    slides,
  });

  assert.deepEqual(result.slides.map((entry) => entry.slideType), slides.map((entry) => entry.slideType));
  assert.deepEqual(result.slides.map((entry) => entry.media.length), [0, 3, 3, 1, 3]);
  assert.equal(result.slides[1].media[1].url, 'https://youtu.be/AbCdEf12345');
  assert.equal(result.slides[4].media[2].url, 'https://www.instagram.com/reel/ABCDE12342/');
});

test('backend requires five unique slide types and accepts no more than three gallery images', () => {
  const slides = [
    slide('existing-hero', 0),
    slide('image-video-image', 1, [
      { mediaType: 'image', url: '/uploads/left.jpg', enabled: true, order: 0 },
      { mediaType: 'video', url: 'https://youtu.be/AbCdEf12345', enabled: true, order: 1 },
      { mediaType: 'image', url: '/uploads/right.jpg', enabled: true, order: 2 },
    ]),
    slide('content-gallery', 2, Array.from({ length: 3 }, (_, order) => ({
      mediaType: 'image',
      url: `/uploads/gallery-${order}.jpg`,
      enabled: true,
      order,
    }))),
    slide('instagram-single', 3, [
      { mediaType: 'instagram', url: 'https://www.instagram.com/reel/ABCDE12345/', enabled: true, order: 0 },
    ]),
    slide('instagram-multi', 4, [
      { mediaType: 'instagram', url: 'https://www.instagram.com/reel/ABCDE12346/', enabled: true, order: 0 },
      { mediaType: 'instagram', url: 'https://www.instagram.com/reel/ABCDE12347/', enabled: true, order: 1 },
    ]),
  ];
  const payload = { enabled: true, autoplay: true, autoplayInterval: 6000, slides };
  const valid = validateHeroSlider(payload);

  assert.equal(valid.errors.length, 0);
  assert.equal(valid.value.slides.length, 5);
  assert.deepEqual(valid.value.slides.map((entry) => entry.media.length), [0, 3, 3, 1, 2]);

  const fourSlides = { ...payload, slides: slides.slice(0, 4) };
  assert.equal(validateHeroSlider(fourSlides).errors[0].field, 'slides');

  const tooManyGalleryImages = {
    ...payload,
    slides: slides.map((entry) => entry.slideType === 'content-gallery'
      ? { ...entry, media: [...entry.media, { mediaType: 'image', url: '/uploads/extra.jpg', enabled: true, order: 3 }] }
      : entry),
  };
  assert.ok(validateHeroSlider(tooManyGalleryImages).errors.some((error) => error.field === 'slides[2].media'));
});
