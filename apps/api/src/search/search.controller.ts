import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { SearchService } from './search.service';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';

@Controller('search')
export class SearchController {
    constructor(private readonly searchService: SearchService) {}

    @UseGuards(OptionalJwtAuthGuard)
    @Get()
    search(
        @Req() req: any,
        @Query('q') q = '',
        @Query('page') page = '1',
        @Query('limit') limit = '10',
        @Query('category') category?: string,
        @Query('source') source?: string,
        @Query('sort') sort?: string,
        @Query('hasImage') hasImage?: string,
    ) {
        const rawPage = Math.floor(Number(page));
        const pageNum = Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(rawPage, 1000000) : 1;

        const rawLimit = Math.floor(Number(limit));
        const limitNum = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, rawLimit)) : 10;

        return this.searchService.searchPosts({
            q: q.trim(),
            page: pageNum,
            limit: limitNum,
            category,
            source,
            sort,
            hasImage: hasImage === 'true',
            userId: req.user?.sub,
        });
    }
}
