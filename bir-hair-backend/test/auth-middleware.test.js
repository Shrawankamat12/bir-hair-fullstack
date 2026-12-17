const test = require('node:test');
const assert = require('node:assert/strict');
const { protect } = require('../src/middleware/auth.middleware');
const { adminOnly } = require('../src/middleware/admin.middleware');

test('rejects missing credentials and blocks non-admin access', async () => {
  let statusCode;
  let authError;
  const response = {
    status(code) {
      statusCode = code;
      return this;
    },
  };

  await protect({ headers: {}, cookies: {} }, response, (error) => {
    authError = error;
  });
  assert.equal(statusCode, 401);
  assert.match(authError.message, /no token/i);

  let nextCalled = false;
  let adminStatus;
  assert.throws(() => adminOnly({ user: { role: 'customer' } }, {
    status(code) {
      adminStatus = code;
      return this;
    },
  }, () => {
    nextCalled = true;
  }), /Admin access only/);
  assert.equal(adminStatus, 403);
  assert.equal(nextCalled, false);
});
