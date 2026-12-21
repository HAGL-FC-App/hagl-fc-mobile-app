import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { ApiErrorResponse } from '../interfaces/api-error-response.interface.js';

type HttpErrorBody = {
  code?: unknown;
  error?: unknown;
  message?: unknown;
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let code = 'INTERNAL_SERVER_ERROR';
    let message: string | string[] = 'Internal server error.';

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      const errorBody =
        typeof body === 'object' && body !== null
          ? (body as HttpErrorBody)
          : undefined;
      const label =
        typeof errorBody?.code === 'string'
          ? errorBody.code
          : typeof errorBody?.error === 'string'
            ? errorBody.error
            : undefined;

      code = this.toErrorCode(label, statusCode);
      if (typeof body === 'string') {
        message = body;
      } else if (typeof errorBody?.message === 'string') {
        message = errorBody.message;
      } else if (
        Array.isArray(errorBody?.message) &&
        errorBody.message.every((item) => typeof item === 'string')
      ) {
        message = errorBody.message;
      } else {
        message = exception.message;
      }
    } else {
      this.logger.error(
        exception instanceof Error
          ? (exception.stack ?? exception.message)
          : String(exception),
      );
    }

    const errorResponse: ApiErrorResponse = {
      statusCode,
      code,
      message,
      timestamp: new Date().toISOString(),
      path: request.originalUrl || request.url,
    };

    response.status(statusCode).json(errorResponse);
  }

  private toErrorCode(label: string | undefined, statusCode: number): string {
    if (label) {
      return label
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
    }
    return `HTTP_${statusCode}`;
  }
}
