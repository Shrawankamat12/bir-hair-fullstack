import test from 'node:test';
import assert from 'node:assert/strict';
import { createWhatsAppLink, createWhatsAppShareLink, getWhatsAppDestination } from './whatsapp.js';

test('createWhatsAppLink normalizes international numbers and pre-fills a message', () => {
  assert.equal(
    createWhatsAppLink('+91 (98765) 43210', 'Need help?'),
    'https://wa.me/919876543210?text=Need+help%3F',
  );
});

test('createWhatsAppLink accepts WhatsApp URLs but rejects other hosts and invalid numbers', () => {
  assert.equal(createWhatsAppLink('https://wa.me/919876543210'), 'https://wa.me/919876543210');
  assert.equal(createWhatsAppLink('https://example.com/919876543210'), '');
  assert.equal(createWhatsAppLink('919876543210'), '');
  assert.equal(createWhatsAppLink('1234'), '');
});

test('getWhatsAppDestination prefers a page-specific number and falls back to default', () => {
  assert.equal(
    getWhatsAppDestination({ whatsappNumbers: { contact: '+919999999999', default: '+918888888888' } }, 'contact'),
    '+919999999999',
  );
  assert.equal(
    getWhatsAppDestination({ whatsappNumbers: { default: '+918888888888' } }, 'contact'),
    '+918888888888',
  );
});

test('createWhatsAppShareLink creates a recipient-free share link', () => {
  assert.equal(
    createWhatsAppShareLink('Read this', 'https://example.com/article'),
    'https://wa.me/?text=Read+this%0Ahttps%3A%2F%2Fexample.com%2Farticle',
  );
});
