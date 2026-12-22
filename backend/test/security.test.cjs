process.env.NODE_ENV = 'test';
process.env.ENCRYPTION_KEY = 'govdocs-automated-test-key-only-2026-never-use-in-production';

const test = require('node:test');
const assert = require('node:assert/strict');

const { CryptoService } = require('../dist/common/crypto.service.js');
const { AuthGuard } = require('../dist/common/auth.js');
const { UnauthorizedException } = require('@nestjs/common');

const cryptoService = new CryptoService();

test('AES-256-GCM encrypts and decrypts data for the same user', () => {
  const original = Buffer.from('GovDocs private document test');
  const encrypted = cryptoService.encrypt('user-A', original);

  assert.notDeepEqual(encrypted, original);
  assert.deepEqual(cryptoService.decrypt('user-A', encrypted), original);
});

test('one user cannot decrypt another user data', () => {
  const encrypted = cryptoService.encrypt(
    'user-A',
    Buffer.from('private document')
  );

  assert.throws(() => cryptoService.decrypt('user-B', encrypted));
});

test('tampered encrypted data is rejected', () => {
  const encrypted = cryptoService.encrypt(
    'user-A',
    Buffer.from('important document')
  );

  encrypted[encrypted.length - 1] ^= 0xff;

  assert.throws(() => cryptoService.decrypt('user-A', encrypted));
});

test('corrupt short encrypted data is rejected', () => {
  assert.throws(
    () => cryptoService.decrypt('user-A', Buffer.from('short')),
    /Corrupt file/
  );
});

test('valid signed token verifies successfully', () => {
  const token = cryptoService.sign(
    { typ: 'session', sub: 'user-A', uid: 'user-A' },
    300
  );

  const payload = cryptoService.verify(token);

  assert.equal(payload.typ, 'session');
  assert.equal(payload.sub, 'user-A');
  assert.equal(payload.uid, 'user-A');
});

test('expired signed token is rejected', () => {
  const token = cryptoService.sign(
    { typ: 'session', sub: 'user-A', uid: 'user-A' },
    -10
  );

  assert.equal(cryptoService.verify(token), null);
});

test('tampered signed token is rejected', () => {
  const token = cryptoService.sign(
    { typ: 'session', sub: 'user-A', uid: 'user-A' },
    300
  );

  const last = token[token.length - 1];
  const tampered = token.slice(0, -1) + (last === 'A' ? 'B' : 'A');

  assert.equal(cryptoService.verify(tampered), null);
});

test('signature byte tampering is rejected', () => {
  const token = cryptoService.sign(
    { typ: 'session', sub: 'user-A', uid: 'user-A' },
    300
  );

  const parts = token.split('.');
  const first = parts[1][0];
  parts[1] = (first === 'A' ? 'B' : 'A') + parts[1].slice(1);

  assert.equal(cryptoService.verify(parts.join('.')), null);
});

test('extra token segments are rejected', () => {
  const token = cryptoService.sign(
    { typ: 'session', sub: 'user-A', uid: 'user-A' },
    300
  );

  assert.equal(cryptoService.verify(token + '.extra'), null);
});

test('malformed signed token is rejected', () => {
  assert.equal(cryptoService.verify('not-a-valid-token'), null);
});

function createContext(request) {
  return {
    getHandler: () => function handler() {},
    getClass: () => class Controller {},
    switchToHttp: () => ({
      getRequest: () => request
    })
  };
}

function createGuard({ isPublic = false, user = null, payload = null } = {}) {
  const reflector = {
    getAllAndOverride: () => isPublic
  };

  const users = {
    findOne: async () => user
  };

  const crypto = {
    verify: () => payload
  };

  return new AuthGuard(reflector, users, crypto);
}

test('public route is allowed without a session', async () => {
  const guard = createGuard({ isPublic: true });
  const request = { headers: {} };

  assert.equal(await guard.canActivate(createContext(request)), true);
});

test('request without bearer token is rejected', async () => {
  const guard = createGuard();
  const request = { headers: {} };

  await assert.rejects(
    guard.canActivate(createContext(request)),
    UnauthorizedException
  );
});

test('invalid session payload is rejected', async () => {
  const guard = createGuard({
    payload: { typ: 'wrong', sub: 'user-A', uid: 'user-A' }
  });

  const request = { headers: { authorization: 'Bearer body.signature' } };

  await assert.rejects(
    guard.canActivate(createContext(request)),
    UnauthorizedException
  );
});

test('mismatched user identifiers are rejected', async () => {
  const guard = createGuard({
    payload: { typ: 'session', sub: 'user-A', uid: 'user-B' }
  });

  const request = { headers: { authorization: 'Bearer body.signature' } };

  await assert.rejects(
    guard.canActivate(createContext(request)),
    UnauthorizedException
  );
});

test('session for a missing account is rejected', async () => {
  const guard = createGuard({
    user: null,
    payload: { typ: 'session', sub: 'user-A', uid: 'user-A' }
  });

  const request = { headers: { authorization: 'Bearer body.signature' } };

  await assert.rejects(
    guard.canActivate(createContext(request)),
    UnauthorizedException
  );
});

test('valid session loads account and allows request', async () => {
  const account = { id: 'user-A', email: 'test@example.invalid' };

  const guard = createGuard({
    user: account,
    payload: { typ: 'session', sub: 'user-A', uid: 'user-A' }
  });

  const request = {
    headers: { authorization: 'Bearer body.signature' }
  };

  assert.equal(await guard.canActivate(createContext(request)), true);
  assert.equal(request.user, account);
});