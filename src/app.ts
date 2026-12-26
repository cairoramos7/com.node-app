import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { CookieOptions, Express } from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import swaggerUi from 'swagger-ui-express';
import { Env } from '@/config/env';
import { LoginUseCase } from '@/modules/auth/application/login.use-case';
import { RegisterUseCase } from '@/modules/auth/application/register.use-case';
import { authRoutes } from '@/modules/auth/infrastructure/auth.routes';
import { MongooseSessionRepository } from '@/modules/auth/infrastructure/mongoose-session.repository';
import { loadSession } from '@/modules/auth/infrastructure/session.middleware';
import { CreateTaskUseCase } from '@/modules/task/application/create-task.use-case';
import { DeleteTaskUseCase } from '@/modules/task/application/delete-task.use-case';
import { GetTaskUseCase } from '@/modules/task/application/get-task.use-case';
import { ListTasksUseCase } from '@/modules/task/application/list-tasks.use-case';
import { UpdateTaskUseCase } from '@/modules/task/application/update-task.use-case';
import { MongooseTaskRepository } from '@/modules/task/infrastructure/mongoose-task.repository';
import { taskRoutes } from '@/modules/task/infrastructure/task.routes';
import { ChangePasswordUseCase } from '@/modules/user/application/change-password.use-case';
import { ConfirmEmailChangeUseCase } from '@/modules/user/application/confirm-email-change.use-case';
import { GetUserUseCase } from '@/modules/user/application/get-user.use-case';
import { RequestEmailChangeUseCase } from '@/modules/user/application/request-email-change.use-case';
import { UpdateNameUseCase } from '@/modules/user/application/update-name.use-case';
import { BcryptPasswordHasher } from '@/modules/user/infrastructure/bcrypt-password-hasher';
import { MongooseUserRepository } from '@/modules/user/infrastructure/mongoose-user.repository';
import { userRoutes } from '@/modules/user/infrastructure/user.routes';
import { Logger } from '@/shared/domain/logger';
import { MailSender } from '@/shared/domain/mail-sender';
import { csrfProtection, issueCsrfToken } from '@/shared/infrastructure/http/csrf';
import { errorHandler, routeNotFound } from '@/shared/infrastructure/http/error-handler';
import { openApiDocument } from '@/shared/infrastructure/http/openapi';
import { limiter } from '@/shared/infrastructure/http/rate-limit';
import { requestLog } from '@/shared/infrastructure/http/request-log';

export interface AppDependencies {
    env: Env;
    mail: MailSender;
    log: Logger;
    limits: { global: number; sensitive: number };
}

export const createApp = ({ env, mail, log, limits }: AppDependencies): Express => {
    const users = new MongooseUserRepository();
    const sessions = new MongooseSessionRepository();
    const tasks = new MongooseTaskRepository();
    const hasher = new BcryptPasswordHasher();
    const ttlMs = env.sessionTtlHours * 60 * 60 * 1000;
    const cookie: CookieOptions = {
        httpOnly: true,
        sameSite: 'lax',
        secure: env.production,
        path: '/',
    };

    const getUser = new GetUserUseCase(users);
    const getTask = new GetTaskUseCase(tasks);
    const sensitive = limiter(limits.sensitive);

    const app = express();
    app.use(helmet());
    app.use(compression());
    app.use(cors({ origin: env.appOrigins, credentials: true }));

    app.use(requestLog(log));

    app.get('/api/health', (_request, response) => {
        const up = mongoose.connection.readyState === 1;
        response.status(up ? 200 : 503).json({ data: { status: up ? 'ok' : 'unavailable' } });
    });
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument()));

    app.use('/api', limiter(limits.global));
    app.use(express.json({ limit: '32kb' }));
    app.use(cookieParser());
    app.get('/api/auth/csrf', issueCsrfToken(env.csrfSecret, cookie));
    app.use('/api', csrfProtection(env.csrfSecret), loadSession(sessions));

    app.use(
        '/api/auth',
        authRoutes(
            {
                register: new RegisterUseCase(users, hasher),
                login: new LoginUseCase(users, hasher, sessions, ttlMs),
                getUser,
                sessions,
                cookie,
                ttlMs,
            },
            sensitive
        )
    );
    app.use(
        '/api/users',
        userRoutes(
            {
                updateName: new UpdateNameUseCase(users, getUser),
                requestEmailChange: new RequestEmailChangeUseCase(
                    users,
                    getUser,
                    hasher,
                    mail,
                    env.appUrl
                ),
                confirmEmailChange: new ConfirmEmailChangeUseCase(users, getUser),
                changePassword: new ChangePasswordUseCase(
                    users,
                    getUser,
                    hasher,
                    sessions,
                    mail,
                    log
                ),
            },
            sensitive
        )
    );
    app.use(
        '/api/tasks',
        taskRoutes({
            create: new CreateTaskUseCase(tasks),
            list: new ListTasksUseCase(tasks),
            get: getTask,
            update: new UpdateTaskUseCase(tasks, getTask),
            delete: new DeleteTaskUseCase(tasks),
        })
    );

    app.use(routeNotFound);
    app.use(errorHandler(log));
    return app;
};
