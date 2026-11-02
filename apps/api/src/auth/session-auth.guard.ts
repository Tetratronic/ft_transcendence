import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from '@thallesp/nestjs-better-auth';
import { fromNodeHeaders } from 'better-auth/node';
import type { Request } from 'express';
import type { AppAuth } from './better-auth';

export interface SessionUser {
  sub: string;
  username: string;
}
@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService<AppAuth>,
    private readonly reflector: Reflector,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Honor Better Auth's @AllowAnonymous() on handlers and controllers.
    if (
      this.reflector.getAllAndOverride<boolean>('PUBLIC', [
        context.getHandler(),
        context.getClass(),
      ])
    )
      return true;

    const request = context
      .switchToHttp()
      .getRequest<Request & { user: SessionUser }>();
    const session = await this.auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });
    if (!session || !session.user.emailVerified)
      throw new UnauthorizedException();
    request.user = {
      sub: session.user.id,
      username: session.user.username ?? session.user.name,
    };
    return true;
  }
}
