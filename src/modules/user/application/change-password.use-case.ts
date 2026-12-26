import { SessionRepository } from '@/modules/auth/domain/session.repository';
import { GetUserUseCase } from '@/modules/user/application/get-user.use-case';
import { PasswordHasher } from '@/modules/user/domain/password-hasher';
import { UserRepository } from '@/modules/user/domain/user.repository';
import { DomainException } from '@/shared/domain/domain.exception';
import { MailSender } from '@/shared/domain/mail-sender';
import { Logger } from '@/shared/domain/logger';

export class ChangePasswordUseCase {
    constructor(
        private readonly users: UserRepository,
        private readonly getUser: GetUserUseCase,
        private readonly hasher: PasswordHasher,
        private readonly sessions: SessionRepository,
        private readonly mail: MailSender,
        private readonly log: Logger
    ) {}

    async execute(
        auth: { userId: string; sessionId: string },
        input: { currentPassword: string; password: string }
    ): Promise<void> {
        const user = await this.getUser.execute(auth.userId);
        if (!(await this.hasher.matches(input.currentPassword, user.getPasswordHash()))) {
            throw new DomainException('password_incorrect', 'Incorrect password');
        }
        user.changePassword(await this.hasher.hash(input.password), new Date());
        await this.users.update(user);
        await this.sessions.deleteByUser(auth.userId, auth.sessionId);
        try {
            await this.mail.send({
                to: user.getEmail(),
                subject: 'Your password was changed',
                text: 'If this was not you, contact support.',
            });
        } catch {
            this.log('warn', 'Password change notification failed', { userId: auth.userId });
        }
    }
}
