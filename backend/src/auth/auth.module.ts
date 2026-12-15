import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { EmailModule } from '../email/email.module.js';

@Module({
  imports: [EmailModule, JwtModule.register({
    secret: process.env.JWT_ACCESS_SECRET ?? 'local-development-access-secret-change-before-production',
    isGlobal: true,
  })],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
