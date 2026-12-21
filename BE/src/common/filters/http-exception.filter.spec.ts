import {
  ArgumentsHost,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter.js';

function createHttpHost() {
  const response = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  };
  const request = {
    originalUrl: '/api/v1/news?page=0',
    url: '/api/v1/news?page=0',
  };
  const host = {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;

  return { host, response };
}

describe('HttpExceptionFilter', () => {
  it('formats HTTP exceptions and keeps validation messages', () => {
    const filter = new HttpExceptionFilter();
    const { host, response } = createHttpHost();

    filter.catch(
      new BadRequestException(['page must be a positive integer.']),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        code: 'BAD_REQUEST',
        message: ['page must be a positive integer.'],
        path: '/api/v1/news?page=0',
      }),
    );
  });

  it('hides unexpected error details from clients and logs the exception', () => {
    const logger = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    const filter = new HttpExceptionFilter();
    const { host, response } = createHttpHost();

    filter.catch(new Error('database connection secret'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error.',
      }),
    );
    expect(logger).toHaveBeenCalled();
    logger.mockRestore();
  });
});
