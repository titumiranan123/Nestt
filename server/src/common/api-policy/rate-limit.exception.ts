import { ArgumentsHost, Catch, HttpException, HttpStatus } from '@nestjs/common';
import type { ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';

export class RateLimitExceeded extends HttpException {
  constructor(readonly retryAfter: number, message = 'Too many requests. Try again later.') {
    super(message, HttpStatus.TOO_MANY_REQUESTS);
  }
}

@Catch(RateLimitExceeded)
export class RateLimitFilter implements ExceptionFilter<RateLimitExceeded> {
  catch(error: RateLimitExceeded, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    response.setHeader('Retry-After', String(error.retryAfter));
    response.setHeader('Cache-Control', 'no-store');
    response.status(HttpStatus.TOO_MANY_REQUESTS).json({
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
      message: error.message,
    });
  }
}
