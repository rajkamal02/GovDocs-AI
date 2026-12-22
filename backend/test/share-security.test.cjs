process.env.NODE_ENV = 'test';
process.env.ENCRYPTION_KEY = 'govdocs-share-test-key-only-2026-never-production';

const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');

const { ShareService } = require('../dist/share/share.service.js');
const { ForbiddenException, NotFoundException } = require('@nestjs/common');

const TOKEN = 'AbCdEf0123456789_abcdefghijk';

function makeLink(overrides = {}) {
  return {
    id: 'share-1',
    userId: 'user-A',
    token: TOKEN,
    label: 'Test document',
    targetType: 'document',
    documentId: 'doc-1',
    settings: null,
    recipe: null,
    passwordHash: null,
    expiresAt: null,
    viewLimit: null,
    views: 0,
    downloads: 0,
    revoked: false,
    createdAt: new Date(),
    ...overrides
  };
}

function makeService({ link = makeLink(), affected = 1, activityOverride = null } = {}) {
  const state = {
    link,
    saved: [],
    deleted: [],
    query: [],
    activity: [],
    docCalls: [],
    urlCalls: []
  };

  const repo = {
    find: async () => [state.link],
    findOne: async () => state.link,
    create: (value) => value,
    save: async (value) => {
      state.saved.push({ ...value });
      state.link = value;
      return value;
    },
    delete: async (value) => {
      state.deleted.push(value);
      return { affected: 1 };
    },
    createQueryBuilder: () => {
      const qb = {
        update(entity) { state.query.push({ update: entity.name }); return qb; },
        set(value) { state.query.push({ set: value }); return qb; },
        where(value, params) { state.query.push({ where: value, params }); return qb; },
        andWhere(value, params) { state.query.push({ andWhere: value, params }); return qb; },
        execute: async () => ({ affected })
      };
      return qb;
    }
  };

  const docs = {
    get: async (...args) => {
      state.docCalls.push(args);
      return {
        id: 'doc-1',
        name: 'Test document',
        originalName: 'test.pdf',
        mimeType: 'application/pdf'
      };
    },
    buffer: async () => Buffer.from('test')
  };

  const files = {
    docUrl: (...args) => {
      state.urlCalls.push(args);
      return 'https://files.example.invalid/document'
    },
    createTemp: async () => ({
      id: 'temp-1',
      url: 'https://files.example.invalid/temp'
    }),
    getTempBuffer: async () => null,
    removeTemp: async () => {}
  };

  const proc = { convert: async () => ({}) };
  const pkgs = { resolve: async () => ({}), buildZip: async () => ({}) };
  const activity = activityOverride || {
    log: async (...args) => { state.activity.push(args); }
  };

  return {
    service: new ShareService(repo, docs, files, proc, pkgs, activity),
    state
  };
}

test('public share info returns active status and increments views', async () => {
  const { service, state } = makeService();

  const result = await service.publicInfo(TOKEN);

  assert.equal(result.status, 'active');
  assert.equal(result.label, 'Test document');
  assert.equal(state.link.views, 1);
  assert.equal(state.saved.length, 1);
});

test('malformed share token is rejected', async () => {
  const { service } = makeService();

  await assert.rejects(
    service.publicInfo('bad'),
    NotFoundException
  );
});

test('revoked share link is not publicly accessible', async () => {
  const { service } = makeService({
    link: makeLink({ revoked: true })
  });

  const result = await service.publicInfo(TOKEN);

  assert.equal(result.status, 'revoked');
  assert.equal(result.label, null);

  await assert.rejects(service.access(TOKEN), ForbiddenException);
});

test('expired share link cannot be downloaded', async () => {
  const { service, state } = makeService({
    link: makeLink({ expiresAt: Date.now() - 10000 })
  });

  await assert.rejects(service.access(TOKEN), ForbiddenException);
  assert.equal(state.query.length, 0);
});

test('download limit blocks further access', async () => {
  const { service, state } = makeService({
    link: makeLink({ viewLimit: 2, downloads: 2 })
  });

  await assert.rejects(service.access(TOKEN), ForbiddenException);
  assert.equal(state.query.length, 0);
});

test('wrong password blocks access before document retrieval', async () => {
  const passwordHash = await bcrypt.hash('CorrectPassword123', 4);

  const { service, state } = makeService({
    link: makeLink({ passwordHash })
  });

  await assert.rejects(
    service.access(TOKEN, 'IncorrectPassword123'),
    ForbiddenException
  );

  assert.equal(state.docCalls.length, 0);
  assert.equal(state.query.length, 0);
});

test('correct password permits access and atomically increments downloads', async () => {
  const passwordHash = await bcrypt.hash('CorrectPassword123', 4);

  const { service, state } = makeService({
    link: makeLink({ passwordHash, viewLimit: 5 })
  });

  const result = await service.access(TOKEN, 'CorrectPassword123');

  assert.equal(result.name, 'test.pdf');
  assert.match(result.url, /\?dl=1$/);
  assert.equal(state.docCalls.length, 1);
  assert.equal(state.query.length >= 4, true);
  assert.equal(state.activity.length, 1);

  const update = state.query.find((entry) => entry.set);
  assert.equal(typeof update.set.downloads, 'function');

  const limitCondition = state.query.find(
    (entry) => entry.andWhere &&
      entry.andWhere.includes('"downloads" < "viewLimit"')
  );
  assert.ok(limitCondition);
});

test('concurrent limit race is rejected when atomic update affects zero rows', async () => {
  const { service, state } = makeService({
    link: makeLink({ viewLimit: 1, downloads: 0 }),
    affected: 0
  });

  await assert.rejects(service.access(TOKEN), ForbiddenException);

  assert.equal(state.query.length >= 4, true);
  assert.equal(state.activity.length, 0);
});

test('revoke only finds link belonging to requested owner', async () => {
  const { service, state } = makeService({ link: null });

  await assert.rejects(
    service.revoke('different-user', 'share-1'),
    NotFoundException
  );

  assert.equal(state.saved.length, 0);
});

test('remove scopes deletion to owner and link id', async () => {
  const { service, state } = makeService();

  const result = await service.remove('user-A', 'share-1');

  assert.equal(result.ok, true);
  assert.deepEqual(state.deleted, [{ id: 'share-1', userId: 'user-A' }]);
});
test('activity logging failure does not invalidate successful download', async () => {
  const { service } = makeService({
    activityOverride: {
      log: async () => {
        throw new Error('simulated activity log failure');
      }
    }
  });

  const result = await service.access(TOKEN);

  assert.equal(result.name, 'test.pdf');
  assert.match(result.url, /\?dl=1$/);
});