import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { authenticator } from 'otplib';
import { PrismaService } from '../prisma/prisma.service';
import { TwoFactorService } from './two-factor.service';

type RecoveryRow = {
  id: string;
  userId: string;
  codeHash: string;
  usedAt: Date | null;
};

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
  let rows: RecoveryRow[] = [];
  let seq = 1;

  const twoFactorRecoveryCode = {
    count: jest.fn(
      ({ where }: { where: { userId: string; usedAt: null } }) =>
        Promise.resolve(
          rows.filter((r) => r.userId === where.userId && r.usedAt === where.usedAt)
            .length,
        ),
    ),
    findMany: jest.fn(
      ({ where }: { where: { userId: string; usedAt: null } }) =>
        Promise.resolve(
          rows
            .filter((r) => r.userId === where.userId && r.usedAt === where.usedAt)
            .map((r) => ({ id: r.id, codeHash: r.codeHash })),
        ),
    ),
    createMany: jest.fn(
      ({ data }: { data: Array<{ userId: string; codeHash: string }> }) => {
        for (const item of data) {
          rows.push({
            id: `rc-${seq++}`,
            userId: item.userId,
            codeHash: item.codeHash,
            usedAt: null,
          });
        }
        return Promise.resolve({ count: data.length });
      },
    ),
    updateMany: jest.fn(
      ({
        where,
        data,
      }: {
        where: { id: string; userId: string; usedAt: null };
        data: { usedAt: Date };
      }) => {
        let count = 0;
        for (const row of rows) {
          if (
            row.id === where.id &&
            row.userId === where.userId &&
            row.usedAt === null
          ) {
            row.usedAt = data.usedAt;
            count += 1;
          }
        }
        return Promise.resolve({ count });
      },
    ),
    deleteMany: jest.fn(({ where }: { where: { userId: string } }) => {
      const before = rows.length;
      rows = rows.filter((r) => r.userId !== where.userId);
      return Promise.resolve({ count: before - rows.length });
    }),
  };

  const tx = {
    $queryRaw: jest.fn().mockResolvedValue([{ id: user.id }]),
    user: {
      findUnique: jest.fn().mockResolvedValue(user),
      update: jest.fn(({ data }: { data: Partial<typeof user> }) =>
        Promise.resolve(Object.assign(user, data)),
      ),
    },
    twoFactorRecoveryCode,
  };
  const prisma = {
    $transaction: (fn: (client: typeof tx) => Promise<unknown>) => fn(tx),
    user: {
      findUnique: jest.fn().mockResolvedValue(user),
    },
    twoFactorRecoveryCode,
  };
  const config = new ConfigService({
    TWO_FACTOR_ENCRYPTION_KEY: Buffer.alloc(32, 5).toString('base64'),
  });
  return {
    service: new TwoFactorService(prisma as unknown as PrismaService, config),
    user,
    getRecoveryRows: () => rows,
  };
}

afterEach(() => jest.restoreAllMocks());

it('encrypts the secret, verifies enrollment, issues recovery codes, and rejects reuse of an accepted step', async () => {
  const { service, user, getRecoveryRows } = fixture();
  const now = 1800000000000;
  const clock = jest.spyOn(Date, 'now').mockReturnValue(now);

  const { manualKey, qr } = await service.setup(user.id);
  expect(qr).toMatch(/^data:image\/png;base64,/);
  expect(user.twoFactorSecret).toBeTruthy();
  expect(user.twoFactorSecret).not.toContain(manualKey);
  expect(user.twoFactorEnabled).toBe(false);

  const firstCode = authenticator.generate(manualKey);
  const { recoveryCodes } = await service.enable(user.id, firstCode);
  expect(user.twoFactorEnabled).toBe(true);
  expect(recoveryCodes).toHaveLength(10);
  expect(new Set(recoveryCodes).size).toBe(10);
  for (const code of recoveryCodes) {
    expect(code).toMatch(/^[2-9A-HJKMNP-Z]{5}-[2-9A-HJKMNP-Z]{5}$/);
  }
  expect(getRecoveryRows()).toHaveLength(10);
  for (const row of getRecoveryRows()) {
    expect(recoveryCodes).not.toContain(row.codeHash);
    expect(row.codeHash).toMatch(/^[a-f0-9]{64}$/);
  }

  await expect(service.getStatus(user.id)).resolves.toEqual({
    enabled: true,
    hasPassword: true,
    recoveryCodesRemaining: 10,
  });

  await expect(service.verify(user.id, firstCode)).rejects.toThrow();
  clock.mockReturnValue(now + 30000);
  await expect(
    service.verify(user.id, authenticator.generate(manualKey)),
  ).resolves.toEqual({ username: 'alice', usedRecoveryCode: false });
});

it('accepts each recovery code once regardless of casing/hyphens and rejects reuse', async () => {
  const { service, user } = fixture();
  const now = 1800000000000;
  jest.spyOn(Date, 'now').mockReturnValue(now);

  const { manualKey } = await service.setup(user.id);
  const { recoveryCodes } = await service.enable(
    user.id,
    authenticator.generate(manualKey),
  );

  const first = recoveryCodes[0];
  const lowercaseNoHyphen = first.replace('-', ' ').toLowerCase();

  await expect(service.verify(user.id, lowercaseNoHyphen)).resolves.toEqual({
    username: 'alice',
    usedRecoveryCode: true,
    recoveryCodesRemaining: 9,
  });

  await expect(service.verify(user.id, first)).rejects.toMatchObject({
    status: 401,
  });

  await expect(service.getStatus(user.id)).resolves.toMatchObject({
    recoveryCodesRemaining: 9,
  });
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

it('shares lockout across failed recovery code attempts', async () => {
  const { service, user } = fixture();
  const now = 1800000000000;
  const clock = jest.spyOn(Date, 'now').mockReturnValue(now);

  const { manualKey } = await service.setup(user.id);
  const { recoveryCodes } = await service.enable(
    user.id,
    authenticator.generate(manualKey),
  );

  const wrongCode =
    recoveryCodes[0] === 'AAAAA-AAAAA' ? 'BBBBB-BBBBB' : 'AAAAA-AAAAA';
  for (let i = 0; i < 5; i++) {
    await expect(service.verify(user.id, wrongCode)).rejects.toMatchObject({
      status: 401,
    });
  }
  clock.mockReturnValue(now + 61000);
  await expect(service.verify(user.id, recoveryCodes[0])).rejects.toMatchObject(
    { status: 429 },
  );
});

it('regenerates recovery codes with password + TOTP and invalidates previous codes', async () => {
  const { service, user } = fixture();
  const now = 1800000000000;
  const clock = jest.spyOn(Date, 'now').mockReturnValue(now);
  user.passwordHash = await bcrypt.hash('correct password', 4);

  const { manualKey } = await service.setup(user.id);
  const { recoveryCodes: initial } = await service.enable(
    user.id,
    authenticator.generate(manualKey),
  );

  clock.mockReturnValue(now + 30000);
  const totp = authenticator.generate(manualKey);
  await expect(
    service.regenerateRecoveryCodes(user.id, 'wrong password', totp),
  ).rejects.toMatchObject({ status: 401 });
  await expect(
    service.regenerateRecoveryCodes(user.id, 'correct password', initial[0]),
  ).rejects.toMatchObject({ status: 400 });

  const { recoveryCodes: refreshed } = await service.regenerateRecoveryCodes(
    user.id,
    'correct password',
    totp,
  );
  expect(refreshed).toHaveLength(10);

  await expect(service.verify(user.id, initial[0])).rejects.toMatchObject({
    status: 401,
  });
  await expect(service.verify(user.id, refreshed[0])).resolves.toEqual({
    username: 'alice',
    usedRecoveryCode: true,
    recoveryCodesRemaining: 9,
  });
});

it('requires a password plus authenticator code to disable and clears recovery codes', async () => {
  const { service, user, getRecoveryRows } = fixture();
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
  expect(getRecoveryRows()).toHaveLength(0);
});

it('allows disabling two-factor authentication using a recovery code', async () => {
  const { service, user, getRecoveryRows } = fixture();
  const now = 1800000000000;
  jest.spyOn(Date, 'now').mockReturnValue(now);
  user.passwordHash = await bcrypt.hash('correct password', 4);

  const { manualKey } = await service.setup(user.id);
  const { recoveryCodes } = await service.enable(
    user.id,
    authenticator.generate(manualKey),
  );

  await service.disable(user.id, 'correct password', recoveryCodes[0]);
  expect(user.twoFactorEnabled).toBe(false);
  expect(getRecoveryRows()).toHaveLength(0);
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
