import { ErrorRequestHandler, RequestHandler } from 'express';
import { DomainException } from '@/shared/domain/domain.exception';
import { NotFoundException } from '@/shared/domain/not-found.exception';
import { AuthException, ValidationException } from '@/shared/infrastructure/http/http.exception';
import { Logger } from '@/shared/domain/logger';

const toFailure = (error: unknown) => {
    if (error instanceof DomainException) {
        return { status: 400, type: 'domain_error', code: error.code, message: error.message };
    }
    if (error instanceof NotFoundException) {
        return { status: 404, type: 'not_found_error', code: error.code, message: error.message };
    }
    if (error instanceof AuthException) {
        return {
            status: error.status,
            type: 'auth_error',
            code: error.code,
            message: error.message,
        };
    }
    if (error instanceof ValidationException) {
        return {
            status: 400,
            type: 'validation_error',
            ...error.details[0],
            details: error.details,
        };
    }
    if (typeof error === 'object' && error !== null && 'type' in error) {
        if (error.type === 'entity.parse.failed') {
            return {
                status: 400,
                type: 'validation_error',
                code: 'body_malformed',
                message: 'Malformed request body',
            };
        }
    }
    return {
        status: 500,
        type: 'api_error',
        code: 'internal_error',
        message: 'Internal server error',
    };
};

export const errorHandler = (log: Logger): ErrorRequestHandler => {
    return (error: unknown, request, response, _next) => {
        const { status, ...body } = toFailure(error);
        if (status === 500) {
            log('error', 'Unhandled error', {
                path: request.path,
                stack: error instanceof Error ? error.stack : String(error),
            });
        }
        response.status(status).json({ error: body });
    };
};

export const routeNotFound: RequestHandler = (_request, response) => {
    response.status(404).json({
        error: { type: 'api_error', code: 'route_not_found', message: 'Route not found' },
    });
};
