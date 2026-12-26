import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { CookieOptions, RequestHandler } from 'express';
import { AuthException } from '@/shared/infrastructure/http/http.exception';

export const CSRF_COOKIE = 'csrf';
export const CSRF_HEADER = 'x-csrf-token';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

const sign = (value: string, secret: string): string => {
    return createHmac('sha256', secret).update(value).digest('hex');
};

const equals = (left: string, right: string): boolean => {
    const a = Buffer.from(left);
    const b = Buffer.from(right);
    return a.length === b.length && timingSafeEqual(a, b);
};

const isSigned = (token: string, secret: string): boolean => {
    const [value, signature] = token.split('.');
    return Boolean(value && signature) && equals(signature ?? '', sign(value ?? '', secret));
};

export const issueCsrfToken = (secret: string, cookie: CookieOptions): RequestHandler => {
    return (_request, response) => {
        const value = randomBytes(24).toString('hex');
        const token = `${value}.${sign(value, secret)}`;
        response.cookie(CSRF_COOKIE, token, cookie).json({ data: { token } });
    };
};

export const csrfProtection = (secret: string): RequestHandler => {
    return (request, _response, next) => {
        if (SAFE_METHODS.includes(request.method)) {
            next();
            return;
        }
        const header = request.get(CSRF_HEADER);
        const cookie: unknown = request.cookies[CSRF_COOKIE];
        if (!header || typeof cookie !== 'string') {
            throw new AuthException(403, 'csrf_invalid', 'Invalid CSRF token');
        }
        if (!equals(header, cookie) || !isSigned(header, secret)) {
            throw new AuthException(403, 'csrf_invalid', 'Invalid CSRF token');
        }
        next();
    };
};
