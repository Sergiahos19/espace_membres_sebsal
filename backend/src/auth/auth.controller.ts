import { Body, Controller, Get, Patch, Post, Req } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { ActivateAccountDto, ForgotPasswordDto, InitSuperAdminDto, LoginDto, ResetPasswordDto } from './auth.dto.js';
import { Public } from '../common/decorators/public.decorator.js';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Get('init-status')
  initStatus() {
    return this.auth.initStatus();
  }

  @Public()
  @Post('initialize-super-admin')
  initialize(@Body() dto: InitSuperAdminDto) {
    return this.auth.initializeSuperAdmin(dto);
  }

  @Public()
  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto);
  }

  @Public()
  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto, @Req() req: any) {
    const ipAddress = req.ip;
    const userAgent = req.headers['user-agent'];
    return this.auth.login(dto, ipAddress, userAgent);
  }

  @Public()
  @Post('activate')
  activate(@Body() dto: ActivateAccountDto) {
    return this.auth.activateAccount(dto);
  }

  @Get('me')
  me(@Req() req: any) {
    return this.auth.currentUser(req.user.sub);
  }

  @Patch('me')
  updateMe(@Req() req: any, @Body() dto: { email?: string; password?: string; firstName?: string; lastName?: string; phone?: string; jobTitle?: string; responsibilities?: string; description?: string }) {
    return this.auth.updateCurrentUser(req.user.sub, dto);
  }
}
