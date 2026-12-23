const AppError = require('./AppError');

function isHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isLocalUploadPath(value) {
  return /^\/?uploads\/[A-Za-z0-9._/-]+$/.test(value) && !value.includes('..');
}

function validateSeoFields(payload) {
  if (payload.seoCanonicalUrl && !isHttpsUrl(payload.seoCanonicalUrl)) {
    throw new AppError('seoCanonicalUrl must be an absolute HTTPS URL.', 400);
  }
  if (payload.seoShareImage && !isHttpsUrl(payload.seoShareImage) && !isLocalUploadPath(payload.seoShareImage)) {
    throw new AppError('seoShareImage must be an HTTPS URL or an uploaded image path.', 400);
  }
}

module.exports = validateSeoFields;
