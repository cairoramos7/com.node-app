import { RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { AuthException } from '@/shared/infrastructure/http/http.exception';

export const limiter = (limit: number): RequestHandler => {
    return rateLimit({
        windowMs: 15 * 60 * 1000,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        handler: (_request, _response, next) => {
            next(new AuthException(429, 'rate_limited', 'Too many requests'));
        },
    });
};
