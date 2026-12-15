import { Controller, Get } from '@nestjs/common';
import { Permissions } from '../common/decorators/permissions.decorator.js';
import { AuditService } from './audit.service.js';
@Controller('api/audit')
@Permissions('audit:view')
export class AuditController {
  constructor(private readonly audit: AuditService) {}
  @Get() list() { return this.audit.audit(); }
  @Get('logins') logins() { return this.audit.logins(); }
}
