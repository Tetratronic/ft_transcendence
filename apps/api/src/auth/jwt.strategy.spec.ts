import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtStrategy } from './jwt.strategy';

it('rejects a two-factor challenge before loading a user', async () => {
  const prisma = { user: { findUnique: jest.fn() } };
  const strategy = new JwtStrategy(
    new ConfigService({ JWT_ACCESS_SECRET: 'strategy-test' }),
    prisma as unknown as PrismaService,
  );
  const challenge = { sub: 'user', username: 'member', scope: '2fa' };
  await expect(strategy.validate(challenge)).rejects.toBeInstanceOf(
    UnauthorizedException,
  );
  expect(prisma.user.findUnique).not.toHaveBeenCalled();
});
