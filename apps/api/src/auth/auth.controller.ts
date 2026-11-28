import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import { AuthService, type AuthSession } from './auth.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import {
  DisableTwoFactorDto,
  RegenerateRecoveryCodesDto,
  TwoFactorCodeDto,
  TwoFactorVerifyDto,
} from './dto/two-factor.dto';
import { GitHubCallbackGuard, GitHubLoginGuard } from './github-auth.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { AccessTokenPayload } from './jwt.strategy';
import { TwoFactorService } from './two-factor.service';

const CHALLENGE_COOKIE = 'two_factor_challenge';
const ACCESS_TTL_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

type AuthedRequest = Request & { user: AccessTokenPayload };
type GitHubRequest = Request & {
  user: { id: string; username: string; twoFactorEnabled?: boolean; bannedAt?: Date | null };
};

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly twoFactorService: TwoFactorService,
    private readonly configService: ConfigService,
  ) {}

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response) {
    const result = await this.authService.login(dto);
    if (result.requiresTwoFactor) {
      this.clearSessionCookies(response);
      this.setChallengeCookie(response, result.challengeToken);
      return { requiresTwoFactor: true, message: 'Two-factor authentication required' };
    }
    this.clearChallengeCookie(response);
    this.setSessionCookies(response, result.session);
    return { requiresTwoFactor: false, message: 'Login successful' };
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @Post('2fa/verify')
  async verifyTwoFactor(
    @Body() dto: TwoFactorVerifyDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    let challenge: { userId: string; username: string };
    try {
      challenge = await this.authService.verifyTwoFactorChallenge(request.cookies?.[CHALLENGE_COOKIE]);
    } catch (error) {
      this.clearChallengeCookie(response);
      throw error;
    }

    const verified = await this.twoFactorService.verify(challenge.userId, dto.code);
    const session = await this.authService.createSession(challenge.userId, verified.username);
    this.clearChallengeCookie(response);
    this.setSessionCookies(response, session);
    return verified.usedRecoveryCode
      ? {
          message: 'Login successful',
          usedRecoveryCode: true,
          recoveryCodesRemaining: verified.recoveryCodesRemaining ?? 0,
        }
      : { message: 'Login successful', usedRecoveryCode: false };
  }

  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'no-store')
  @Get('2fa/status')
  twoFactorStatus(@Req() request: AuthedRequest) {
    return this.twoFactorService.getStatus(request.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  @Post('2fa/setup')
  setupTwoFactor(@Req() request: AuthedRequest) {
    return this.twoFactorService.setup(request.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @Post('2fa/enable')
  async enableTwoFactor(@Req() request: AuthedRequest, @Body() dto: TwoFactorCodeDto) {
    const { recoveryCodes } = await this.twoFactorService.enable(request.user.sub, dto.code);
    return { message: 'Two-factor authentication enabled.', recoveryCodes };
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @Post('2fa/recovery-codes/regenerate')
  async regenerateRecoveryCodes(
    @Req() request: AuthedRequest,
    @Body() dto: RegenerateRecoveryCodesDto,
  ) {
    const { recoveryCodes } = await this.twoFactorService.regenerateRecoveryCodes(
      request.user.sub,
      dto.password,
      dto.code,
    );
    return {
      message: 'New recovery codes generated. Previous codes are no longer valid.',
      recoveryCodes,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @Post('2fa/disable')
  async disableTwoFactor(@Req() request: AuthedRequest, @Body() dto: DisableTwoFactorDto) {
    await this.twoFactorService.disable(request.user.sub, dto.password, dto.code);
    return { message: 'Two-factor authentication disabled.' };
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @Post('resend-verification')
  resendVerification(@Body() dto: ForgotPasswordDto) {
    return this.authService.resendVerification(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto, @Res({ passthrough: true }) response: Response) {
    const result = await this.authService.resetPassword(dto);
    this.clearAllCookies(response);
    return result;
  }

  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.refresh(request.cookies?.refresh_token);
    this.setSessionCookies(response, session);
    return { message: 'Session refreshed' };
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('logout')
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.authService.logout(request.cookies?.refresh_token);
    this.clearAllCookies(response);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@Req() request: AuthedRequest) {
    const user = await this.authService.getCurrentUser(request.user.sub);
    if (!user) throw new UnauthorizedException();
    return user;
  }

  @UseGuards(GitHubLoginGuard)
  @Get('github')
  githubLogin() {}

  @UseGuards(GitHubCallbackGuard)
  @Get('github/callback')
  async githubCallback(@Req() request: GitHubRequest, @Res() response: Response) {
    const webOrigin = this.configService.getOrThrow<string>('WEB_ORIGIN');
    response.setHeader('Cache-Control', 'no-store');

    if (request.user.bannedAt) {
      this.clearAllCookies(response);
      return response.redirect(`${webOrigin}/login`);
    }
    if (request.user.twoFactorEnabled) {
      const token = await this.authService.createTwoFactorChallenge(request.user.id, request.user.username);
      this.clearSessionCookies(response);
      this.setChallengeCookie(response, token);
      return response.redirect(`${webOrigin}/login?twoFactor=1`);
    }

    const session = await this.authService.createSession(request.user.id, request.user.username);
    this.clearChallengeCookie(response);
    this.setSessionCookies(response, session);
    return response.redirect(`${webOrigin}/dashboard`);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Get('verify-email')
  async verifyEmail(@Query('token') token: unknown, @Res() response: Response) {
    const loginUrl = new URL('/login', this.configService.getOrThrow<string>('FRONTEND_URL'));
    response.setHeader('Cache-Control', 'no-store');

    try {
      if (typeof token !== 'string' || token.length !== 64) {
        throw new BadRequestException('Invalid token');
      }
      await this.authService.verifyEmail(token);
      loginUrl.searchParams.set('verified', '1');
    } catch (error) {
      if (!(error instanceof BadRequestException)) throw error;
      loginUrl.searchParams.set('verification', 'invalid');
    }
    return response.redirect(303, loginUrl.toString());
  }

  private cookieOptions(path: string, maxAge?: number): CookieOptions {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path,
      ...(maxAge !== undefined ? { maxAge } : {}),
    };
  }

  private setSessionCookies(response: Response, session: AuthSession) {
    response.cookie('access_token', session.accessToken, this.cookieOptions('/', ACCESS_TTL_MS));
    response.cookie('refresh_token', session.refreshToken, this.cookieOptions('/auth', REFRESH_TTL_MS));
  }

  private clearSessionCookies(response: Response) {
    response.clearCookie('access_token', this.cookieOptions('/'));
    response.clearCookie('refresh_token', this.cookieOptions('/auth'));
  }

  private setChallengeCookie(response: Response, token: string) {
    response.cookie(CHALLENGE_COOKIE, token, this.cookieOptions('/auth', CHALLENGE_TTL_MS));
  }

  private clearChallengeCookie(response: Response) {
    response.clearCookie(CHALLENGE_COOKIE, this.cookieOptions('/auth'));
  }

  private clearAllCookies(response: Response) {
    this.clearSessionCookies(response);
    this.clearChallengeCookie(response);
  }
}
