import { CookieOptions, RequestHandler, Router } from 'express';
import { LoginUseCase } from '@/modules/auth/application/login.use-case';
import { RegisterUseCase } from '@/modules/auth/application/register.use-case';
import { SessionRepository } from '@/modules/auth/domain/session.repository';
import { loginSchema, registerSchema } from '@/modules/auth/infrastructure/auth.schemas';
import { SESSION_COOKIE } from '@/modules/auth/infrastructure/session.middleware';
import { GetUserUseCase } from '@/modules/user/application/get-user.use-case';
import { AuthException } from '@/shared/infrastructure/http/http.exception';
import { requireAuth } from '@/shared/infrastructure/http/request-context';
import { validate } from '@/shared/infrastructure/http/validate';

export interface AuthDependencies {
    register: RegisterUseCase;
    login: LoginUseCase;
    getUser: GetUserUseCase;
    sessions: SessionRepository;
    cookie: CookieOptions;
    ttlMs: number;
}

export const authRoutes = (deps: AuthDependencies, sensitive: RequestHandler): Router => {
    const router = Router();

    router.post('/register', sensitive, async (request, response) => {
        const user = await deps.register.execute(validate(registerSchema, request.body));
        response.status(201).json({ data: user.toJson() });
    });

    router.post('/login', sensitive, async (request, response) => {
        const result = await deps.login.execute(validate(loginSchema, request.body));
        if (!result) {
            throw new AuthException(401, 'invalid_credentials', 'Invalid credentials');
        }
        response
            .cookie(SESSION_COOKIE, result.token, { ...deps.cookie, maxAge: deps.ttlMs })
            .json({ data: result.user.toJson() });
    });

    router.get('/me', async (request, response) => {
        const user = await deps.getUser.execute(requireAuth(request).userId);
        response.json({ data: user.toJson() });
    });

    router.post('/logout', async (request, response) => {
        await deps.sessions.delete(requireAuth(request).sessionId);
        response.clearCookie(SESSION_COOKIE, deps.cookie).status(204).send();
    });

    return router;
};
