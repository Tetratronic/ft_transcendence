import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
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
  constructor(private readonly auth: AuthService<AppAuth>) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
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
