import { setAuthClientIp } from './client-ip';
import type { IncomingMessage } from 'node:http';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthModule as BetterAuthModule } from '@thallesp/nestjs-better-auth';
import { PrismaService } from '../prisma/prisma.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { createAuth } from './better-auth';
import { SessionAuthGuard } from './session-auth.guard';

@Global()
@Module({
  imports: [
    UsersModule,
    BetterAuthModule.forRootAsync({
      inject: [PrismaService, ConfigService],
      useFactory: (prisma: PrismaService, config: ConfigService) => ({
        auth: createAuth(prisma, config),
        middleware: (request: IncomingMessage, _response: unknown, next: () => void) => {
          // Enable only when the API is reachable exclusively through our nginx proxy.
          setAuthClientIp(request, config.get<string>('AUTH_TRUST_PROXY') === 'true');
          next();
        },
      }),
      disableGlobalAuthGuard: true,
    }),
  ],
  controllers: [AuthController],
  providers: [SessionAuthGuard],
  exports: [BetterAuthModule, SessionAuthGuard],
})
export class AuthModule {}
