import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthenticatedRequest, JwtAuthGuard } from './jwt-auth.guard.js';

export interface AdminRequest extends AuthenticatedRequest {
  user: {
    id: string;
    role: 'ADMIN';
  };
}

@Injectable()
export class AdminJwtGuard extends JwtAuthGuard {
  constructor(configService: ConfigService, prisma: PrismaService) {
    super(configService, prisma);
  }

  override async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (request.user.role !== 'ADMIN') {
      throw new ForbiddenException('Administrator access is required.');
    }
    return true;
  }
}
