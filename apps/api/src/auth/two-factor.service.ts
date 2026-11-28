import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

const ISSUER = 'Ring Zero';
const STEP_MS = 30_000;
const RATE_WINDOW_MS = 60_000;
const LOCKOUT_MS = 15 * 60_000;
const MAX_ATTEMPTS = 5;

const RESET_LIMITS = {
  twoFactorAttemptCount: 0,
  twoFactorAttemptStart: null,
  twoFactorFailures: 0,
  twoFactorLockedUntil: null,
} as const;

const USER_SELECT = {
  id: true,
  username: true,
  passwordHash: true,
  bannedAt: true,
  twoFactorEnabled: true,
  twoFactorSecret: true,
  twoFactorRecoveryCodeHashes: true,
  twoFactorLastUsedStep: true,
  twoFactorAttemptCount: true,
  twoFactorAttemptStart: true,
  twoFactorFailures: true,
  twoFactorLockedUntil: true,
} satisfies Prisma.UserSelect;

type TwoFactorUser = Prisma.UserGetPayload<{ select: typeof USER_SELECT }>;
type Outcome<T> = { ok: true; data: T } | { ok: false; error: HttpException };

@Injectable()
export class TwoFactorService {
  private readonly key: Buffer;

  constructor(private readonly prisma: PrismaService, config: ConfigService, private readonly auth: AuthService) {
    const raw = config.getOrThrow<string>('TWO_FACTOR_ENCRYPTION_KEY').trim();
    this.key = /^[a-f0-9]{64}$/i.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64');
    if (this.key.length !== 32) {
      throw new Error('TWO_FACTOR_ENCRYPTION_KEY must decode to 32 bytes.');
    }
  }

  async getStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { bannedAt: true, twoFactorEnabled: true, passwordHash: true },
    });
    if (!user || user.bannedAt) throw new UnauthorizedException('This account is unavailable.');
    return { enabled: user.twoFactorEnabled, hasPassword: Boolean(user.passwordHash) };
  }

  async setup(userId: string): Promise<{ manualKey: string; qr: string }> {
    const { manualKey, username } = await this.withLockedUser(userId, async (tx, user) => {
      if (user.twoFactorEnabled) return fail(new BadRequestException('Two-factor authentication is already enabled.'));
      const secret = authenticator.generateSecret();
      await tx.user.update({
        where: { id: userId },
        data: { twoFactorSecret: encrypt(this.key, secret), twoFactorEnabled: false, twoFactorLastUsedStep: null },
      });
      return ok({ manualKey: secret, username: user.username });
    });
    const qr = await QRCode.toDataURL(authenticator.keyuri(username, ISSUER, manualKey));
    return { manualKey, qr };
  }

  enable(userId: string, code: string) {
    return this.issueRecoveryCodes(userId, code, 'enable');
  }

  regenerateRecoveryCodes(userId: string, code: string) {
    return this.issueRecoveryCodes(userId, code, 'regenerate');
  }

  private issueRecoveryCodes(userId: string, code: string, action: 'enable' | 'regenerate') {
    return this.withLockedUser(userId, async (tx, user, now) => {
      if (action === 'enable' && user.twoFactorEnabled) {
        return fail(new BadRequestException('Two-factor authentication is already enabled.'));
      }
      if (action === 'regenerate' && !user.twoFactorEnabled) {
        return fail(new BadRequestException('Two-factor authentication is not enabled.'));
      }
      if (!user.twoFactorSecret) return fail(new BadRequestException('Start two-factor authentication setup before enabling it.'));
      const proof = await this.checkCode(tx, user, code, now, 'totp', new BadRequestException('Invalid authenticator code.'));
      if (!proof.ok) return proof;

      const recoveryCodes = Array.from({ length: 8 }, () =>
        randomBytes(8).toString('hex').match(/.{4}/g)!.join('-'),
      );
      await tx.user.update({
        where: { id: userId },
        data: {
          ...proof.data,
          twoFactorEnabled: true,
          twoFactorRecoveryCodeHashes: recoveryCodes.map((value) => this.recoveryCodeHash(value)),
          ...RESET_LIMITS,
        },
      });
      return ok({ recoveryCodes });
    });
  }

  verify(userId: string, code: string) {
    return this.withLockedUser(userId, async (tx, user, now) => {
      if (!user.twoFactorEnabled || !user.twoFactorSecret) {
        return fail(new UnauthorizedException('Two-factor authentication is not enabled.'));
      }
      const proof = await this.checkCode(tx, user, code, now, 'either', new UnauthorizedException('Invalid authenticator or recovery code.'));
      if (!proof.ok) return proof;

      const session = await this.auth.createSession(userId, user.username, tx);
      await tx.user.update({
        where: { id: userId },
        data: { ...proof.data, ...RESET_LIMITS },
      });
      return ok(session);
    });
  }

  disable(userId: string, password: string | undefined, code: string): Promise<void> {
    return this.withLockedUser(userId, async (tx, user, now) => {
      if (!user.twoFactorEnabled || !user.twoFactorSecret) {
        return fail(new BadRequestException('Two-factor authentication is not enabled.'));
      }
      const limitErr = checkThrottle(user, now);
      if (limitErr) return fail(limitErr);

      if (user.passwordHash && (!password || !(await bcrypt.compare(password, user.passwordHash)))) {
        return failAfterRecord(tx, user, now, new UnauthorizedException('Invalid password.'));
      }
      const proof = await this.checkCode(tx, user, code, now, 'either', new BadRequestException('Invalid authenticator or recovery code.'));
      if (!proof.ok) return proof;

      await tx.user.update({
        where: { id: userId },
        data: {
          twoFactorEnabled: false,
          twoFactorSecret: null,
          twoFactorLastUsedStep: null,
          twoFactorRecoveryCodeHashes: [],
          ...RESET_LIMITS,
        },
      });
      return ok(undefined);
    });
  }

  private recoveryCodeHash(code: string): string {
    return createHmac('sha256', this.key).update(code.replace(/[\s-]/g, '').toLowerCase()).digest('hex');
  }

  private async checkCode(
    tx: Prisma.TransactionClient,
    user: TwoFactorUser,
    code: string,
    now: number,
    accepts: 'totp' | 'either',
    invalidError: HttpException,
  ): Promise<Outcome<{ twoFactorLastUsedStep: number } | { twoFactorRecoveryCodeHashes: string[] }>> {
    const limitErr = checkThrottle(user, now);
    if (limitErr) return fail(limitErr);
    const step = matchTotpStep(decrypt(this.key, user.twoFactorSecret!), code, user.twoFactorLastUsedStep, now);
    if (step !== null) return ok({ twoFactorLastUsedStep: step });
    if (accepts === 'either') {
      const hashBuf = Buffer.from(this.recoveryCodeHash(code), 'hex');
      const remaining = user.twoFactorRecoveryCodeHashes.filter((stored) => {
        const storedBuf = Buffer.from(stored, 'hex');
        return storedBuf.length !== hashBuf.length || !timingSafeEqual(storedBuf, hashBuf);
      });
      if (remaining.length < user.twoFactorRecoveryCodeHashes.length) {
        return ok({ twoFactorRecoveryCodeHashes: remaining });
      }
    }
    return failAfterRecord(tx, user, now, invalidError);
  }

  // Return Outcome instead of throwing inside $transaction so lockout updates commit.
  private async withLockedUser<T>(
    userId: string,
    fn: (tx: Prisma.TransactionClient, user: TwoFactorUser, now: number) => Promise<Outcome<T>>,
  ): Promise<T> {
    const outcome = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
      const user = await tx.user.findUnique({ where: { id: userId }, select: USER_SELECT });
      if (!user || user.bannedAt) return fail(new UnauthorizedException('This account is unavailable.'));
      return fn(tx, user, Date.now());
    });
    if (!outcome.ok) throw outcome.error;
    return outcome.data;
  }
}

const ok = <T>(data: T): Outcome<T> => ({ ok: true, data });
const fail = (error: HttpException): Outcome<never> => ({ ok: false, error });

function encrypt(key: Buffer, text: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return `v1:${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${data.toString('base64')}`;
}

function decrypt(key: Buffer, encoded: string): string {
  const [version, iv, tag, data] = encoded.split(':');
  if (version !== 'v1' || !iv || !tag || !data) throw new Error('Malformed two-factor secret');
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
}

function checkThrottle(user: TwoFactorUser, now: number): HttpException | null {
  if (user.twoFactorLockedUntil && user.twoFactorLockedUntil.getTime() > now) {
    return new HttpException('Too many failed attempts. Wait up to 15 minutes and try again.', HttpStatus.TOO_MANY_REQUESTS);
  }
  if (user.twoFactorAttemptStart && now - user.twoFactorAttemptStart.getTime() < RATE_WINDOW_MS && user.twoFactorAttemptCount >= MAX_ATTEMPTS) {
    return new HttpException('Too many attempts. Wait 1 minute and try again.', HttpStatus.TOO_MANY_REQUESTS);
  }
  return null;
}

async function failAfterRecord(
  tx: Prisma.TransactionClient,
  user: TwoFactorUser,
  now: number,
  error: HttpException,
): Promise<Outcome<never>> {
  const lockExpired = Boolean(user.twoFactorLockedUntil && user.twoFactorLockedUntil.getTime() <= now);
  const inWindow = Boolean(user.twoFactorAttemptStart && now - user.twoFactorAttemptStart.getTime() < RATE_WINDOW_MS);
  const failures = (lockExpired ? 0 : user.twoFactorFailures) + 1;
  const lockedUntil = failures >= MAX_ATTEMPTS ? new Date(now + LOCKOUT_MS) : null;

  await tx.user.update({
    where: { id: user.id },
    data: {
      twoFactorAttemptCount: inWindow ? user.twoFactorAttemptCount + 1 : 1,
      twoFactorAttemptStart: inWindow ? user.twoFactorAttemptStart : new Date(now),
      twoFactorFailures: lockedUntil ? 0 : failures,
      twoFactorLockedUntil: lockedUntil,
    },
  });
  return fail(error);
}

function matchTotpStep(secret: string, rawCode: string, lastUsedStep: number | null, now: number): number | null {
  const code = rawCode.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(code)) return null;
  const current = Math.floor(now / STEP_MS);

  for (const delta of [-1, 0, 1]) {
    const step = current + delta;
    const expected = authenticator.clone({ epoch: step * STEP_MS }).generate(secret);
    if (expected.length === code.length && timingSafeEqual(Buffer.from(code), Buffer.from(expected))) {
      return lastUsedStep !== null && step <= lastUsedStep ? null : step;
    }
  }
  return null;
}
