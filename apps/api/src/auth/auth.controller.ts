import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
  Body,
  Query,
  BadRequestException,
  Header,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthService, type AuthSession } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { GitHubCallbackGuard, GitHubLoginGuard } from './github-auth.guard';
import type { AccessTokenPayload } from './jwt.strategy';
import { Throttle } from '@nestjs/throttler';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  async register(@Body() dto: RegisterDto) {
     return this.authService.register(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.login(dto);
    this.setSessionCookies(response, session);
    return { message: 'Login successful' };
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
    this.clearSessionCookies(response);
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
    this.clearSessionCookies(response);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@Req() request: Request & { user: AccessTokenPayload }) {

    const user = await this.authService.getCurrentUser(request.user.sub);
    if (!user) throw new UnauthorizedException();
    return user;
  }

  @UseGuards(GitHubLoginGuard)
  @Get('github')
  githubLogin() {}

  @UseGuards(GitHubCallbackGuard)
  @Get('github/callback')
  async githubCallback(
    @Req() request: Request & { user: { id: string; username: string } },
    @Res() response: Response,
  ) {
    const session = await this.authService.createSession(request.user.id, request.user.username);
    this.setSessionCookies(response, session);
    response.redirect(`${this.configService.getOrThrow<string>('WEB_ORIGIN')}/dashboard`);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Get('verify-email')
  async verifyEmail(@Query('token') token: unknown, @Res() response: Response) {
    const loginUrl = new URL(
      "/login",
      this.configService.getOrThrow<string>("FRONTEND_URL"),
    );

    response.setHeader("Cache-Control", "no-store");

    try {
      if (typeof token !== "string" || token.length !== 64) {
        throw new BadRequestException("Invalid token");
      }

      await this.authService.verifyEmail(token);

      loginUrl.searchParams.set("verified", "1");
    } catch (error) {
      if (!(error instanceof BadRequestException)) {
        throw error;
      }

    loginUrl.searchParams.set("verification", "invalid");
  }
    return response.redirect(303, loginUrl.toString());
  }

  private setSessionCookies(response: Response, session: AuthSession) {
    const secure = process.env.NODE_ENV === 'production';
    response.cookie('access_token', session.accessToken, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      maxAge: 15 * 60 * 1000,
      path: '/',
    });
    response.cookie('refresh_token', session.refreshToken, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: '/auth',
    });
  }

  private clearSessionCookies(response: Response) {
    const secure = process.env.NODE_ENV === 'production';
    response.clearCookie('access_token', { httpOnly: true, secure, sameSite: 'lax', path: '/' });
    response.clearCookie('refresh_token', {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/auth',
    });
  }
}
