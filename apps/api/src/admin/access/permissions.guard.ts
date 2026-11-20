import { ExecutionContext, ForbiddenException, Injectable} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import type { AdminActor } from './actor';
import { PERMISSIONS_KEY } from './permissions.decorator';
import { hasPermission, type Permission } from './permissions';

@Injectable()
export class AdminPermissionsGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<Permission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!required?.length)
        return true;

    await super.canActivate(context);

    const { user } = context
      .switchToHttp()
      .getRequest<Request & { user: AdminActor }>();

    const allowed = required.every((permission) =>
      hasPermission(user.role, permission),
    );

    if (!allowed)
        throw new ForbiddenException('Insufficient permissions');
    return true;
  }
}