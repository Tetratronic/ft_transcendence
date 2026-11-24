import {
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OAuthProvider } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { ForgotPasswordDto } from './dto/forgot-password.dto';
import type { ResetPasswordDto } from './dto/reset-password.dto';
import { MailService } from '../mail/mail.service';

const VERIFICATION_LIFETIME_MS = 60 * 60 * 1000;
const VERIFICATION_COOLDOWN_MS = 60_000;
const CHALLENGE_EXPIRED_MSG = 'Two-factor authentication session expired. Sign in again.';

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');



interface RefreshTokenPayload {
  sub: string;
  sessionId: string;
}

interface TwoFactorChallengePayload {
  sub: string;
  username: string;
  scope?: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
}

export type LoginResult =
  | { requiresTwoFactor: true; challengeToken: string }
  | { requiresTwoFactor: false; session: AuthSession };

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
  ) {}

  async register(dto: RegisterDto): Promise<{ message: string }> {
    const email = dto.email.trim().toLowerCase();
    const username = dto.username.trim();
    const existingUser = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
      select: { email: true, username: true },
    });

    if (existingUser?.email === email) {
      throw new ConflictException('An account with this email already exists');
    }
    if (existingUser?.username === username) {
      throw new ConflictException('This username is already in use');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: { email, username, passwordHash, emailVerified: false },
    });
    await this.prisma.userProfile.create({
      data:{
        imageUrl: null,
        name: user.username,
        lastName: null,
        email: user.email,
        bio: null,
        auth:{
          connect: {
            id: user.id,
        }
      }
    }
    })

    // The account already exists at this point, so a mail failure must not fail
    // the request: the user can still request a new link via resend-verification.
    try {
      await this.sendVerificationEmail(user.id);
    } catch (error) {
      this.logger.error(
        `Failed to send verification email to user ${user.id}`,
        error instanceof Error ? error.stack : String(error),
      );
      return {
        message:
          'Registration successful, but we could not send the verification email. Please use "Resend verification email" in a few minutes.',
      };
    }
    return { message: 'Registration successful. Please check your email to verify your account.' };

  }

  async resendVerification(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const result = {
      message: 'If this email belongs to an account awaiting verification, a verification link will be sent. Check your inbox and spam folder.',
    };
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
    });
    if (!user?.email || user.emailVerified || !user.passwordHash) return result;

    const token = randomBytes(32).toString('hex');
    const now = Date.now();
    // Expiry is always send time + VERIFICATION_LIFETIME_MS. Claim the cooldown
    // in the same update that rotates the token, including across API instances.
    const updated = await this.prisma.user.updateMany({
      where: {
        id: user.id,
        emailVerified: false,
        passwordHash: { not: null },
        OR: [
          { emailVerificationExpiresAt: null },
          { emailVerificationExpiresAt: { lte: new Date(now + VERIFICATION_LIFETIME_MS - VERIFICATION_COOLDOWN_MS) } },
        ],
      },
      data: {
        emailVerificationTokenHash: hashToken(token),
        emailVerificationExpiresAt: new Date(now + VERIFICATION_LIFETIME_MS),
      },
    });
    if (updated.count !== 1) return result;

    try {
      await this.mailService.sendVerification(user.email, this.verificationUrl(token));
    } catch {
      // Keep SMTP failures from revealing whether the address is registered.
      this.logger.error('Verification email delivery failed');
    }
    return result;
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const result = {
      message: 'If an account with a password exists for this email, you will receive a password reset link.',
    };
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
    });
    if (!user?.email || !user.passwordHash) return result;

    const token = randomBytes(32).toString('hex');
    const url = new URL('/reset-password', this.configService.getOrThrow<string>('FRONTEND_URL'));
    url.searchParams.set('token', token);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetTokenHash: hashToken(token),
        passwordResetExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    await this.mailService.sendPasswordReset(user.email, url.toString());
    return result;
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const tokenHash = hashToken(dto.token);
    const user = await this.prisma.user.findUnique({
      where: { passwordResetTokenHash: tokenHash },
      select: { id: true },
    });
    if (!user) throw new BadRequestException('Invalid or expired password reset link');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    await this.prisma.$transaction(async (tx) => {
      // Conditional update makes concurrent submissions and token reuse fail.
      const updated = await tx.user.updateMany({
        where: {
          id: user.id,
          passwordHash: { not: null },
          passwordResetTokenHash: tokenHash,
          passwordResetExpiresAt: { gt: new Date() },
        },
        data: {
          passwordHash,
          passwordResetTokenHash: null,
          passwordResetExpiresAt: null,
        },
      });
      if (updated.count !== 1) {
        throw new BadRequestException('Invalid or expired password reset link');
      }
      await tx.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
    return { message: 'Password reset successfully. You can now sign in with your new password.' };
  }

  async login(dto: LoginDto): Promise<LoginResult> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
    });

    if (!user?.passwordHash || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.bannedAt) throw new UnauthorizedException('This account is unavailable.');
    if (!user.emailVerified) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Email not verified. Please check your email for the verification link.',
      });
    }

    if (user.twoFactorEnabled) {
      return {
        requiresTwoFactor: true,
        challengeToken: await this.createTwoFactorChallenge(user.id, user.username),
      };
    }

    return { requiresTwoFactor: false, session: await this.createSession(user.id, user.username) };
  }

  async createTwoFactorChallenge(userId: string, username: string): Promise<string> {
    await this.assertNotBanned(userId);
    return this.jwtService.signAsync(
      { sub: userId, username, scope: '2fa' },
      { secret: this.accessSecret, expiresIn: '5m' },
    );
  }

  async verifyTwoFactorChallenge(token: string | undefined): Promise<{ userId: string; username: string }> {
    if (!token) throw new UnauthorizedException(CHALLENGE_EXPIRED_MSG);
    let payload: TwoFactorChallengePayload;
    try {
      payload = await this.jwtService.verifyAsync<TwoFactorChallengePayload>(token, { secret: this.accessSecret });
    } catch {
      throw new UnauthorizedException(CHALLENGE_EXPIRED_MSG);
    }
    if (payload.scope !== '2fa' || typeof payload.sub !== 'string' || !payload.sub) {
      throw new UnauthorizedException(CHALLENGE_EXPIRED_MSG);
    }
    return { userId: payload.sub, username: payload.username };
  }

  async refresh(refreshToken: string | undefined): Promise<AuthSession> {
    if (!refreshToken) {
      throw new UnauthorizedException('Missing refresh token');
    }

    let payload: RefreshTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const session = await this.prisma.refreshToken.findUnique({
      where: { id: payload.sessionId },
      include: { user: true },
    });
    const isValid =
      session &&
      !session.revokedAt &&
      session.expiresAt > new Date() &&
      session.userId === payload.sub &&
      (await bcrypt.compare(refreshToken, session.tokenHash));

    if (!isValid) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Compare-and-set in the database: only one request can consume a session,
    // even if multiple requests read and verify the same token concurrently.
    const consumed = await this.prisma.refreshToken.updateMany({
      where: {
        id: session.id,
        userId: payload.sub,
        tokenHash: session.tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { bannedAt: null },
      },
      data: { revokedAt: new Date() },
    });
    if (consumed.count !== 1) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    return this.createSession(session.user.id, session.user.username);
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) return;

    try {
      const payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
      await this.prisma.refreshToken.updateMany({
        where: { id: payload.sessionId, userId: payload.sub, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } catch {
      // Cookie clearing still completes when the token is expired or malformed.
    }
  }

  getCurrentUser(id: string): ReturnType<UsersService['findSafeById']> {
    return this.usersService.findSafeById(id);

  }
  async findOrCreateGitHubUser(githubId: string, githubLogin: string) {
    const existingAccount = await this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: OAuthProvider.GITHUB,
          providerAccountId: githubId,
        },
      },
      include: { user: true },
    });
    if (existingAccount) return existingAccount.user;

    const username = await this.uniqueGitHubUsername(githubLogin, githubId);
    const user = await this.prisma.user.create({
      data: {
        username,
        oauthAccounts: {
          create: {
            provider: OAuthProvider.GITHUB,
            providerAccountId: githubId,
          },
        },
      },
    });

    await this.prisma.userProfile.create({
      data: {
        id_user: user.id,
        name: user.username,
      },
    });
 
    return user;
  }

  async createSession(userId: string, username: string): Promise<AuthSession> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { bannedAt: true },
    });
    if (!user || user.bannedAt) {
      throw new UnauthorizedException('This account is unavailable.');
    }
    const sessionId = randomUUID();
    const accessToken = await this.jwtService.signAsync(
      { sub: userId, username },
      {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: '15m',
      },
    );
    const refreshToken = await this.jwtService.signAsync(
      { sub: userId, sessionId },
      {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: '30d',
      },
    );

    await this.prisma.refreshToken.create({
      data: {
        id: sessionId,
        userId,
        tokenHash: await bcrypt.hash(refreshToken, 12),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
    return { accessToken, refreshToken };
  }

  async verifyEmail(token: string) {
  const result = await this.prisma.user.updateMany({
    where: {
      emailVerified: false,
      emailVerificationTokenHash: hashToken(token),
      emailVerificationExpiresAt: { gt: new Date() },
    },
    data: {
      emailVerified: true,
      emailVerificationTokenHash: null,
      emailVerificationExpiresAt: null,
    },
  });

  if (result.count === 0) {
    throw new BadRequestException('Invalid or expired confirmation link');
  }

  return { message: 'Email confirmed. You can now log in.' };
}

  private get accessSecret(): string {
    return this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
  }

  private async assertNotBanned(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { bannedAt: true } });
    if (!user || user.bannedAt) throw new UnauthorizedException('This account is unavailable.');
  }

  private async uniqueGitHubUsername(login: string, githubId: string): Promise<string> {
    const base = login.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'github';
    const candidate = `${base}-${githubId}`.slice(0, 32);
    const existing = await this.prisma.user.findUnique({ where: { username: candidate } });
    return existing ? `github-${githubId}`.slice(0, 32) : candidate;
  }

  async sendVerificationEmail(userID: string){
    const token = randomBytes(32).toString('hex');

    const user = await this.prisma.user.update({
      where: { id: userID },
      data: {
        emailVerificationTokenHash: hashToken(token),
        emailVerificationExpiresAt: new Date(Date.now() + VERIFICATION_LIFETIME_MS),
      },
    });

    if (!user.email) {
  throw new BadRequestException(
    "This account does not have an email address.",
  );
}

    await this.mailService.sendVerification(user.email, this.verificationUrl(token));
  }

  private verificationUrl(token: string): string {
    const apiUrl = this.configService.getOrThrow<string>('NEXT_PUBLIC_API_URL').replace(/\/$/, '');
    const url = new URL(`${apiUrl}/auth/verify-email`);
    url.searchParams.set('token', token);
    return url.toString();
  }
}
