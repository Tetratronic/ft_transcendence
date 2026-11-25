import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, Patch, Post, Query, Req} from '@nestjs/common';
import { GlobalRole } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { assignableRoles, Permission, ROLE_PERMISSIONS } from '../access/permissions';
import { RequirePermissions } from '../access/permissions.decorator';
import { AdminUsersService } from './admin-users.service';
import {
    CreateUserDto,
    ListUsersQuery,
    UpdateBanDto,
    UpdateRoleDto,
    UpdateUserDto,
} from './admin-users.dto';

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
        return this.adminUsersService.create(req.user, dto);
    }

    @Patch(':id')
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    @RequirePermissions(Permission.UsersUpdate)
    update(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: UpdateUserDto,
    ) {
        return this.adminUsersService.update(req.user, id, dto);
    }

    @Delete(':id')
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    @RequirePermissions(Permission.UsersDelete)
    remove(
        @Req() req: any,
        @Param('id') id: string,
    ) {
        return this.adminUsersService.remove(req.user, id);
    }

    @Patch(':id/role')
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    @RequirePermissions(Permission.UsersRoleAssign)
    updateRole(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: UpdateRoleDto,
    ) {
        return this.adminUsersService.updateRole(req.user, id, dto);
    }

    @Patch(':id/ban')
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    @RequirePermissions(Permission.UsersBan)
    setBan(
        @Req() req: any,
        @Param('id') id: string,
        @Body() dto: UpdateBanDto,
    ) {
        return this.adminUsersService.setBan(req.user, id, dto);
    }

    @Post(':id/sessions/revoke')
    @HttpCode(HttpStatus.OK)
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    @RequirePermissions(Permission.UsersSessionsRevoke)
    revokeSessions(@Req() req: any, @Param('id') id: string) {
        return this.adminUsersService.revokeSessions(req.user, id);
    }
}
