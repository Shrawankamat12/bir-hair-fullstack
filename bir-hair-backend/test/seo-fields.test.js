const test = require('node:test');
const assert = require('node:assert/strict');
const validateSeoFields = require('../src/utils/seo-fields');

test('accepts HTTPS canonical URLs and uploaded or HTTPS social images', () => {
  assert.doesNotThrow(() => validateSeoFields({
    seoCanonicalUrl: 'https://birhairfactory.com/product/example',
    seoShareImage: '/uploads/seo/share-image.webp',
  }));
  assert.doesNotThrow(() => validateSeoFields({
    seoShareImage: 'https://cdn.example.com/share-image.webp',
  }));
});

test('rejects unsafe canonical URLs and social image values', () => {
  assert.throws(() => validateSeoFields({ seoCanonicalUrl: 'javascript:alert(1)' }), /HTTPS URL/);
  assert.throws(() => validateSeoFields({ seoCanonicalUrl: 'http://birhairfactory.com/page' }), /HTTPS URL/);
  assert.throws(() => validateSeoFields({ seoShareImage: '//attacker.example/image.png' }), /uploaded image path/);
});
