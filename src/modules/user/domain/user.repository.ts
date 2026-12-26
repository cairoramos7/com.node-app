import { User } from '@/modules/user/domain/user';

export abstract class UserRepository {
    abstract findById(id: string): Promise<User | null>;
    abstract findByEmail(email: string): Promise<User | null>;
    abstract create(user: User): Promise<User>;
    abstract update(user: User): Promise<User>;
}
