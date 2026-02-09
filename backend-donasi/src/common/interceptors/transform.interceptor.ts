import {
    Injectable,
    NestInterceptor,
    ExecutionContext,
    CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
    success: boolean;
    code: string;
    message: string;
    data: T;
    meta: any;
    errors: any;
    timestamp: string;
    request_id: string;
}

@Injectable()
export class TransformInterceptor<T>
    implements NestInterceptor<T, Response<T>> {
    intercept(
        context: ExecutionContext,
        next: CallHandler,
    ): Observable<Response<T>> {
        const request = context.switchToHttp().getRequest();
        const requestId = request.headers['x-request-id'] || `req_${Math.random().toString(16).slice(2, 10)}`;

        return next.handle().pipe(
            map((data) => ({
                success: true,
                code: 'SUCCESS',
                message: 'Action completed successfully',
                data: data,
                meta: null,
                errors: null,
                timestamp: new Date().toISOString(),
                request_id: requestId,
            })),
        );
    }
}
