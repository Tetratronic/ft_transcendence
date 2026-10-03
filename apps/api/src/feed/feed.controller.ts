import { Controller, Get, Query } from '@nestjs/common';
import { FeedService } from './feed.service';

@Controller('feed')
export class FeedController {
    constructor(private readonly feedService: FeedService) {}

    @Get()
    getFeed(
        @Query('page') page = '1',
        @Query('limit') limit = '10',
        @Query('category') category?: string,
    ) {
        return this.feedService.getFeed({
            page: Number(page),
            limit: Number(limit),
            category,
        });
    }
}
