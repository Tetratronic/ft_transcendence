import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { authenticator } from 'otplib';
import { PrismaService } from '../prisma/prisma.service';
import { TwoFactorService } from './two-factor.service';

function fixture() {
  const user = {
    id: 'alice',
    username: 'alice',
    passwordHash: 'present',
    bannedAt: null,
    twoFactorEnabled: false,
    twoFactorSecret: null as string | null,
    twoFactorLastUsedStep: null,
    twoFactorAttemptCount: 0,
    twoFactorAttemptStart: null,
    twoFactorFailures: 0,
    twoFactorLockedUntil: null,
  };
  const tx = {
    $queryRaw: jest.fn().mockResolvedValue([{ id: user.id }]),
    user: {
      findUnique: jest.fn().mockResolvedValue(user),
      update: jest.fn(({ data }: { data: Partial<typeof user> }) =>
        Promise.resolve(Object.assign(user, data)),
      ),
    },
  };
  const prisma = {
    $transaction: (fn: (client: typeof tx) => Promise<unknown>) => fn(tx),
  };
  const config = new ConfigService({
    TWO_FACTOR_ENCRYPTION_KEY: Buffer.alloc(32, 5).toString('base64'),
  });
  return {
    service: new TwoFactorService(prisma as unknown as PrismaService, config),
    user,
  };
}

afterEach(() => jest.restoreAllMocks());

it('encrypts the secret, verifies enrollment, and rejects reuse of an accepted step', async () => {
  const { service, user } = fixture();
  const now = 1800000000000;
  const clock = jest.spyOn(Date, 'now').mockReturnValue(now);

  const { manualKey, qr } = await service.setup(user.id);
  expect(qr).toMatch(/^data:image\/png;base64,/);
  expect(user.twoFactorSecret).toBeTruthy();
  expect(user.twoFactorSecret).not.toContain(manualKey);
  expect(user.twoFactorEnabled).toBe(false);

  const firstCode = authenticator.generate(manualKey);
  await service.enable(user.id, firstCode);
  expect(user.twoFactorEnabled).toBe(true);

  await expect(service.verify(user.id, firstCode)).rejects.toThrow();
  clock.mockReturnValue(now + 30000);
  await expect(
    service.verify(user.id, authenticator.generate(manualKey)),
  ).resolves.toBe('alice');
});

it('persists a temporary lockout across rate windows after five failures', async () => {
  const { service, user } = fixture();
  const now = 1800000000000;
  const clock = jest.spyOn(Date, 'now').mockReturnValue(now);

  const { manualKey } = await service.setup(user.id);
  for (let i = 0; i < 5; i++) {
    await expect(service.enable(user.id, 'invalid')).rejects.toThrow();
  }
  clock.mockReturnValue(now + 61000);
  await expect(
    service.enable(user.id, authenticator.generate(manualKey)),
  ).rejects.toMatchObject({ status: 429 });
});

it('requires a password plus authenticator code to disable', async () => {
  const { service, user } = fixture();
  const now = 1800000000000;
  const clock = jest.spyOn(Date, 'now').mockReturnValue(now);
  user.passwordHash = await bcrypt.hash('correct password', 4);

  const { manualKey } = await service.setup(user.id);
  await service.enable(user.id, authenticator.generate(manualKey));

  clock.mockReturnValue(now + 30000);
  const code = authenticator.generate(manualKey);
  await expect(service.disable(user.id, 'wrong password', code)).rejects.toThrow();
  expect(user.twoFactorEnabled).toBe(true);

  await service.disable(user.id, 'correct password', code);
  expect(user).toMatchObject({
    twoFactorSecret: null,
    twoFactorEnabled: false,
    twoFactorLastUsedStep: null,
  });
});

it('rejects an incorrect six-digit code without recording it as an accepted step', async () => {
  const { service, user } = fixture();
  const { manualKey } = await service.setup(user.id);
  const now = 1800000000000;
  jest.spyOn(Date, 'now').mockReturnValue(now);
  const valid = new Set(
    [-1, 0, 1].map((delta) =>
      authenticator.clone({ epoch: now + delta * 30000 }).generate(manualKey),
    ),
  );
  const invalid = ['000000', '000001', '000002', '000003'].find(
    (code) => !valid.has(code),
  )!;
  await expect(service.enable(user.id, invalid)).rejects.toMatchObject({
    status: 400,
  });
  expect(user.twoFactorLastUsedStep).toBeNull();
  expect(user.twoFactorEnabled).toBe(false);
});
