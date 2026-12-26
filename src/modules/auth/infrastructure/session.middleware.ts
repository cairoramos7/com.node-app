import { RequestHandler } from 'express';
import { sessionIdOf } from '@/modules/auth/application/session-token';
import { SessionRepository } from '@/modules/auth/domain/session.repository';

export const SESSION_COOKIE = 'session';

export const loadSession = (sessions: SessionRepository): RequestHandler => {
    return async (request, _response, next) => {
        const token: unknown = request.cookies[SESSION_COOKIE];
        if (typeof token === 'string') {
            const session = await sessions.findActive(sessionIdOf(token), new Date());
            if (session) {
                request.auth = { userId: session.userId, sessionId: session.id };
            }
        }
        next();
    };
};
