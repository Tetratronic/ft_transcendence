import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthController } from './auth.controller';
import type { AuthService } from './auth.service';
import type { TwoFactorService } from './two-factor.service';

function makeResponse() {
  return {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
    setHeader: jest.fn(),
    redirect: jest.fn(),
  } as unknown as Response;
}

describe('AuthController two-factor authentication flow', () => {
  const config = new ConfigService({
    WEB_ORIGIN: 'https://localhost:8443',
    FRONTEND_URL: 'https://localhost:8443',
  });

  it('sets only the challenge cookie when password login requires two-factor authentication', async () => {
    const authService = {
      login: jest.fn().mockResolvedValue({
        requiresTwoFactor: true,
        challengeToken: 'challenge-jwt',
      }),
    } as unknown as AuthService;
    const twoFactorService = {} as TwoFactorService;
    const controller = new AuthController(authService, twoFactorService, config);
    const res = makeResponse();

    const body = await controller.login(
      { email: 'alice@example.com', password: 'secret-password' },
      res,
    );

    expect(body).toEqual({
      requiresTwoFactor: true,
      message: 'Two-factor authentication required',
    });
    expect(res.clearCookie).toHaveBeenCalledWith(
      'access_token',
      expect.objectContaining({ path: '/' }),
    );
    expect(res.cookie).toHaveBeenCalledWith(
      'two_factor_challenge',
      'challenge-jwt',
      expect.objectContaining({ httpOnly: true, path: '/auth' }),
    );
  });

  it('redirects GitHub OAuth users with two-factor authentication enabled to the login challenge', async () => {
    const authService = {
      createTwoFactorChallenge: jest.fn().mockResolvedValue('oauth-challenge'),
    } as unknown as AuthService;
    const controller = new AuthController(
      authService,
      {} as TwoFactorService,
      config,
    );
    const res = makeResponse();

    await controller.githubCallback(
      {
        user: {
          id: 'u1',
          username: 'alice',
          twoFactorEnabled: true,
          bannedAt: null,
        },
      } as unknown as Request & {
        user: {
          id: string;
          username: string;
          twoFactorEnabled?: boolean;
          bannedAt?: Date | null;
        };
      },
      res,
    );

    expect(res.cookie).toHaveBeenCalledWith(
      'two_factor_challenge',
      'oauth-challenge',
      expect.objectContaining({ httpOnly: true, path: '/auth' }),
    );
    expect(res.redirect).toHaveBeenCalledWith(
      'https://localhost:8443/login?twoFactor=1',
    );
  });

  it('exchanges a valid two-factor challenge and code for full session cookies', async () => {
    const authService = {
      verifyTwoFactorChallenge: jest
        .fn()
        .mockResolvedValue({ userId: 'u1', username: 'alice' }),
      createSession: jest.fn().mockResolvedValue({
        accessToken: 'access-jwt',
        refreshToken: 'refresh-jwt',
      }),
    } as unknown as AuthService;
    const twoFactorService = {
      verify: jest
        .fn()
        .mockResolvedValue({ username: 'alice', usedRecoveryCode: false }),
    } as unknown as TwoFactorService;
    const controller = new AuthController(authService, twoFactorService, config);
    const res = makeResponse();

    const body = await controller.verifyTwoFactor(
      { code: '123456' },
      { cookies: { two_factor_challenge: 'challenge-jwt' } } as unknown as Request,
      res,
    );

    expect(body).toEqual({
      message: 'Login successful',
      usedRecoveryCode: false,
    });
    expect(res.clearCookie).toHaveBeenCalledWith(
      'two_factor_challenge',
      expect.objectContaining({ path: '/auth' }),
    );
    expect(res.cookie).toHaveBeenCalledWith(
      'access_token',
      'access-jwt',
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
    expect(res.cookie).toHaveBeenCalledWith(
      'refresh_token',
      'refresh-jwt',
      expect.objectContaining({ httpOnly: true, path: '/auth' }),
    );
  });

  it('clears the challenge cookie when the challenge token is expired or invalid', async () => {
    const authService = {
      verifyTwoFactorChallenge: jest
        .fn()
        .mockRejectedValue(new UnauthorizedException('Expired')),
    } as unknown as AuthService;
    const controller = new AuthController(
      authService,
      {} as TwoFactorService,
      config,
    );
    const res = makeResponse();

    await expect(
      controller.verifyTwoFactor(
        { code: '123456' },
        { cookies: { two_factor_challenge: 'bad' } } as unknown as Request,
        res,
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(res.clearCookie).toHaveBeenCalledWith(
      'two_factor_challenge',
      expect.objectContaining({ path: '/auth' }),
    );
  });

  it('reports remaining recovery codes when verifying with a recovery code', async () => {
    const authService = {
      verifyTwoFactorChallenge: jest
        .fn()
        .mockResolvedValue({ userId: 'u1', username: 'alice' }),
      createSession: jest.fn().mockResolvedValue({
        accessToken: 'access-jwt',
        refreshToken: 'refresh-jwt',
      }),
    } as unknown as AuthService;
    const twoFactorService = {
      verify: jest.fn().mockResolvedValue({
        username: 'alice',
        usedRecoveryCode: true,
        recoveryCodesRemaining: 9,
      }),
    } as unknown as TwoFactorService;
    const controller = new AuthController(authService, twoFactorService, config);
    const res = makeResponse();

    const body = await controller.verifyTwoFactor(
      { code: 'ABCDE-FGHIJ' },
      { cookies: { two_factor_challenge: 'challenge-jwt' } } as unknown as Request,
      res,
    );

    expect(body).toEqual({
      message: 'Login successful',
      usedRecoveryCode: true,
      recoveryCodesRemaining: 9,
    });
  });

  it('returns recovery codes when enabling or regenerating recovery codes', async () => {
    const codes = ['AAAAA-BBBBB', 'CCCCC-DDDDD'];
    const twoFactorService = {
      enable: jest.fn().mockResolvedValue({ recoveryCodes: codes }),
      regenerateRecoveryCodes: jest
        .fn()
        .mockResolvedValue({ recoveryCodes: codes }),
    } as unknown as TwoFactorService;
    const controller = new AuthController(
      {} as AuthService,
      twoFactorService,
      config,
    );
    const req = { user: { sub: 'u1' } } as unknown as Parameters<
      AuthController['enableTwoFactor']
    >[0];

    await expect(
      controller.enableTwoFactor(req, { code: '123456' }),
    ).resolves.toEqual({
      message: 'Two-factor authentication enabled.',
      recoveryCodes: codes,
    });

    await expect(
      controller.regenerateRecoveryCodes(req, {
        password: 'secret',
        code: '123456',
      }),
    ).resolves.toEqual({
      message: 'New recovery codes generated. Previous codes are no longer valid.',
      recoveryCodes: codes,
    });
  });
});
