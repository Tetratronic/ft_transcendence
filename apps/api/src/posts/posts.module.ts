import { Module } from '@nestjs/common';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { UploadsController } from './uploads.controller';

@Module({
  controllers: [PostsController, UploadsController],
  providers: [PostsService],
})
export class PostsModule {}
