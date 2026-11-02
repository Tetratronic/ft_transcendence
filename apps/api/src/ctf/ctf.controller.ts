import { Controller, Get, Query } from '@nestjs/common';
import { CtfService } from './ctf.service';
import { ListCtfsQueryDto } from './dto/list-ctfs.query';
import type { CtfListResponse } from './ctf.types';

@Controller('ctfs')
export class CtfController {
  constructor(private readonly ctfService: CtfService) {}

  /** GET /ctfs?status=all|live|upcoming&days=30&limit=100 — CTFtime events, cached server-side. */
  @Get()
  list(@Query() query: ListCtfsQueryDto): Promise<CtfListResponse> {
    return this.ctfService.list(query.status, query.days, query.limit);
  }
}
