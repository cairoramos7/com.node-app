import { GetUserUseCase } from '@/modules/user/application/get-user.use-case';
import { User } from '@/modules/user/domain/user';
import { UserRepository } from '@/modules/user/domain/user.repository';

export class UpdateNameUseCase {
    constructor(
        private readonly users: UserRepository,
        private readonly getUser: GetUserUseCase
    ) {}

    async execute(userId: string, name: string): Promise<User> {
        const user = await this.getUser.execute(userId);
        user.rename(name, new Date());
        return this.users.update(user);
    }
}
