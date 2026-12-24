import {
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { verifyToken } from '@clerk/backend';
import { config } from '../config';
import { User } from '../entities';
import { CryptoService } from './crypto.service';

export const Public = () => SetMetadata('isPublic', true);

export const CurrentUser = createParamDecorator(
  (_data, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest().user as User,
);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    private readonly crypto: CryptoService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      'isPublic',
      [ctx.getHandler(), ctx.getClass()],
    );

    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest();
    const header = String(req.headers.authorization || '');

    if (!header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Please sign in.');
    }

    const token = header.slice(7).trim();

    if (!token) {
      throw new UnauthorizedException('Please sign in.');
    }

    const segments = token.split('.');
    let user: User | null = null;

    // Legacy Clerk JWTs contain three segments.
    if (segments.length === 3 && segments.every(Boolean)) {
      if (!config.clerkSecret) {
        throw new UnauthorizedException(
          'Session expired. Please sign in again.',
        );
      }

      let clerkSubject: string;

      try {
        const payload = await verifyToken(token, {
          secretKey: config.clerkSecret,
        });

        if (typeof payload.sub !== 'string' || !payload.sub.trim()) {
          throw new Error('Missing Clerk subject');
        }

        clerkSubject = payload.sub;
      } catch {
        throw new UnauthorizedException(
          'Session expired. Please sign in again.',
        );
      }

      // Database failures must propagate as server errors, not 401.
      // Resolve only by the original immutable Clerk identifier.
      // Never link accounts by email.
      user = await this.users.findOne({
        where: { clerkId: clerkSubject },
      });

      if (!user) {
        throw new UnauthorizedException(
          'Account not found. Please sign in again.',
        );
      }
    } else if (segments.length === 2 && segments.every(Boolean)) {
      // New email/password sessions use the application's signed token.
      const payload = this.crypto.verify(token);

      if (
        !payload ||
        payload.typ !== 'session' ||
        typeof payload.sub !== 'string' ||
        !payload.sub ||
        typeof payload.uid !== 'string' ||
        payload.uid !== payload.sub
      ) {
        throw new UnauthorizedException(
          'Session expired. Please sign in again.',
        );
      }

      user = await this.users.findOne({
        where: { id: payload.sub },
      });

      if (!user) {
        throw new UnauthorizedException(
          'Account not found. Please sign in again.',
        );
      }

      // Revoke application sessions after password reset.
      // Legacy tokens without a version remain valid only at version zero.
      if (Number(payload.ver ?? 0) !== Number(user.authVersion || 0)) {
        throw new UnauthorizedException(
          'Session expired. Please sign in again.',
        );
      }
    } else {
      throw new UnauthorizedException(
        'Session expired. Please sign in again.',
      );
    }

    req.user = user;
    return true;
  }

  // No authentication cache is used, so deleted accounts cannot
  // remain accessible through a stale cached user object.
  forget(_userId: string): void {}
}
