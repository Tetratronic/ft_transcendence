import { Body, Controller, Param, Patch, Req } from '@nestjs/common';
import { GlobalRole } from '@prisma/client';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/jwt.strategy';
import { Roles } from '../auth/roles.decorator';
import { UpdateRoleDto } from './dto/update-role.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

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
