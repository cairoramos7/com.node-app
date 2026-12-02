import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { DomainException } from '@/shared/domain/exception/domain.exception';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    catch(exception: unknown, host: ArgumentsHost): void {
        const response = host.switchToHttp().getResponse<Response>();
        const isDev = process.env.NODE_ENV !== 'production';

        const status = this.resolveStatus(exception);
        const body = this.resolveBody(exception, status);

        if (isDev && exception instanceof Error) {
            Object.assign(body, {
                error: exception.name,
                stack: exception.stack,
            });
        }

        response.status(status).json(body);
    }

    private resolveStatus(exception: unknown): number {
        if (exception instanceof DomainException) {
            return HttpStatus.BAD_REQUEST;
        }

        if (exception instanceof HttpException) {
            return exception.getStatus();
        }

        return HttpStatus.INTERNAL_SERVER_ERROR;
    }

    private resolveBody(exception: unknown, status: number): Record<string, unknown> {
        if (exception instanceof DomainException) {
            return {
                statusCode: status,
                message: exception.message,
            };
        }

        if (exception instanceof HttpException) {
            const payload = exception.getResponse();

            if (typeof payload === 'string') {
                return {
                    statusCode: status,
                    message: payload,
                };
            }

            return { ...payload };
        }

        return {
            statusCode: status,
            message: 'Internal server error',
        };
    }
}
