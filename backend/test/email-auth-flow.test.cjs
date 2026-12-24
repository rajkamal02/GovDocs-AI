process.env.NODE_ENV = 'test';
process.env.CLERK_SECRET_KEY = 'sk_test_email_auth_only';
process.env.ENCRYPTION_KEY = 'govdocs-email-auth-test-key-only';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { DataSource } = require('typeorm');
const {
  BadRequestException,
  UnauthorizedException,
  ServiceUnavailableException,
} = require('@nestjs/common');

const { User, UserCredential, Folder, AuthToken } = require('../dist/entities.js');
const { AuthController } = require('../dist/auth.controller.js');
const bcrypt = require('bcryptjs');

let db, controller, mail, crypto;

test.beforeEach(async () => {
  db = new DataSource({
    type: 'sqljs',
    autoSave: false,
    entities: [User, UserCredential, Folder, AuthToken],
    synchronize: true,
    logging: false,
  });
  await db.initialize();

  mail = {
    isConfigured: true,
    verificationTokens: [],
    resetTokens: [],
    async sendVerification(email, token) {
      this.verificationTokens.push({ email, token });
      return true;
    },
    async sendPasswordReset(email, token) {
      this.resetTokens.push({ email, token });
      return true;
    },
  };

  crypto = {
    lastPayload: null,
    sign(payload) {
      this.lastPayload = payload;
      return 'body.signature';
    },
    verify() {
      return this.lastPayload;
    },
  };

  controller = new AuthController(db, crypto, mail);
});

test.afterEach(async () => {
  if (db && db.isInitialized) await db.destroy();
});

async function register() {
  return controller.register({
    email: 'test@example.com',
    password: 'StrongPassword123',
    name: 'Test User',
  });
}

test('registration creates an unverified account and hashed token', async () => {
  const result = await register();
  assert.match(result.message, /verify/i);
  assert.equal(mail.verificationTokens.length, 1);

  const credential = await db.getRepository(UserCredential).findOne({
    where: { email: 'test@example.com' },
  });
  assert.ok(credential);
  assert.equal(credential.emailVerified, false);
  assert.equal(
    await bcrypt.compare('StrongPassword123', credential.passwordHash),
    true,
  );

  const token = await db.getRepository(AuthToken).findOne({
    where: { userId: credential.userId },
  });
  assert.equal(
    token.tokenHash,
    createHash('sha256').update(mail.verificationTokens[0].token).digest('hex'),
  );

  const folders = await db.getRepository(Folder).find({
    where: { userId: credential.userId },
  });
  assert.equal(folders.length, 5);
});

test('unverified account cannot log in', async () => {
  await register();
  await assert.rejects(
    controller.login({ email: 'test@example.com', password: 'StrongPassword123' }),
    error => error instanceof UnauthorizedException,
  );
});

test('verification enables login and token cannot be reused', async () => {
  await register();
  const token = mail.verificationTokens[0].token;

  await controller.verifyEmail({ token });

  const credential = await db.getRepository(UserCredential).findOne({
    where: { email: 'test@example.com' },
  });
  assert.equal(credential.emailVerified, true);

  const session = await controller.login({
    email: 'test@example.com',
    password: 'StrongPassword123',
  });
  assert.equal(session.token, 'body.signature');

  await assert.rejects(
    controller.verifyEmail({ token }),
    error => error instanceof BadRequestException,
  );
});

test('expired verification token is rejected', async () => {
  await register();

  const token = await db.getRepository(AuthToken).findOne({
    where: { userId: (await db.getRepository(UserCredential).findOne({
      where: { email: 'test@example.com' },
    })).userId },
  });

  await db.getRepository(AuthToken).update(
    { id: token.id },
    { expiresAt: new Date(Date.now() - 60000).toISOString() },
  );

  await assert.rejects(
    controller.verifyEmail({ token: mail.verificationTokens[0].token }),
    error => error instanceof BadRequestException,
  );
});

test('password reset changes password and increments authVersion', async () => {
  await register();
  await controller.verifyEmail({ token: mail.verificationTokens[0].token });

  await controller.forgotPassword({ email: 'test@example.com' });
  assert.equal(mail.resetTokens.length, 1);

  await controller.resetPassword({
    token: mail.resetTokens[0].token,
    password: 'NewStrongPassword456',
  });

  const credential = await db.getRepository(UserCredential).findOne({
    where: { email: 'test@example.com' },
  });
  assert.equal(
    await bcrypt.compare('NewStrongPassword456', credential.passwordHash),
    true,
  );

  const user = await db.getRepository(User).findOne({
    where: { id: credential.userId },
  });
  assert.equal(user.authVersion, 1);
});

test('registration fails safely when SMTP is unavailable', async () => {
  mail.isConfigured = false;

  await assert.rejects(
    register(),
    error => error instanceof ServiceUnavailableException,
  );
  assert.equal(await db.getRepository(UserCredential).count(), 0);
});


test('resend verification does not reveal account existence when SMTP fails', async () => {
  await register();

  mail.sendVerification = async () => {
    throw new Error('SMTP connection failed');
  };

  const existingEmail = await controller.resendVerification({
    email: 'test@example.com',
  });

  const unknownEmail = await controller.resendVerification({
    email: 'unknown@example.com',
  });

  assert.deepEqual(existingEmail, unknownEmail);
});

test('forgot password does not reveal account existence when SMTP fails', async () => {
  await register();

  mail.sendPasswordReset = async () => {
    throw new Error('SMTP connection failed');
  };

  const existingEmail = await controller.forgotPassword({
    email: 'test@example.com',
  });

  const unknownEmail = await controller.forgotPassword({
    email: 'unknown@example.com',
  });

  assert.deepEqual(existingEmail, unknownEmail);
});