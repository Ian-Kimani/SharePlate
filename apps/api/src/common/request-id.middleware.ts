import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export interface RequestWithId extends Request {
  requestId?: string;
}

const REQUEST_ID_PATTERN = /^[a-zA-Z0-9._-]{1,128}$/;

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(request: RequestWithId, response: Response, next: NextFunction): void {
    const incomingId = request.header('x-request-id');
    const requestId =
      incomingId && REQUEST_ID_PATTERN.test(incomingId) ? incomingId : randomUUID();

    request.requestId = requestId;
    response.setHeader('x-request-id', requestId);
    response.on('finish', () => {
      this.logger.log(
        `${request.method} ${request.path} ${response.statusCode} requestId=${requestId}`,
      );
    });

    next();
  }
}
