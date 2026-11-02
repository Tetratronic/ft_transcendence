import { Controller, Get, Req } from '@nestjs/common';
import type { Request } from 'express';
import { UsersService } from '../users/users.service';
import type { SessionUser } from './session-auth.guard';

@Controller('users')
export class AuthController {
  constructor(private readonly users: UsersService) {}
  @Get('me')
  me(@Req() request: Request & { user: SessionUser }) {
    return this.users.findSafeById(request.user.sub);
  }
}
