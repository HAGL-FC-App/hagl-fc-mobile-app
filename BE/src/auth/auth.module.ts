import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { MailerService } from './mailer.service.js';

@Module({
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, MailerService],
  exports: [JwtAuthGuard],
})
export class AuthModule {}
