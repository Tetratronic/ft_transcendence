import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AdminMeController } from './admin-me.controller';
import { AdminPermissionsGuard } from './access/permissions.guard';
import { AdminUsersModule } from './users/admin-users.module';

@Module({
    imports: [AdminUsersModule],
    controllers: [AdminMeController],
    providers: [{ provide: APP_GUARD, useClass: AdminPermissionsGuard }],
})
export class AdminModule {}
