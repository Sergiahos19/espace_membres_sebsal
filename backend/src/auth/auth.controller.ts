import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { ForgotPasswordDto, InitSuperAdminDto, LoginDto, ResetPasswordDto } from './auth.dto.js';
import { Public } from '../common/decorators/public.decorator.js';

@Public()

@Controller('api/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('init-status')
  initStatus() {
    return this.auth.initStatus();
  }

  @Post('initialize-super-admin')
  initialize(@Body() dto: InitSuperAdminDto) {
    return this.auth.initializeSuperAdmin(dto);
  }

  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto);
  }

  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto, @Req() req: any) {
    const ipAddress = req.ip;
    const userAgent = req.headers['user-agent'];
    return this.auth.login(dto, ipAddress, userAgent);
  }
}
