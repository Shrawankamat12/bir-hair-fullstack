import test from 'node:test';
import assert from 'node:assert/strict';
import { toDraft, toPayload, validateDraft } from './heroUtils.js';

test('legacy admin reads become exactly three image slide drafts', () => {
  const draft = toDraft({
    version: 4,
    enabled: true,
    autoplay: true,
    autoplayInterval: 6000,
    slides: [
      { slideType: 'existing-hero', title: '', description: '', ctaLabel: '', ctaUrl: '', enabled: true, order: 0, media: [] },
      { slideType: 'content-gallery', title: 'Gallery title', description: 'Gallery copy', ctaLabel: 'Shop', ctaUrl: '/shop', enabled: true, order: 1, media: [
        { mediaType: 'image', url: '/uploads/one.jpg', enabled: true, order: 0 },
        { mediaType: 'image', url: '/uploads/two.jpg', enabled: true, order: 1 },
      ] },
      { slideType: 'instagram-single', title: 'Reel title', description: '', ctaLabel: '', ctaUrl: '', enabled: true, order: 2, media: [
        { mediaType: 'instagram', url: 'https://www.instagram.com/reel/ABCDE12345/', enabled: true, order: 0 },
      ] },
    ],
  });

  assert.equal(draft.slides.length, 3);
  assert.ok(draft.slides.every((slide) => slide.slideType === 'image'));
  assert.equal(draft.slides[0].media.length, 1);
  assert.equal(draft.slides[1].title, 'Gallery title');
  assert.equal(draft.slides[0].media[0].url, '/uploads/one.jpg');
  assert.equal(draft.slides[1].media[0].url, '/uploads/two.jpg');
  assert.equal(draft.slides[2].title, 'Reel title');

  const payload = toPayload(draft);
  assert.equal(payload.slides.length, 3);
  assert.deepEqual(payload.slides.map((slide) => slide.media.map((media) => media.mediaType)), [['image'], ['image'], ['image']]);
  assert.deepEqual(validateDraft(draft), {});
});
