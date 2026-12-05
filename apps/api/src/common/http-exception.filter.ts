import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import type { RequestWithId } from './request-id.middleware';

interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string;
  details?: string[];
  path: string;
  requestId: string;
}

const ERROR_CODES: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_SERVER_ERROR',
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<RequestWithId>();
    const response = context.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const publicMessage =
      exception instanceof HttpException && status < 500
        ? this.publicMessage(exception)
        : 'Internal server error';

    const details =
      exception instanceof HttpException && status === HttpStatus.BAD_REQUEST
        ? this.validationDetails(exception)
        : undefined;

    const body: ApiErrorBody = {
      statusCode: status,
      error: ERROR_CODES[status] ?? 'HTTP_ERROR',
      message: publicMessage,
      ...(details && details.length > 0 ? { details } : {}),
      path: request.path,
      requestId: request.requestId ?? 'unavailable',
    };

    response.status(status).json(body);
  }

  private publicMessage(exception: HttpException): string {
    const payload = exception.getResponse();
    if (typeof payload === 'string') return payload;
    if (typeof payload === 'object' && payload !== null && 'message' in payload) {
      const message = payload.message;
      if (typeof message === 'string') return message;
      if (Array.isArray(message)) return 'Request validation failed';
    }
    return exception.message;
  }

  private validationDetails(exception: HttpException): string[] | undefined {
    const payload = exception.getResponse();
    if (typeof payload !== 'object' || payload === null || !('message' in payload)) {
      return undefined;
    }
    const message = payload.message;
    return Array.isArray(message)
      ? message.filter((item): item is string => typeof item === 'string')
      : undefined;
  }
}
