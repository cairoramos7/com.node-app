import { RequestHandler } from 'express';
import { Logger } from '@/shared/domain/logger';

export const requestLog = (log: Logger): RequestHandler => {
    return (request, response, next) => {
        const startedAt = Date.now();
        response.on('finish', () => {
            log('info', 'Request', {
                method: request.method,
                path: request.originalUrl.split('?')[0],
                status: response.statusCode,
                durationMs: Date.now() - startedAt,
            });
        });
        next();
    };
};
