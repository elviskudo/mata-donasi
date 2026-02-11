import {
    ExceptionFilter,
    Catch,
    ArgumentsHost,
    HttpException,
    HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    catch(exception: any, host: ArgumentsHost) {
        console.error('Exception caught by filter:', exception);
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<any>();

        const status =
            exception instanceof HttpException
                ? exception.getStatus()
                : HttpStatus.INTERNAL_SERVER_ERROR;

        const message =
            exception instanceof HttpException
                ? exception.getResponse()
                : 'Internal server error';

        const requestId = request.headers['x-request-id'] || `req_${Math.random().toString(16).slice(2, 10)}`;

        const errorResponse = {
            success: false,
            code: status === HttpStatus.INTERNAL_SERVER_ERROR ? 'INTERNAL_ERROR' : 'ERROR',
            message: typeof message === 'string' ? message : (message as any).message || 'Error occurred',
            data: null,
            meta: null,
            errors: typeof message === 'object' ? message : null,
            timestamp: new Date().toISOString(),
            request_id: requestId,
        };

        response.status(status).json(errorResponse);
    }
}
