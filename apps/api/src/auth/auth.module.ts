import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { GitHubStrategy } from './github.strategy';
import { GitHubCallbackGuard, GitHubLoginGuard } from './github-auth.guard';
import { JwtStrategy } from './jwt.strategy';
import { UsersModule } from '../users/users.module';
import { MailModule } from '../mail/mail.module';
import { RolesGuard } from './roles.guard';

@Module({
  imports: [JwtModule.register({}), UsersModule, MailModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    GitHubStrategy,
    GitHubLoginGuard,
    GitHubCallbackGuard,
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}
