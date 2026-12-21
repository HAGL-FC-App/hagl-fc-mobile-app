import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';

export interface AdminRequest extends Request {
  user: {
    id: string;
    role: 'ADMIN';
  };
}

@Injectable()
export class AdminJwtGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new InternalServerErrorException('JWT_SECRET is not configured.');
    }

    const request = context.switchToHttp().getRequest<AdminRequest>();
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Bearer access token is required.');
    }

    let payload: JwtPayload;
    try {
      const verified = jwt.verify(token, secret, { algorithms: ['HS256'] });
      if (typeof verified === 'string') {
        throw new UnauthorizedException('Invalid access token.');
      }
      payload = verified;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new UnauthorizedException('Invalid or expired access token.');
      }
      throw error;
    }

    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      throw new UnauthorizedException('Access token subject is missing.');
    }
    if (payload.role !== 'ADMIN') {
      throw new ForbiddenException('Administrator access is required.');
    }

    request.user = { id: payload.sub, role: 'ADMIN' };
    return true;
  }
}
