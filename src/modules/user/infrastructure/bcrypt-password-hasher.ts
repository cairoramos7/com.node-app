import bcrypt from 'bcryptjs';
import { PasswordHasher } from '@/modules/user/domain/password-hasher';

export class BcryptPasswordHasher extends PasswordHasher {
    async hash(password: string): Promise<string> {
        return bcrypt.hash(password, 12);
    }

    async matches(password: string, hash: string): Promise<boolean> {
        return bcrypt.compare(password, hash);
    }
}
