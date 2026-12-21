import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { map, Observable } from 'rxjs';
import type { ApiSuccessResponse } from '../interfaces/api-success-response.interface.js';

@Injectable()
export class ApiResponseInterceptor
  implements NestInterceptor<unknown, ApiSuccessResponse<unknown>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiSuccessResponse<unknown>> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    return next.handle().pipe(
      map((data: unknown): ApiSuccessResponse<unknown> => ({
        statusCode: response.statusCode,
        message: 'Request successful.',
        data: data === undefined ? null : data,
        timestamp: new Date().toISOString(),
        path: request.originalUrl || request.url,
      })),
    );
  }
}
