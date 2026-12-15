import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { Permissions } from '../common/decorators/permissions.decorator.js';
import { ContractsService } from './contracts.service.js';
@Controller('api/contracts')
@Permissions('contracts:view')
export class ContractsController {
  constructor(private readonly contracts: ContractsService) {}
  @Get() list() { return this.contracts.list(); }
  @Permissions('contracts:sign')
  @Post('sign') sign(@Body() body: any, @Req() req: any) { return this.contracts.sign(body, req.ip, req.headers['user-agent']); }
}
