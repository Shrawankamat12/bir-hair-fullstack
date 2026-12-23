import test from 'node:test';
import assert from 'node:assert/strict';
import { toDraft, toPayload, validateDraft } from './heroUtils.js';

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

test('admin preserves five slide types and limits the content gallery to three images', () => {
  const draft = toDraft({
    version: 4,
    enabled: true,
    autoplay: true,
    autoplayInterval: 6000,
    slides: [
      slide('existing-hero', 0),
      slide('image-video-image', 1, [
        { mediaType: 'image', url: '/uploads/left.jpg', enabled: true, order: 0 },
        { mediaType: 'video', url: 'https://youtu.be/AbCdEf12345', enabled: true, order: 1 },
        { mediaType: 'image', url: '/uploads/right.jpg', enabled: true, order: 2 },
      ]),
      slide('content-gallery', 2, Array.from({ length: 6 }, (_, order) => ({
        mediaType: 'image',
        url: `/uploads/gallery-${order}.jpg`,
        enabled: true,
        order,
      }))),
      slide('instagram-single', 3, [
        { mediaType: 'instagram', url: 'https://www.instagram.com/reel/ABCDE12345/', enabled: true, order: 0 },
      ]),
      slide('instagram-multi', 4, Array.from({ length: 3 }, (_, order) => ({
        mediaType: 'instagram',
        url: `https://www.instagram.com/reel/ABCDE1234${order}/`,
        enabled: true,
        order,
      }))),
    ],
  });

  assert.equal(draft.slides.length, 5);
  assert.deepEqual(draft.slides.map((entry) => entry.slideType), [
    'existing-hero',
    'image-video-image',
    'content-gallery',
    'instagram-single',
    'instagram-multi',
  ]);
  assert.equal(draft.slides[1].media.length, 3);
  assert.equal(draft.slides[2].media.length, 3);
  assert.deepEqual(draft.slides[2].media.map((entry) => entry.url), [
    '/uploads/gallery-0.jpg',
    '/uploads/gallery-1.jpg',
    '/uploads/gallery-2.jpg',
  ]);
  assert.equal(draft.slides[4].media.length, 3);

  const payload = toPayload(draft);
  assert.equal(payload.slides.length, 5);
  assert.deepEqual(payload.slides.map((entry) => entry.media.length), [0, 3, 3, 1, 3]);
  assert.equal(payload.slides[1].media[1].url, 'https://youtu.be/AbCdEf12345');
  assert.deepEqual(validateDraft(draft), {});
});
