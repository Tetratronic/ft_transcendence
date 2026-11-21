import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, Patch, Post, Query, Req} from '@nestjs/common';
import { GlobalRole } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { assignableRoles, Permission, ROLE_PERMISSIONS } from '../access/permissions';
import { RequirePermissions } from '../access/permissions.decorator';
import { AdminUsersService } from './admin-users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { DeleteUserDto } from './dto/delete-user.dto';
import { ListUsersQuery } from './dto/list-users.query';
import { UpdateBanDto } from './dto/update-ban.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('admin/users')
export class AdminUsersController {
    constructor(private readonly adminUsersService: AdminUsersService) {}

    @Get()
    @Header('Cache-Control', 'no-store')
    @RequirePermissions(Permission.UsersRead)
    list(@Req() req: any, @Query() query: ListUsersQuery) {
        return this.adminUsersService.list(req.user, query);
    }

    @Get('stats')
    @Header('Cache-Control', 'no-store')
    @RequirePermissions(Permission.StatsRead)
    stats() {
        return this.adminUsersService.stats();
    }

    @Get('roles')
    @Header('Cache-Control', 'no-store')
    @RequirePermissions(Permission.AdminAccess)
    roles(@Req() req: any) {
        return {
            role: req.user.role,
            roles: Object.values(GlobalRole),
            assignable: assignableRoles(req.user.role),
            permissions: ROLE_PERMISSIONS,
        };
    }

    @Get(':id')
    @Header('Cache-Control', 'no-store')
    @RequirePermissions(Permission.UsersRead)
    findOne(@Req() req: any, @Param('id') id: string) {
        return this.adminUsersService.findOne(req.user, id);
    }

    @Post()
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    @RequirePermissions(Permission.UsersCreate)
    create(@Req() req: any, @Body() dto: CreateUserDto) {
        return this.adminUsersService.create(req.user, dto, req.ip);
    }

    @Patch(':id')
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    @RequirePermissions(Permission.UsersUpdate)
    update(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: UpdateUserDto,
    ) {
        return this.adminUsersService.update(req.user, id, dto, req.ip);
    }

    @Delete(':id')
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    @RequirePermissions(Permission.UsersDelete)
    remove(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: DeleteUserDto,
    ) {
        return this.adminUsersService.remove(req.user, id, dto?.reason, req.ip);
    }

    @Patch(':id/role')
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    @RequirePermissions(Permission.UsersRoleAssign)
    updateRole(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: UpdateRoleDto,
    ) {
        return this.adminUsersService.updateRole(req.user, id, dto, req.ip);
    }

    @Patch(':id/ban')
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    @RequirePermissions(Permission.UsersBan)
    setBan(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: UpdateBanDto,
    ) {
        return this.adminUsersService.setBan(req.user, id, dto, req.ip);
    }

    @Post(':id/sessions/revoke')
    @HttpCode(HttpStatus.OK)
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    @RequirePermissions(Permission.UsersSessionsRevoke)
    revokeSessions(@Req() req: any, @Param('id') id: string) {
        return this.adminUsersService.revokeSessions(req.user, id, req.ip);
    }
}
