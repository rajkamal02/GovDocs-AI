import {
  BadRequestException,
  ConflictException,
  Controller,
  Post,
  Body,
  UnauthorizedException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { randomUUID, randomBytes, createHash } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { Throttle } from '@nestjs/throttler';
import { Public } from './common/auth';
import { CryptoService } from './common/crypto.service';
import { MailService } from './mail.service';
import { User, UserCredential, Folder, AuthToken } from './entities';

@Controller('auth')
export class AuthController {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly crypto: CryptoService,
    private readonly mail: MailService,
  ) {}

  private validateEmail(value: unknown): string {
    const email = String(value || '').trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Enter a valid email address.');
    }
    return email;
  }

  private validatePassword(value: unknown): string {
    if (typeof value !== 'string' || value.length < 10 ||
        Buffer.byteLength(value, 'utf8') > 72) {
      throw new BadRequestException(
        'Password must be at least 10 characters and at most 72 UTF-8 bytes.',
      );
    }
    return value;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async createToken(
    userId: string,
    purpose: 'verify_email' | 'reset_password',
    ttlMs: number,
  ): Promise<{ token: string; record: AuthToken }> {
    const token = randomBytes(32).toString('hex');
    const record = await this.db.getRepository(AuthToken).save(
      this.db.getRepository(AuthToken).create({
        userId,
        purpose,
        tokenHash: this.hashToken(token),
        expiresAt: new Date(Date.now() + ttlMs).toISOString(),
        usedAt: null,
      }),
    );
    return { token, record };
  }

  private async sendOrInvalidate(
    email: string,
    userId: string,
    purpose: 'verify_email' | 'reset_password',
  ): Promise<void> {
    const ttl = purpose === 'verify_email'
      ? 24 * 60 * 60 * 1000
      : 30 * 60 * 1000;

    const runner = this.db.createQueryRunner();

    await runner.connect();
    await runner.startTransaction();

    try {
      if (this.db.options.type === 'postgres') {
        await runner.query(
          'SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))',
          [userId, purpose],
        );
      }

      const tokens = runner.manager.getRepository(AuthToken);
      const token = randomBytes(32).toString('hex');

      const record = await tokens.save(tokens.create({
        userId,
        purpose,
        tokenHash: this.hashToken(token),
        expiresAt: new Date(Date.now() + ttl).toISOString(),
        usedAt: null,
      }));

      let sent = false;

      try {
        sent = purpose === 'verify_email'
          ? await this.mail.sendVerification(email, token)
          : await this.mail.sendPasswordReset(email, token);
      } catch {
        throw new ServiceUnavailableException(
          'Email delivery is unavailable. Please try again later.',
        );
      }

      if (!sent) {
        throw new ServiceUnavailableException(
          'Email delivery is unavailable. Please try again later.',
        );
      }

      await tokens.createQueryBuilder()
        .update(AuthToken)
        .set({ usedAt: new Date().toISOString() })
        .where(
          '"userId" = :userId AND "purpose" = :purpose AND "usedAt" IS NULL AND "id" != :id',
          { userId, purpose, id: record.id },
        )
        .execute();

      await runner.commitTransaction();
    } catch (error) {
      if (runner.isTransactionActive) {
        await runner.rollbackTransaction();
      }
      throw error;
    } finally {
      await runner.release();
    }
  }
  private issueSession(user: User) {
    const token = this.crypto.sign(
      {
        typ: 'session',
        sub: user.id,
        uid: user.id,
        ver: Number(user.authVersion || 0),
      },
      7 * 24 * 60 * 60,
    );

    return {
      token,
      user: { id: user.id, email: user.email, name: user.name },
    };
  }

  @Public()
  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async register(@Body() body: any) {
    const email = this.validateEmail(body?.email);
    const password = this.validatePassword(body?.password);
    const name = typeof body?.name === 'string'
      ? body.name.trim().slice(0, 100) || null
      : null;

    if (!this.mail.isConfigured) {
      throw new ServiceUnavailableException(
        'Email verification is not configured. Registration is temporarily unavailable.',
      );
    }

    const legacyUser = await this.db.getRepository(User)
      .createQueryBuilder('user')
      .where('LOWER(TRIM(user.email)) = :email', { email })
      .getOne();

    if (legacyUser) {
      throw new ConflictException(
        'An account with this email already exists. Account recovery is required.',
      );
    }

    const existing = await this.db.getRepository(UserCredential)
      .findOne({ where: { email } });

    if (existing) {
      throw new ConflictException('An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    try {
      const user = await this.db.transaction(async (manager) => {
        const users = manager.getRepository(User);
        const credentials = manager.getRepository(UserCredential);
        const folders = manager.getRepository(Folder);

        const createdUser = await users.save(users.create({
          clerkId: 'password:' + randomUUID(),
          email,
          name,
        }));

        await credentials.save(credentials.create({
          email,
          userId: createdUser.id,
          passwordHash,
          emailVerified: false,
        }));

        const defaults = [
          'Photos', 'Signatures', 'Identity', 'Certificates', 'Resume',
        ];

        await folders.save(defaults.map((folderName) =>
          folders.create({
            name: folderName,
            icon: null,
            userId: createdUser.id,
          }),
        ));

        return createdUser;
      });

      await this.sendOrInvalidate(email, user.id, 'verify_email');

      return {
        message: 'Registration successful. Check your email to verify your account before signing in.',
      };
    } catch (error: any) {
      if (error instanceof ConflictException ||
          error instanceof ServiceUnavailableException) throw error;

      if (error?.code === '23505' ||
          error?.driverError?.code === '23505' ||
          error?.code === 'SQLITE_CONSTRAINT' ||
          error?.errno === 19) {
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }
  }

  @Public()
  @Post('verify-email')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async verifyEmail(@Body() body: any) {
    if (typeof body?.token !== 'string' || body.token.length > 256) {
      throw new BadRequestException('Invalid or expired verification link.');
    }

    const now = new Date().toISOString();
    const tokenHash = this.hashToken(body.token);

    await this.db.transaction(async (manager) => {
      const tokens = manager.getRepository(AuthToken);
      const record = await tokens.findOne({
        where: { tokenHash, purpose: 'verify_email', usedAt: null },
      });

      if (!record || record.expiresAt <= now) {
        throw new BadRequestException('Invalid or expired verification link.');
      }

      const consumed = await tokens.createQueryBuilder()
        .update(AuthToken)
        .set({ usedAt: now })
        .where('"id" = :id AND "usedAt" IS NULL AND "expiresAt" > :now',
          { id: record.id, now })
        .execute();

      if (consumed.affected !== 1) {
        throw new BadRequestException('Invalid or expired verification link.');
      }

      const result = await manager.getRepository(UserCredential).update(
        { userId: record.userId },
        { emailVerified: true },
      );

      if (!result.affected) {
        throw new BadRequestException('Account not found.');
      }
    });

    return { message: 'Email verified successfully. You can now sign in.' };
  }

  @Public()
  @Post('resend-verification')
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  async resendVerification(@Body() body: any) {
    const email = this.validateEmail(body?.email);

    if (!this.mail.isConfigured) {
      throw new ServiceUnavailableException('Email delivery is unavailable.');
    }

    const credential = await this.db.getRepository(UserCredential)
      .findOne({ where: { email } });

    if (credential && !credential.emailVerified) {
      try {
        await this.sendOrInvalidate(email, credential.userId, 'verify_email');
      } catch (error) {
        if (!(error instanceof ServiceUnavailableException)) throw error;
      }
    }

    return {
      message: 'If the account requires verification, a verification email has been sent.',
    };
  }

  @Public()
  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async login(@Body() body: any) {
    const email = this.validateEmail(body?.email);

    if (typeof body?.password !== 'string' ||
        Buffer.byteLength(body.password, 'utf8') > 72) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const credential = await this.db.getRepository(UserCredential)
      .findOne({ where: { email } });

    if (!credential ||
        !(await bcrypt.compare(body.password, credential.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (!credential.emailVerified) {
      throw new UnauthorizedException(
        'Please verify your email before signing in.',
      );
    }

    const user = await this.db.getRepository(User)
      .findOne({ where: { id: credential.userId } });

    if (!user) throw new UnauthorizedException('Invalid email or password.');

    return this.issueSession(user);
  }

  @Public()
  @Post('forgot-password')
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  async forgotPassword(@Body() body: any) {
    const email = this.validateEmail(body?.email);

    if (!this.mail.isConfigured) {
      throw new ServiceUnavailableException('Password reset email is unavailable.');
    }

    const credential = await this.db.getRepository(UserCredential)
      .findOne({ where: { email } });

    if (credential) {
      try {
        await this.sendOrInvalidate(email, credential.userId, 'reset_password');
      } catch (error) {
        if (!(error instanceof ServiceUnavailableException)) throw error;
      }
    }

    return {
      message: 'If an account exists for this email, password reset instructions have been sent.',
    };
  }

  @Public()
  @Post('reset-password')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async resetPassword(@Body() body: any) {
    if (typeof body?.token !== 'string' || body.token.length > 256) {
      throw new BadRequestException('Invalid or expired password reset link.');
    }

    const password = this.validatePassword(body?.password);
    const passwordHash = await bcrypt.hash(password, 12);
    const tokenHash = this.hashToken(body.token);
    const now = new Date().toISOString();

    await this.db.transaction(async (manager) => {
      const tokens = manager.getRepository(AuthToken);
      const record = await tokens.findOne({
        where: { tokenHash, purpose: 'reset_password', usedAt: null },
      });

      if (!record || record.expiresAt <= now) {
        throw new BadRequestException('Invalid or expired password reset link.');
      }

      const consumed = await tokens.createQueryBuilder()
        .update(AuthToken)
        .set({ usedAt: now })
        .where('"id" = :id AND "usedAt" IS NULL AND "expiresAt" > :now',
          { id: record.id, now })
        .execute();

      if (consumed.affected !== 1) {
        throw new BadRequestException('Invalid or expired password reset link.');
      }

      const credentialUpdate = await manager.getRepository(UserCredential)
        .update({ userId: record.userId }, { passwordHash });

      if (!credentialUpdate.affected) {
        throw new BadRequestException('Account not found.');
      }

      const user = await manager.getRepository(User).findOne({
        where: { id: record.userId },
      });

      if (!user) throw new BadRequestException('Account not found.');

      user.authVersion = Number(user.authVersion || 0) + 1;
      await manager.getRepository(User).save(user);

      await tokens.createQueryBuilder()
        .update(AuthToken)
        .set({ usedAt: now })
        .where('"userId" = :userId AND "purpose" = :purpose AND "usedAt" IS NULL',
          { userId: record.userId, purpose: 'reset_password' })
        .execute();
    });

    return { message: 'Password reset successful. Please sign in again.' };
  }
}
