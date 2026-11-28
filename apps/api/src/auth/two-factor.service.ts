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
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';
import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service';

const ISSUER = 'Ring Zero';
const STEP_MS = 30_000;
const RATE_WINDOW_MS = 60_000;
const LOCKOUT_MS = 15 * 60_000;
const MAX_ATTEMPTS = 5;

const RECOVERY_CODE_COUNT = 10;
const RECOVERY_CODE_LENGTH = 10;
const RECOVERY_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const RECOVERY_CODE_REGEX = /^[2-9A-HJKMNP-Z]{10}$/;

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
  twoFactorLastUsedStep: true,
  twoFactorAttemptCount: true,
  twoFactorAttemptStart: true,
  twoFactorFailures: true,
  twoFactorLockedUntil: true,
} satisfies Prisma.UserSelect;

type TwoFactorUser = Prisma.UserGetPayload<{ select: typeof USER_SELECT }>;
type Outcome<T> = { ok: true; data: T } | { ok: false; error: HttpException };

export interface TwoFactorVerifyResult {
  username: string;
  usedRecoveryCode: boolean;
  recoveryCodesRemaining?: number;
}

@Injectable()
export class TwoFactorService {
  private readonly key: Buffer;
  private readonly recoveryKey: Buffer;

  constructor(private readonly prisma: PrismaService, config: ConfigService) {
    const raw = config.getOrThrow<string>('TWO_FACTOR_ENCRYPTION_KEY').trim();
    this.key = /^[a-f0-9]{64}$/i.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64');
    if (this.key.length !== 32) {
      throw new Error('TWO_FACTOR_ENCRYPTION_KEY must decode to 32 bytes.');
    }
    this.recoveryKey = createHmac('sha256', this.key)
      .update('two-factor-recovery-code-v1')
      .digest();
  }

  async getStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { bannedAt: true, twoFactorEnabled: true, passwordHash: true },
    });
    if (!user || user.bannedAt) throw new UnauthorizedException('This account is unavailable.');
    const recoveryCodesRemaining = user.twoFactorEnabled
      ? await this.prisma.twoFactorRecoveryCode.count({
          where: { userId, usedAt: null },
        })
      : 0;
    return {
      enabled: user.twoFactorEnabled,
      hasPassword: Boolean(user.passwordHash),
      recoveryCodesRemaining,
    };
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

  enable(userId: string, code: string): Promise<{ recoveryCodes: string[] }> {
    return this.withLockedUser(userId, async (tx, user, now) => {
      if (user.twoFactorEnabled) return fail(new BadRequestException('Two-factor authentication is already enabled.'));
      if (!user.twoFactorSecret) return fail(new BadRequestException('Start two-factor authentication setup before enabling it.'));
      const step = await this.consumeTotp(tx, user, code, now, new BadRequestException('Invalid authenticator code.'));
      if (!step.ok) return step;

      await tx.user.update({
        where: { id: userId },
        data: { twoFactorEnabled: true, twoFactorLastUsedStep: step.data, ...RESET_LIMITS },
      });
      const recoveryCodes = await this.replaceRecoveryCodes(tx, userId);
      return ok({ recoveryCodes });
    });
  }

  verify(userId: string, code: string): Promise<TwoFactorVerifyResult> {
    return this.withLockedUser<TwoFactorVerifyResult>(userId, async (tx, user, now) => {
      if (!user.twoFactorEnabled || !user.twoFactorSecret) {
        return fail(new UnauthorizedException('Two-factor authentication is not enabled.'));
      }
      const verified = await this.consumeTotpOrRecovery(
        tx,
        user,
        code,
        now,
        new UnauthorizedException('Invalid authenticator or recovery code.'),
      );
      if (!verified.ok) return verified;

      if (verified.data.kind === 'totp') {
        await tx.user.update({
          where: { id: userId },
          data: { twoFactorLastUsedStep: verified.data.step, ...RESET_LIMITS },
        });
        return ok({ username: user.username, usedRecoveryCode: false });
      }

      await tx.user.update({
        where: { id: userId },
        data: { ...RESET_LIMITS },
      });
      return ok({
        username: user.username,
        usedRecoveryCode: true,
        recoveryCodesRemaining: verified.data.remaining,
      });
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
      const verified = await this.consumeTotpOrRecovery(
        tx,
        user,
        code,
        now,
        new BadRequestException('Invalid authenticator or recovery code.'),
      );
      if (!verified.ok) return verified;

      await tx.user.update({
        where: { id: userId },
        data: { twoFactorEnabled: false, twoFactorSecret: null, twoFactorLastUsedStep: null, ...RESET_LIMITS },
      });
      await tx.twoFactorRecoveryCode.deleteMany({ where: { userId } });
      return ok(undefined);
    });
  }

  regenerateRecoveryCodes(
    userId: string,
    password: string | undefined,
    code: string,
  ): Promise<{ recoveryCodes: string[] }> {
    return this.withLockedUser(userId, async (tx, user, now) => {
      if (!user.twoFactorEnabled || !user.twoFactorSecret) {
        return fail(new BadRequestException('Two-factor authentication is not enabled.'));
      }
      const limitErr = checkThrottle(user, now);
      if (limitErr) return fail(limitErr);

      if (user.passwordHash && (!password || !(await bcrypt.compare(password, user.passwordHash)))) {
        return failAfterRecord(tx, user, now, new UnauthorizedException('Invalid password.'));
      }
      const step = await this.consumeTotp(tx, user, code, now, new BadRequestException('Invalid authenticator code.'));
      if (!step.ok) return step;

      await tx.user.update({
        where: { id: userId },
        data: { twoFactorLastUsedStep: step.data, ...RESET_LIMITS },
      });
      const recoveryCodes = await this.replaceRecoveryCodes(tx, userId);
      return ok({ recoveryCodes });
    });
  }

  private async consumeTotp(
    tx: Prisma.TransactionClient,
    user: TwoFactorUser,
    code: string,
    now: number,
    invalidError: HttpException,
  ): Promise<Outcome<number>> {
    const limitErr = checkThrottle(user, now);
    if (limitErr) return fail(limitErr);
    const step = matchTotpStep(decrypt(this.key, user.twoFactorSecret!), code, user.twoFactorLastUsedStep, now);
    return step === null ? failAfterRecord(tx, user, now, invalidError) : ok(step);
  }

  private async consumeTotpOrRecovery(
    tx: Prisma.TransactionClient,
    user: TwoFactorUser,
    code: string,
    now: number,
    invalidError: HttpException,
  ): Promise<Outcome<{ kind: 'totp'; step: number } | { kind: 'recovery'; remaining: number }>> {
    const limitErr = checkThrottle(user, now);
    if (limitErr) return fail(limitErr);

    const step = matchTotpStep(decrypt(this.key, user.twoFactorSecret!), code, user.twoFactorLastUsedStep, now);
    if (step !== null) return ok({ kind: 'totp', step });

    const normalizedRecovery = normalizeRecoveryCode(code);
    if (normalizedRecovery) {
      const remaining = await this.consumeRecoveryCode(tx, user.id, normalizedRecovery, now);
      if (remaining !== null) return ok({ kind: 'recovery', remaining });
    }

    return failAfterRecord(tx, user, now, invalidError);
  }

  private async replaceRecoveryCodes(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<string[]> {
    const codes = generateRecoveryCodes(RECOVERY_CODE_COUNT);
    await tx.twoFactorRecoveryCode.deleteMany({ where: { userId } });
    await tx.twoFactorRecoveryCode.createMany({
      data: codes.map((code) => ({
        userId,
        codeHash: this.hashRecoveryCode(userId, code.replace(/-/g, '')).toString('hex'),
      })),
    });
    return codes;
  }

  private async consumeRecoveryCode(
    tx: Prisma.TransactionClient,
    userId: string,
    normalizedCode: string,
    now: number,
  ): Promise<number | null> {
    const unused = await tx.twoFactorRecoveryCode.findMany({
      where: { userId, usedAt: null },
      select: { id: true, codeHash: true },
    });
    if (unused.length === 0) return null;

    const candidate = this.hashRecoveryCode(userId, normalizedCode);
    let matchedId: string | null = null;
    for (const row of unused) {
      const stored = Buffer.from(row.codeHash, 'hex');
      if (stored.length === candidate.length && timingSafeEqual(candidate, stored)) {
        matchedId = row.id;
      }
    }
    if (!matchedId) return null;

    const updated = await tx.twoFactorRecoveryCode.updateMany({
      where: { id: matchedId, userId, usedAt: null },
      data: { usedAt: new Date(now) },
    });
    if (updated.count !== 1) return null;

    return unused.length - 1;
  }

  private hashRecoveryCode(userId: string, normalizedCode: string): Buffer {
    return createHmac('sha256', this.recoveryKey)
      .update(`${userId}:${normalizedCode}`)
      .digest();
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

function generateRecoveryCodes(count: number): string[] {
  const codes = new Set<string>();
  while (codes.size < count) {
    let raw = '';
    for (let i = 0; i < RECOVERY_CODE_LENGTH; i++) {
      raw += RECOVERY_CODE_ALPHABET[randomInt(0, RECOVERY_CODE_ALPHABET.length)];
    }
    codes.add(`${raw.slice(0, 5)}-${raw.slice(5)}`);
  }
  return Array.from(codes);
}

function normalizeRecoveryCode(rawCode: string): string | null {
  const normalized = rawCode.replace(/[\s-]+/g, '').toUpperCase();
  return RECOVERY_CODE_REGEX.test(normalized) ? normalized : null;
}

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
