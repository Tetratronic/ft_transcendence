import { Controller, Get, Header, Req } from '@nestjs/common';
import type { Request } from 'express';
import type { AdminActor } from './access/actor';
import { RequirePermissions } from './access/permissions.decorator';
import { Permission, ROLE_PERMISSIONS } from './access/permissions';

@Controller('admin')
export class AdminMeController {
  @Get('me')
  @Header('Cache-Control', 'no-store')
  @RequirePermissions(Permission.AdminAccess)
  me(@Req() request: Request & { user: AdminActor }) {
    return {
      id: request.user.sub,
      username: request.user.username,
      role: request.user.role,
      permissions: ROLE_PERMISSIONS[request.user.role],
    };
  }
}