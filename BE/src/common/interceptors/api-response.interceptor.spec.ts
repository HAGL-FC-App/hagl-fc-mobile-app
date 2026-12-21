import { ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import { ApiResponseInterceptor } from './api-response.interceptor.js';

describe('ApiResponseInterceptor', () => {
  it('wraps successful responses without changing the payload', async () => {
    const response = { statusCode: 200 };
    const request = {
      originalUrl: '/api/v1/news',
      url: '/api/v1/news',
    };
    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
    } as unknown as ExecutionContext;
    const interceptor = new ApiResponseInterceptor();

    const result = await lastValueFrom(
      interceptor.intercept(context, { handle: () => of([]) }),
    );

    expect(result).toEqual({
      statusCode: 200,
      message: 'Request successful.',
      data: [],
      timestamp: expect.any(String),
      path: '/api/v1/news',
    });
  });
});
