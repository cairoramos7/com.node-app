import { createHash, randomBytes } from 'crypto';
import { GetUserUseCase } from '@/modules/user/application/get-user.use-case';
import { PasswordHasher } from '@/modules/user/domain/password-hasher';
import { UserRepository } from '@/modules/user/domain/user.repository';
import { DomainException } from '@/shared/domain/domain.exception';
import { MailSender } from '@/shared/domain/mail-sender';

const ONE_HOUR = 60 * 60 * 1000;

export class RequestEmailChangeUseCase {
    constructor(
        private readonly users: UserRepository,
        private readonly getUser: GetUserUseCase,
        private readonly hasher: PasswordHasher,
        private readonly mail: MailSender,
        private readonly appUrl: string
    ) {}

    async execute(userId: string, input: { email: string; password: string }): Promise<void> {
        const user = await this.getUser.execute(userId);
        if (!(await this.hasher.matches(input.password, user.getPasswordHash()))) {
            throw new DomainException('password_incorrect', 'Incorrect password');
        }
        const email = input.email.trim().toLowerCase();
        const token = randomBytes(32).toString('hex');
        const now = new Date();
        user.requestEmailChange(
            {
                email,
                tokenHash: createHash('sha256').update(token).digest('hex'),
                expiresAt: new Date(now.getTime() + ONE_HOUR),
            },
            now
        );
        if (await this.users.findByEmail(email)) {
            throw new DomainException('email_already_registered', 'E-mail already registered');
        }
        await this.users.update(user);
        await this.mail.send({
            to: email,
            subject: 'Confirm your new e-mail',
            text: `Confirm the change: ${this.appUrl}/confirm-email?token=${token}`,
        });
    }
}
