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
        const pageNum  = Math.max(1, Math.floor(Number(page))  || 1)
        const limitNum = Math.min(50, Math.max(1, Math.floor(Number(limit)) || 10))

        return this.feedService.getFeed({page: pageNum, limit: limitNum, category})
    }
}
