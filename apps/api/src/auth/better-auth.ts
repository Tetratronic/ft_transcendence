import { AUTH_CLIENT_IP_HEADER } from './client-ip';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { deleteSessionCookie } from 'better-auth/cookies';
import { twoFactor } from 'better-auth/plugins';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { randomUUID } from 'node:crypto';
import * as bcrypt from 'bcrypt';
import nodemailer from 'nodemailer';
import type { PrismaService } from '../prisma/prisma.service';
import type { ConfigService } from '@nestjs/config';

export function createAuth(prisma: PrismaService, config: ConfigService) {
  const webOrigin = config.getOrThrow<string>('WEB_ORIGIN');
  const baseURL = config.getOrThrow<string>('BETTER_AUTH_URL');
  const secret = config.getOrThrow<string>('BETTER_AUTH_SECRET');
  if (secret.length < 32)
    throw new Error('BETTER_AUTH_SECRET must contain at least 32 characters');
  const mailer = nodemailer.createTransport(
    config.getOrThrow<string>('SMTP_URL'),
  );
  const from = config.getOrThrow<string>('MAIL_FROM');
  return betterAuth({
    appName: 'ft_transcendence',
    baseURL,
    basePath: new URL(baseURL).pathname.replace(/\/$/, '') || '/auth',
    secret,
    trustedOrigins: [webOrigin],
    advanced: { ipAddress: { ipAddressHeaders: [AUTH_CLIENT_IP_HEADER] } },
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    user: {
      additionalFields: {
        username: { type: 'string', required: false, input: true },
      },
    },
    account: { accountLinking: { enabled: false } },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 3600,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await mailer.sendMail({
          from,
          to: user.email,
          subject: 'Reset your Transcendence password',
          text: `Reset your password by opening this link:\n\n${url}\n\nThis link expires in one hour and can only be used once. If you did not request a reset, ignore this email.`,
        });
      },
      password: {
        hash: hashPassword,
        verify: ({ hash, password }) =>
          /^\$2[aby]\$/.test(hash)
            ? bcrypt.compare(password, hash)
            : verifyPassword({ hash, password }),
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      // Verification must not bypass the second factor on an existing account.
      autoSignInAfterVerification: false,
      sendVerificationEmail: async ({ user, url }) => {
        await mailer.sendMail({
          from,
          to: user.email,
          subject: 'Confirm your Transcendence email',
          text: `Confirm your email address by opening this link:\n\n${url}\n\nIf you did not request this, ignore this email.`,
        });
      },
    },
    socialProviders: {
      github: {
        clientId: config.getOrThrow<string>('GITHUB_CLIENT_ID'),
        clientSecret: config.getOrThrow<string>('GITHUB_CLIENT_SECRET'),
        scope: ['read:user', 'user:email'],
        // Existing GitHub users without email acquire their verified provider email.
        overrideUserInfoOnSignIn: true,
      },
    },
    plugins: [
      twoFactor({ issuer: 'ft_transcendence', allowPasswordless: true }),
    ],
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const username =
              (user as typeof user & { username?: string }).username ??
              `user-${randomUUID().replaceAll('-', '').slice(0, 24)}`;
            if (!/^[a-zA-Z0-9_-]{3,32}$/.test(username))
              throw new APIError('BAD_REQUEST', {
                message:
                  'Username must contain 3–32 letters, numbers, underscores, or hyphens.',
              });
            if (await prisma.user.findUnique({ where: { username } }))
              throw new APIError('BAD_REQUEST', {
                message: 'Username is already taken.',
              });
            return { data: { ...user, username } };
          },
        },
      },
    },
    // Better Auth's built-in 2FA hook covers passwords. Gate GitHub callbacks too.
    hooks: {
      after: createAuthMiddleware(async (ctx) => {
        if (
          ctx.path !== '/callback/github' &&
          !(ctx.path === '/callback/:id' && ctx.params?.id === 'github')
        ) return;
        const session = ctx.context.newSession;
        if (!session?.user.twoFactorEnabled) return;
        deleteSessionCookie(ctx, true);
        await ctx.context.internalAdapter.deleteSession(session.session.token);
        ctx.context.setNewSession(null);
        const identifier = `2fa-${randomUUID()}`;
        const expiresAt = new Date(Date.now() + 600_000);
        await ctx.context.internalAdapter.createVerificationValue({
          identifier,
          value: session.user.id,
          expiresAt,
        });
        await ctx.context.internalAdapter.createVerificationValue({
          identifier: `2fa-attempts-${identifier}`,
          value: '0',
          expiresAt,
        });
        const cookie = ctx.context.createAuthCookie('two_factor', {
          maxAge: 600,
        });
        await ctx.setSignedCookie(
          cookie.name,
          identifier,
          ctx.context.secret,
          cookie.attributes,
        );
        throw ctx.redirect(`${webOrigin}/two-factor`);
      }),
    },
    rateLimit: { enabled: true },
  });
}
export type AppAuth = ReturnType<typeof createAuth>;
