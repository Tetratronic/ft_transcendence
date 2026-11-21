import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { SearchService } from './search.service';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';

@Controller('search')
export class SearchController {
    constructor(private readonly searchService: SearchService) {}

    private parsePagination(page: string, limit: string, defaultLimit: number) {
        const rawPage = Math.floor(Number(page));
        const pageNum =
            Number.isFinite(rawPage) && rawPage >= 1
                ? Math.min(rawPage, 1_000_000)
                : 1;

        const rawLimit = Math.floor(Number(limit));
        const limitNum = Number.isFinite(rawLimit)
            ? Math.min(50, Math.max(1, rawLimit))
            : defaultLimit;

        return { pageNum, limitNum };
    }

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
        const { pageNum, limitNum } = this.parsePagination(page, limit, 10);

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

    @UseGuards(OptionalJwtAuthGuard)
    @Get('users')
    searchUsers(
        @Req() req: any,
        @Query('q') q = '',
        @Query('page') page = '1',
        @Query('limit') limit = '12',
    ) {
        const { pageNum, limitNum } = this.parsePagination(page, limit, 12);

        return this.searchService.searchUsers({
            q: q.trim(),
            page: pageNum,
            limit: limitNum,
            userId: req.user?.sub,
        });
    }

    @UseGuards(OptionalJwtAuthGuard)
    @Get('teams')
    searchTeams(
        @Query('q') q = '',
        @Query('page') page = '1',
        @Query('limit') limit = '12',
    ) {
        const { pageNum, limitNum } = this.parsePagination(page, limit, 12);

        return this.searchService.searchTeams({
            q: q.trim(),
            page: pageNum,
            limit: limitNum,
        });
    }
}
