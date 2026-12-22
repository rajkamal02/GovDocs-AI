import {
  BadRequestException,
  ConflictException,
  Controller,
  Post,
  Body,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { Throttle } from '@nestjs/throttler';
import { Public } from './common/auth';
import { CryptoService } from './common/crypto.service';
import { User, UserCredential, Folder } from './entities';

@Controller('auth')
export class AuthController {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly crypto: CryptoService,
  ) {}

  private validateEmail(value: unknown): string {
    const email = String(value || '').trim().toLowerCase();

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new BadRequestException('Enter a valid email address.');
    }

    return email;
  }

  private validatePassword(value: unknown): string {
    if (typeof value !== 'string') {
      throw new BadRequestException('Enter a password.');
    }

    if (value.length < 10) {
      throw new BadRequestException('Password must be at least 10 characters.');
    }

    if (Buffer.byteLength(value, 'utf8') > 72) {
      throw new BadRequestException('Password must not exceed 72 UTF-8 bytes.');
    }

    return value;
  }

  private issueSession(user: User) {
    const token = this.crypto.sign(
      { typ: 'session', sub: user.id, uid: user.id },
      7 * 24 * 60 * 60,
    );

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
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

    // Never create a second account for an existing legacy Clerk user.
    const legacyUser = await this.db.getRepository(User)
      .createQueryBuilder('user')
      .where('LOWER(TRIM(user.email)) = :email', { email })
      .getOne();

    if (legacyUser) {
      throw new ConflictException(
        'An account with this email already exists. Account recovery is required.',
      );
    }

    const existing = await this.db.getRepository(UserCredential).findOne({
      where: { email },
    });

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
        }));

        const defaults = [
          { name: 'Photos', icon: null },
          { name: 'Signatures', icon: null },
          { name: 'Identity', icon: null },
          { name: 'Certificates', icon: null },
          { name: 'Resume', icon: null },
        ];

        await folders.save(
          defaults.map((folder) => folders.create({
            ...folder,
            userId: createdUser.id,
          })),
        );

        return createdUser;
      });

      return this.issueSession(user);
    } catch (error: any) {
      if (error instanceof ConflictException) throw error;

      if (
        error?.code === '23505' ||
        error?.driverError?.code === '23505' ||
        error?.code === 'SQLITE_CONSTRAINT' ||
        error?.errno === 19
      ) {
        throw new ConflictException('An account with this email already exists.');
      }

      throw error;
    }
  }

  @Public()
  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async login(@Body() body: any) {
    const email = this.validateEmail(body?.email);

    if (
      typeof body?.password !== 'string' ||
      Buffer.byteLength(body.password, 'utf8') > 72
    ) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const credential = await this.db.getRepository(UserCredential).findOne({
      where: { email },
    });

    if (!credential) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const valid = await bcrypt.compare(body.password, credential.passwordHash);

    if (!valid) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const user = await this.db.getRepository(User).findOne({
      where: { id: credential.userId },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    return this.issueSession(user);
  }
}