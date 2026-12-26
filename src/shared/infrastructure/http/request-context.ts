import { Request } from 'express';
import { AuthException } from '@/shared/infrastructure/http/http.exception';

declare global {
    namespace Express {
        interface Request {
            auth?: { userId: string; sessionId: string };
        }
    }
}

export const requireAuth = (request: Request): { userId: string; sessionId: string } => {
    if (!request.auth) {
        throw new AuthException(401, 'unauthenticated', 'Authentication required');
    }
    return request.auth;
};
