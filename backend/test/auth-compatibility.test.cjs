process.env.NODE_ENV = 'test';
process.env.CLERK_SECRET_KEY = 'sk_test_auth-compatibility-only';
process.env.ENCRYPTION_KEY = 'govdocs-auth-compatibility-test-key-only';

const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

let clerkCalls = [];

const originalLoad = Module._load;

Module._load = function(request, parent, isMain) {
  if (request === '@clerk/backend') {
    return {
      verifyToken: async (token, options) => {
        clerkCalls.push({ token, options });

        if (token === 'header.payload.signature') {
          return { sub: 'existing-clerk-user' };
        }

        if (token === 'header.missing-sub.signature') {
          return {};
        }

        throw new Error('Invalid Clerk token');
      },
    };
  }

  return originalLoad.apply(this, arguments);
};

const { AuthGuard } = require('../dist/common/auth.js');
const { UnauthorizedException } = require('@nestjs/common');

Module._load = originalLoad;

function createContext(request, isPublic = false) {
  return {
    getHandler: () => function handler() {},
    getClass: () => class TestController {},
    switchToHttp: () => ({ getRequest: () => request }),
  };
}

function createGuard({
  account = null,
  payload = null,
  isPublic = false,
  lookupError = null,
} = {}) {
  const lookups = [];

  const reflector = {
    getAllAndOverride: () => isPublic,
  };

  const users = {
    findOne: async (options) => {
      lookups.push(options);
      if (lookupError) throw lookupError;
      return account;
    },
  };

  const crypto = {
    verify: (token) =>
      token === 'body.signature' ? payload : null,
  };

  return {
    guard: new AuthGuard(reflector, users, crypto),
    lookups,
  };
}

test('valid Clerk JWT loads original user by clerkId', async () => {
  clerkCalls = [];

  const account = {
    id: 'original-user-id',
    clerkId: 'existing-clerk-user',
    email: 'legacy@example.invalid',
  };

  const { guard, lookups } = createGuard({ account });
  const request = {
    headers: { authorization: 'Bearer header.payload.signature' },
  };

  assert.equal(await guard.canActivate(createContext(request)), true);
  assert.equal(request.user, account);
  assert.deepEqual(lookups, [
    { where: { clerkId: 'existing-clerk-user' } },
  ]);
  assert.equal(clerkCalls.length, 1);
  assert.equal(clerkCalls[0].options.secretKey, process.env.CLERK_SECRET_KEY);
});

test('valid custom session loads user by database id', async () => {
  const account = {
    id: 'password-user-id',
    clerkId: 'password:unique-id',
  };

  const { guard, lookups } = createGuard({
    account,
    payload: {
      typ: 'session',
      sub: 'password-user-id',
      uid: 'password-user-id',
    },
  });

  const request = {
    headers: { authorization: 'Bearer body.signature' },
  };

  assert.equal(await guard.canActivate(createContext(request)), true);
  assert.equal(request.user, account);
  assert.deepEqual(lookups, [
    { where: { id: 'password-user-id' } },
  ]);
});

test('invalid Clerk JWT is rejected', async () => {
  const { guard } = createGuard();
  const request = {
    headers: { authorization: 'Bearer bad.payload.signature' },
  };

  await assert.rejects(
    guard.canActivate(createContext(request)),
    UnauthorizedException
  );
});

test('Clerk JWT without subject is rejected', async () => {
  const { guard } = createGuard();
  const request = {
    headers: { authorization: 'Bearer header.missing-sub.signature' },
  };

  await assert.rejects(
    guard.canActivate(createContext(request)),
    UnauthorizedException
  );
});

test('Clerk identity without matching database user is rejected', async () => {
  const { guard, lookups } = createGuard({ account: null });
  const request = {
    headers: { authorization: 'Bearer header.payload.signature' },
  };

  await assert.rejects(
    guard.canActivate(createContext(request)),
    UnauthorizedException
  );

  assert.deepEqual(lookups, [
    { where: { clerkId: 'existing-clerk-user' } },
  ]);
});

test('malformed token with extra segments is rejected', async () => {
  const { guard } = createGuard();
  const request = {
    headers: { authorization: 'Bearer one.two.three.four' },
  };

  await assert.rejects(
    guard.canActivate(createContext(request)),
    UnauthorizedException
  );
});

test('missing bearer token is rejected', async () => {
  const { guard } = createGuard();
  const request = { headers: {} };

  await assert.rejects(
    guard.canActivate(createContext(request)),
    UnauthorizedException
  );
});

test('public route does not require authentication', async () => {
  const { guard } = createGuard({ isPublic: true });
  const request = { headers: {} };

  assert.equal(await guard.canActivate(createContext(request)), true);
});

test('Clerk database lookup failure propagates without becoming 401', async () => {
  const databaseError = new Error('Database connection unavailable');
  const { guard, lookups } = createGuard({
    lookupError: databaseError,
  });

  const request = {
    headers: { authorization: 'Bearer header.payload.signature' },
  };

  await assert.rejects(
    guard.canActivate(createContext(request)),
    (error) => error === databaseError
  );

  assert.deepEqual(lookups, [
    { where: { clerkId: 'existing-clerk-user' } },
  ]);
});