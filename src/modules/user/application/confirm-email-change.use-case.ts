import { createHash } from 'crypto';
import { GetUserUseCase } from '@/modules/user/application/get-user.use-case';
import { User } from '@/modules/user/domain/user';
import { UserRepository } from '@/modules/user/domain/user.repository';

export class ConfirmEmailChangeUseCase {
    constructor(
        private readonly users: UserRepository,
        private readonly getUser: GetUserUseCase
    ) {}

    async execute(userId: string, token: string): Promise<User> {
        const user = await this.getUser.execute(userId);
        user.confirmEmailChange(createHash('sha256').update(token).digest('hex'), new Date());
        return this.users.update(user);
    }
}
