import { User } from '@/modules/user/domain/user';
import { UserRepository } from '@/modules/user/domain/user.repository';
import { NotFoundException } from '@/shared/domain/not-found.exception';

export class GetUserUseCase {
    constructor(private readonly users: UserRepository) {}

    async execute(id: string): Promise<User> {
        const user = await this.users.findById(id);
        if (!user) {
            throw new NotFoundException('user_not_found', 'User not found');
        }
        return user;
    }
}
