import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Patch,
  Query,
  Req,
} from '@nestjs/common';
import { GlobalRole } from '@prisma/client';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/jwt.strategy';
import { Roles } from '../auth/roles.decorator';
import { UpdateRoleDto } from './dto/update-role.dto';
import { UsersService } from './users.service';
import { ListUsersQuery } from './dto/list-users.query';
import { UpdateBanDto } from './dto/update-ban.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @Roles(GlobalRole.SUPERADMIN)
  list(@Query() query: ListUsersQuery) {
    return this.usersService.list(query);
  }

  @Get('stats')
  @Header('Cache-Control', 'no-store')
  @Roles(GlobalRole.SUPERADMIN)
  stats() {
    return this.usersService.stats();
  }

  @Get(':id/moderation')
  @Header('Cache-Control', 'no-store')
  @Roles(GlobalRole.ADMIN)
  moderation(@Param('id') id: string) {
    return this.usersService.moderationState(id);
  }

  @Patch(':id/ban')
  @Roles(GlobalRole.ADMIN)
  setBan(
    @Param('id') id: string,
    @Body() dto: UpdateBanDto,
    @Req() request: Request & { user: AuthenticatedUser },
  ) {
    return this.usersService.setBan(id, dto.banned, dto.reason, request.user);
  }

  @Patch(':id/role')
  @Roles(GlobalRole.SUPERADMIN)
  updateRole(
    @Param('id') id: string,
    @Body() dto: UpdateRoleDto,
    @Req() request: Request & { user: AuthenticatedUser },
  ) {
    return this.usersService.updateRole(id, dto.role, request.user.sub);
  }
}
