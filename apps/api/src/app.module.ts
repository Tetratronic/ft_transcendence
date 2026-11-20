import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PrismaModule } from './prisma/prisma.module';
import { ConfigModule } from '@nestjs/config';
import { ProfileModule } from './profile/profile.module';
import { TeamModule } from './team/team.module';
import { FriendsModule } from './friends/friends.module';
import { CategoriesModule } from './categories/categories.module';
import { PostsModule } from './posts/posts.module';
import { FeedModule } from './feed/feed.module';
import { AvatarModule } from './avatar/avatar.module';
import { CtfModule } from './ctf/ctf.module';
import { SearchModule } from './search/search.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { LikeModule } from './likes/likes.module';
import { CommentsModule } from './comments/comments.module';
import { MetricsModule } from './metrics/metrics.module';
import { TeamInviteModule } from './team-invite/team-invite.module';
import { TeamJoinModule } from './team-join/team-join.module';
import { MailService } from './mail/mail.service';
import { MailModule } from './mail/mail.module';
import { ChatModule } from './chat/chat.module';
import { AdminModule } from './admin/admin.module';


@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    ProfileModule,
    FriendsModule,
    TeamModule,
    CategoriesModule,
    PostsModule,
    FeedModule,
    AvatarModule,
    CtfModule,
    SearchModule,
    LikeModule,
    CommentsModule,
    MetricsModule,
    TeamInviteModule,
    TeamJoinModule,
    ChatModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    MailService,
  ],
})
export class AppModule {}
