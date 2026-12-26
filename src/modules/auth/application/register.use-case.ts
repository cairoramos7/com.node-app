import { PasswordHasher } from '@/modules/user/domain/password-hasher';
import { User } from '@/modules/user/domain/user';
import { UserRepository } from '@/modules/user/domain/user.repository';
import { DomainException } from '@/shared/domain/domain.exception';
import { newId } from '@/shared/domain/id';

export class RegisterUseCase {
    constructor(
        private readonly users: UserRepository,
        private readonly hasher: PasswordHasher
    ) {}

    async execute(input: { name: string; email: string; password: string }): Promise<User> {
        if (await this.users.findByEmail(input.email.trim().toLowerCase())) {
            throw new DomainException('email_already_registered', 'E-mail already registered');
        }
        const passwordHash = await this.hasher.hash(input.password);
        const user = User.create(newId(), { ...input, passwordHash }, new Date());
        return this.users.create(user);
    }
}
