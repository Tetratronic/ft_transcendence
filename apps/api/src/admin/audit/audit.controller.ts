import { Controller, Get, Header, Query } from '@nestjs/common';
import { Permission } from '../access/permissions';
import { RequirePermissions } from '../access/permissions.decorator';
import { AuditService } from './audit.service';
import { ListAuditQuery } from './dto/list-audit.query';

@Controller('admin/audit')
export class AuditController {
    constructor(private readonly auditService: AuditService) {}

    @Get()
    @Header('Cache-Control', 'no-store')
    @RequirePermissions(Permission.AuditRead)
    list(@Query() query: ListAuditQuery) {
        return this.auditService.list(query);
    }
}
