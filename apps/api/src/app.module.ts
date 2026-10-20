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
import { TeamJoinModule } from './team-join/team-join.module';
import { TeamInviteModule } from './team-invite/team-invite.module';


@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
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
    TeamJoinModule,
    TeamInviteModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
