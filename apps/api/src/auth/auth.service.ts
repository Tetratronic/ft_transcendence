import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OAuthProvider } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';

interface RefreshTokenPayload {
  sub: string;
  sessionId: string;
}



export interface AuthSession {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthSession> {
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
      data: { email, username, passwordHash },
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
    return this.createSession(user.id, user.username);
  }

  async login(dto: LoginDto): Promise<AuthSession> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
    });

    if (!user?.passwordHash || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.createSession(user.id, user.username);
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

    await this.prisma.refreshToken.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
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

  getCurrentUser(id: string) {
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

   const users =  await this.prisma.userProfile.create({data:{
      id_user: user.id,
      name: user.username,
    }})
    console.log("users", users);
    return user;
  }

  async createSession(userId: string, username: string): Promise<AuthSession> {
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

  private async uniqueGitHubUsername(login: string, githubId: string): Promise<string> {
    const base = login.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'github';
    const candidate = `${base}-${githubId}`.slice(0, 32);
    const existing = await this.prisma.user.findUnique({ where: { username: candidate } });
    return existing ? `github-${githubId}`.slice(0, 32) : candidate;
  }
}
