import { RequestHandler, Router } from 'express';
import { ChangePasswordUseCase } from '@/modules/user/application/change-password.use-case';
import { ConfirmEmailChangeUseCase } from '@/modules/user/application/confirm-email-change.use-case';
import { RequestEmailChangeUseCase } from '@/modules/user/application/request-email-change.use-case';
import { UpdateNameUseCase } from '@/modules/user/application/update-name.use-case';
import {
    changePasswordSchema,
    confirmEmailSchema,
    emailChangeSchema,
    updateNameSchema,
} from '@/modules/user/infrastructure/user.schemas';
import { requireAuth } from '@/shared/infrastructure/http/request-context';
import { validate } from '@/shared/infrastructure/http/validate';

export interface UserUseCases {
    updateName: UpdateNameUseCase;
    requestEmailChange: RequestEmailChangeUseCase;
    confirmEmailChange: ConfirmEmailChangeUseCase;
    changePassword: ChangePasswordUseCase;
}

export const userRoutes = (useCases: UserUseCases, sensitive: RequestHandler): Router => {
    const router = Router();

    router.patch('/me', async (request, response) => {
        const { userId } = requireAuth(request);
        const { name } = validate(updateNameSchema, request.body);
        const user = await useCases.updateName.execute(userId, name);
        response.json({ data: user.toJson() });
    });

    router.post('/me/email', sensitive, async (request, response) => {
        const { userId } = requireAuth(request);
        await useCases.requestEmailChange.execute(
            userId,
            validate(emailChangeSchema, request.body)
        );
        response.status(204).send();
    });

    router.post('/me/email/confirm', sensitive, async (request, response) => {
        const { userId } = requireAuth(request);
        const { token } = validate(confirmEmailSchema, request.body);
        const user = await useCases.confirmEmailChange.execute(userId, token);
        response.json({ data: user.toJson() });
    });

    router.post('/me/password', sensitive, async (request, response) => {
        const auth = requireAuth(request);
        await useCases.changePassword.execute(auth, validate(changePasswordSchema, request.body));
        response.status(204).send();
    });

    return router;
};
