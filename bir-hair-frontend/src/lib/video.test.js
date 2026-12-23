import test from 'node:test';
import assert from 'node:assert/strict';
import { getVideoEmbed } from './video.js';

test('normalizes supported YouTube, Vimeo, Instagram and Facebook URLs', () => {
  assert.equal(getVideoEmbed('https://youtu.be/AbCdEf12345').embedUrl, 'https://www.youtube-nocookie.com/embed/AbCdEf12345');
  assert.equal(getVideoEmbed('https://vimeo.com/123456').type, 'vimeo');
  assert.equal(getVideoEmbed('https://www.instagram.com/reel/AbCdEf12345/').type, 'instagram');
  assert.equal(getVideoEmbed('https://www.facebook.com/watch/?v=123456').type, 'facebook');
});

test('only recognizes direct video files as HTML media', () => {
  assert.equal(getVideoEmbed('https://cdn.example.com/hero.mp4?token=abc').type, 'file');
  assert.equal(getVideoEmbed('/uploads/videos/hero.mp4').embedUrl, '/uploads/videos/hero.mp4');
  assert.equal(getVideoEmbed('https://cdn.example.com/hero-page'), null);
});

test('rejects unsafe, malformed and unsupported URLs', () => {
  assert.equal(getVideoEmbed('javascript:alert(1)'), null);
  assert.equal(getVideoEmbed('//attacker.example/video.mp4'), null);
  assert.equal(getVideoEmbed('https://www.instagram.com/accounts/login/'), null);
  assert.equal(getVideoEmbed('https://youtube.com/watch?v=short'), null);
});
