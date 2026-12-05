import { BadRequestException, ConflictException } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter';

function createHost(path = '/api/v1/example', requestId = 'request-123') {
  const result: { status?: number; body?: unknown } = {};
  const response = {
    status(code: number) {
      result.status = code;
      return this;
    },
    json(body: unknown) {
      result.body = body;
      return this;
    },
  };
  const request = { path, requestId };
  const host = {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;
  return { host, result };
}

describe('HttpExceptionFilter', () => {
  const filter = new HttpExceptionFilter();

  it('returns field-level validation details', () => {
    const { host, result } = createHost();
    filter.catch(
      new BadRequestException({
        message: ['email must be an email', 'password should not be empty'],
        error: 'Bad Request',
        statusCode: 400,
      }),
      host,
    );

    expect(result.status).toBe(400);
    expect(result.body).toEqual({
      statusCode: 400,
      error: 'BAD_REQUEST',
      message: 'Request validation failed',
      details: ['email must be an email', 'password should not be empty'],
      path: '/api/v1/example',
      requestId: 'request-123',
    });
  });

  it('maps conflict exceptions to a stable conflict code', () => {
    const { host, result } = createHost();
    filter.catch(new ConflictException('Resource already exists'), host);

    expect(result.status).toBe(409);
    expect(result.body).toMatchObject({
      error: 'CONFLICT',
      message: 'Resource already exists',
    });
  });

  it('does not expose unexpected exception details', () => {
    const { host, result } = createHost();
    filter.catch(new Error('database password leaked'), host);

    expect(result.status).toBe(500);
    expect(result.body).toMatchObject({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
    });
    expect(JSON.stringify(result.body)).not.toContain('database password');
  });
});
