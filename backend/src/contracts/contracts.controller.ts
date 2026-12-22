import { Body, Controller, ForbiddenException, Get, Post, Req } from '@nestjs/common';
import { Permissions } from '../common/decorators/permissions.decorator.js';
import { ContractsService } from './contracts.service.js';
@Controller('api/contracts')
export class ContractsController {
  constructor(private readonly contracts: ContractsService) {}
  @Permissions('contracts:manage')
  @Get() list(@Req() req: any) {
    if (!req.user.superAdmin) throw new ForbiddenException('Seul l’administrateur principal peut gérer les contrats.');
    return this.contracts.list();
  }
  @Permissions('contracts:sign')
  @Get('current') current(@Req() req: any) { return this.contracts.currentForSignature(req.user.sub); }
  @Permissions('contracts:sign')
  @Get('mine') mine(@Req() req: any) { return this.contracts.signatureForUser(req.user.sub); }
  @Permissions('contracts:manage')
  @Post() save(@Body() body: { title: string; content: string }, @Req() req: any) {
    if (!req.user.superAdmin) throw new ForbiddenException('Seul l’administrateur principal peut gérer les contrats.');
    return this.contracts.saveTemplate(req.user.sub, body);
  }
  @Permissions('contracts:sign')
  @Post('sign') sign(@Body() body: any, @Req() req: any) { return this.contracts.sign(req.user.sub, body, req.ip, req.headers['user-agent']); }
}
